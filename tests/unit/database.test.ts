import { afterEach, describe, expect, it } from 'vitest';
import { SEED_EXERCISES } from '@/data/exercises';
import { GymTrackDatabase } from '@/db/database';
import {
  addExerciseToActiveSession,
  applyProgramPreset,
  completeWorkoutSession,
  createTemplate,
  exportBackupPayload,
  fullResetDatabase,
  getLastComparableWorkingSets,
  importBackupPayload,
  startAdHocWorkoutSession,
  startWorkoutFromTemplate,
  updateExerciseSet,
  validateBackupJson
} from '@/db/repositories';
import { ensureDatabaseSeeded } from '@/db/seed';

const createdDbs: GymTrackDatabase[] = [];

function createTestDb(suffix: string): GymTrackDatabase {
  const testDb = new GymTrackDatabase(`gymtrack-test-${suffix}-${Math.random().toString(36).slice(2)}`);
  createdDbs.push(testDb);
  return testDb;
}

afterEach(async () => {
  while (createdDbs.length > 0) {
    const dbInstance = createdDbs.pop()!;
    await dbInstance.delete();
  }
});

describe('IndexedDB seeding, custom cycle, free workout, and backup lifecycle', () => {
  it('seeds all 157 exercises, zero templates, and neutral settings without duplicates', async () => {
    const testDb = createTestDb('seed');
    await ensureDatabaseSeeded(testDb);
    await ensureDatabaseSeeded(testDb);

    const exCount = await testDb.exercises.count();
    const tplCount = await testDb.workoutTemplates.count();
    const settings = await testDb.settings.get('app-settings');

    expect(exCount).toBe(SEED_EXERCISES.length);
    expect(exCount).toBe(157);
    expect(tplCount).toBe(0);
    expect(settings?.legPressBaseWeight).toBe(0);
    expect(settings?.workoutSchedule).toEqual([]);
    expect(settings?.currentTemplateId).toBeNull();
    expect(settings?.userProfile.goal).toBe('');
    expect(settings?.userProfile.priorityMuscles).toEqual([]);
    expect(settings?.userProfile.isConfigured).toBe(false);
  });

  it('advances custom template cycle (Day 1 -> Day 2 -> Day 1) reliably', async () => {
    const testDb = createTestDb('cycle');
    await ensureDatabaseSeeded(testDb);

    const smithPress = await testDb.exercises.where('seedKey').equals('incline-smith-press-30').first();
    const legPress = await testDb.exercises.where('seedKey').equals('leg-press').first();
    expect(smithPress).toBeDefined();
    expect(legPress).toBeDefined();

    const tpl1 = await createTemplate(
      {
        name: 'День 1',
        description: 'Верх',
        cycleOrder: 0,
        scheduledDays: [1],
        exercises: [
          {
            id: 'te-1',
            exerciseId: smithPress!.id,
            order: 0,
            targetSets: 2,
            minReps: 8,
            maxReps: 10,
            restSeconds: 120,
            targetRir: 2
          }
        ]
      },
      testDb
    );

    const tpl2 = await createTemplate(
      {
        name: 'День 2',
        description: 'Низ',
        cycleOrder: 1,
        scheduledDays: [4],
        exercises: [
          {
            id: 'te-2',
            exerciseId: legPress!.id,
            order: 0,
            targetSets: 2,
            minReps: 10,
            maxReps: 12,
            restSeconds: 150,
            targetRir: 2
          }
        ]
      },
      testDb
    );

    const s1 = await startWorkoutFromTemplate(tpl1.id, testDb);
    const sets1 = await testDb.exerciseSets.where('workoutSessionId').equals(s1.id).toArray();
    await updateExerciseSet(sets1[0]!.id, { weight: 60, reps: 10, completed: true }, testDb);
    await completeWorkoutSession(
      s1.id,
      { notes: 'OK', subjectiveRating: 5, discardIncompleteSets: true, durationSeconds: 2400 },
      testDb
    );

    const after1 = await testDb.settings.get('app-settings');
    expect(after1?.currentTemplateId).toBe(tpl2.id);

    const s2 = await startWorkoutFromTemplate(tpl2.id, testDb);
    const sets2 = await testDb.exerciseSets.where('workoutSessionId').equals(s2.id).toArray();
    await updateExerciseSet(sets2[0]!.id, { weight: 120, reps: 10, completed: true }, testDb);
    await completeWorkoutSession(
      s2.id,
      { notes: '', subjectiveRating: 4, discardIncompleteSets: true, durationSeconds: 2200 },
      testDb
    );

    const after2 = await testDb.settings.get('app-settings');
    expect(after2?.currentTemplateId).toBe(tpl1.id);
  });

  it('supports free ad-hoc workout and preserves existing template cycle', async () => {
    const testDb = createTestDb('adhoc');
    await ensureDatabaseSeeded(testDb);

    const legPress = await testDb.exercises.where('seedKey').equals('leg-press').first();
    expect(legPress).toBeDefined();

    const tpl = await createTemplate(
      {
        name: 'Моя программа',
        description: '',
        cycleOrder: 0,
        scheduledDays: [],
        exercises: [
          {
            id: 'te-lp',
            exerciseId: legPress!.id,
            order: 0,
            targetSets: 3,
            minReps: 10,
            maxReps: 12,
            restSeconds: 150,
            targetRir: 2
          }
        ]
      },
      testDb
    );
    await testDb.settings.update('app-settings', { currentTemplateId: tpl.id });

    const freeSession = await startAdHocWorkoutSession(testDb);
    expect(freeSession.templateId).toBeNull();
    expect(freeSession.templateSnapshot.exercises).toEqual([]);

    await addExerciseToActiveSession(freeSession.id, legPress!, testDb);
    const updatedSession = await testDb.workoutSessions.get(freeSession.id);
    expect(updatedSession?.templateSnapshot.exercises).toHaveLength(1);

    const generatedSets = await testDb.exerciseSets
      .where('workoutSessionId')
      .equals(freeSession.id)
      .toArray();
    expect(generatedSets.length).toBe(3);

    await updateExerciseSet(generatedSets[0]!.id, { weight: 100, reps: 12, completed: true }, testDb);
    await completeWorkoutSession(
      freeSession.id,
      { notes: 'Свободное занятие', subjectiveRating: 4, discardIncompleteSets: true, durationSeconds: 1800 },
      testDb
    );

    const settingsAfter = await testDb.settings.get('app-settings');
    expect(settingsAfter?.currentTemplateId).toBe(tpl.id);
  });

  it('validates JSON backup and executes transactional replace + fullResetDatabase', async () => {
    const testDb = createTestDb('backup');
    await ensureDatabaseSeeded(testDb);

    const smithPress = await testDb.exercises.where('seedKey').equals('incline-smith-press-30').first();
    const tpl = await createTemplate(
      {
        name: 'Тестовый день',
        description: '',
        cycleOrder: 0,
        scheduledDays: [],
        exercises: [
          {
            id: 'te-b1',
            exerciseId: smithPress!.id,
            order: 0,
            targetSets: 1,
            minReps: 8,
            maxReps: 12,
            restSeconds: 120,
            targetRir: 2
          }
        ]
      },
      testDb
    );

    const session = await startWorkoutFromTemplate(tpl.id, testDb);
    const sets = await testDb.exerciseSets.where('workoutSessionId').equals(session.id).toArray();
    await updateExerciseSet(sets[0]!.id, { weight: 50, reps: 10, completed: true }, testDb);
    await completeWorkoutSession(
      session.id,
      { notes: '', subjectiveRating: 5, discardIncompleteSets: true, durationSeconds: 1500 },
      testDb
    );

    const payload = await exportBackupPayload(testDb);
    const json = JSON.stringify(payload);
    const validation = validateBackupJson(json);
    expect(validation.ok).toBe(true);

    await fullResetDatabase(testDb);
    expect(await testDb.workoutSessions.count()).toBe(0);
    expect(await testDb.workoutTemplates.count()).toBe(0);
    expect(await testDb.exercises.count()).toBe(SEED_EXERCISES.length);

    await importBackupPayload(validation.payload!, 'replace', testDb);
    expect(await testDb.workoutSessions.count()).toBe(1);
    expect(await testDb.workoutTemplates.count()).toBe(1);
    expect(await testDb.exercises.count()).toBe(SEED_EXERCISES.length);
  });

  it('adds newly introduced seed exercises cleanly to an existing database without touching existing entries', async () => {
    const testDb = createTestDb('incremental-seed');
    await ensureDatabaseSeeded(testDb);

    const newMachineEx = await testDb.exercises.where('seedKey').equals('pendlay-row').first();
    expect(newMachineEx).toBeDefined();
    await testDb.exercises.delete(newMachineEx!.id);
    expect(await testDb.exercises.count()).toBe(SEED_EXERCISES.length - 1);

    await ensureDatabaseSeeded(testDb);
    expect(await testDb.exercises.count()).toBe(SEED_EXERCISES.length);
  });

  it('applies Full Body A/B/C and other program presets in replace and append modes', async () => {
    const testDb = createTestDb('presets');
    await ensureDatabaseSeeded(testDb);

    const createdAbc = await applyProgramPreset('fullbody-abc', 'replace', testDb);
    expect(createdAbc).toHaveLength(3);
    expect(createdAbc.map((t) => t.name)).toEqual(['Тренировка A', 'Тренировка B', 'Тренировка C']);
    expect(createdAbc[0]!.exercises).toHaveLength(8);
    expect(createdAbc[1]!.exercises).toHaveLength(7);
    expect(createdAbc[2]!.exercises).toHaveLength(8);

    const settingsAfterReplace = await testDb.settings.get('app-settings');
    expect(settingsAfterReplace?.currentTemplateId).toBe(createdAbc[0]!.id);
    expect(settingsAfterReplace?.weeklyWorkoutGoal).toBe(3);
    expect(settingsAfterReplace?.workoutSchedule).toEqual([1, 3, 5]);

    const appended = await applyProgramPreset('fullbody-ab-minimal', 'append', testDb);
    expect(appended).toHaveLength(2);
    expect(await testDb.workoutTemplates.count()).toBe(5);
    expect((await testDb.settings.get('app-settings'))?.currentTemplateId).toBe(createdAbc[0]!.id);
  });
});

it('merges independent databases without breaking history or replacing local data', async () => {
  const local = createTestDb('local');
  const source = createTestDb('source');
  await Promise.all([ensureDatabaseSeeded(local), ensureDatabaseSeeded(source)]);
  const active = await startAdHocWorkoutSession(local);
  const localLeg = await local.exercises.where('seedKey').equals('leg-press').first();
  const remoteLeg = await source.exercises.where('seedKey').equals('leg-press').first();
  expect(remoteLeg!.id).not.toBe(localLeg!.id);
  await addExerciseToActiveSession(active.id, localLeg!, local);
  const original = await exportBackupPayload(local);
  const tpl = await createTemplate({
    name: 'Legs', description: '', cycleOrder: 0, scheduledDays: [],
    exercises: [{ id: 'legs', exerciseId: remoteLeg!.id, order: 0, targetSets: 2,
      minReps: 8, maxReps: 12, restSeconds: 120, targetRir: 2 }]
  }, source);
  const session = await startWorkoutFromTemplate(tpl.id, source);
  const sets = await source.exerciseSets.toArray();
  for (const set of sets) {
    await updateExerciseSet(set.id, { weight: 120, reps: 10, completed: true }, source);
  }
  await completeWorkoutSession(session.id, {
    notes: 'Keep', subjectiveRating: 4, discardIncompleteSets: false
  }, source);
  await source.exercises.add({
    ...remoteLeg!, id: 'custom-leg', seedKey: undefined, isCustom: true,
    name: 'Custom', alternativeExerciseIds: [remoteLeg!.id]
  });
  const raw = JSON.stringify(await exportBackupPayload(source));
  const backup = validateBackupJson(raw).payload!;
  const result = await importBackupPayload(backup, 'merge', local);
  expect(result).toEqual({ importedSessions: 1, importedSets: 2, importedExercises: 1 });
  expect((await local.exercises.get('custom-leg'))!.alternativeExerciseIds).toEqual([localLeg!.id]);
  expect(backup.workoutTemplates[0]!.exercises[0]!.exerciseId).toBe(remoteLeg!.id);
  expect((await local.workoutTemplates.get(tpl.id))!.exercises[0]!.exerciseId).toBe(localLeg!.id);
  const imported = await local.workoutSessions.get(session.id);
  expect(imported!.templateSnapshot.exercises[0]!.exerciseId).toBe(localLeg!.id);
  expect(imported!.notes).toBe('Keep');
  const importedSets = await local.exerciseSets.where('workoutSessionId').equals(session.id).toArray();
  const first = importedSets[0]!;
  const comparable = await getLastComparableWorkingSets(
    localLeg!.id, first.equipmentVariantId, first.weightMode, local
  );
  expect(comparable.map(s => s.setNumber)).toEqual([1, 2]);
  expect(comparable.every(s => s.weight === 120 && s.reps === 10)).toBe(true);
  expect(await getLastComparableWorkingSets(
    localLeg!.id, first.equipmentVariantId, first.weightMode, local, session.id
  )).toEqual([]);
  expect(await getLastComparableWorkingSets(
    localLeg!.id, 'other-machine', first.weightMode, local
  )).toEqual([]);
  expect(importedSets).toEqual(backup.exerciseSets.map(s => ({ ...s, exerciseId: localLeg!.id })));
  expect(await importBackupPayload(backup, 'merge', local)).toEqual({
    importedExercises: 0, importedSessions: 0, importedSets: 0
  });
  expect(await local.workoutSessions.get(active.id)).toEqual(original.workoutSessions[0]);
  expect(await local.exerciseSets.where('workoutSessionId').equals(active.id).toArray())
    .toEqual(original.exerciseSets);
  expect(await local.settings.get('app-settings')).toEqual(original.settings);
});

it('rolls back failed imports and preserves completed history after reopening', async () => {
  const local = createTestDb('rollback');
  await ensureDatabaseSeeded(local);
  const session = await startAdHocWorkoutSession(local);
  const exercise = (await local.exercises.toArray())[0]!;
  await addExerciseToActiveSession(session.id, exercise, local);
  const set = (await local.exerciseSets.toArray())[0]!;
  await updateExerciseSet(set.id, { weight: 55, reps: 9, completed: true }, local);
  await completeWorkoutSession(session.id, {
    notes: 'Original', subjectiveRating: 5, discardIncompleteSets: true
  }, local);
  const original = await exportBackupPayload(local);
  const duplicate = { ...original.exerciseSets[0]!, id: 'duplicate', workoutSessionId: 'new' };
  const broken = {
    ...original,
    workoutSessions: [{ ...original.workoutSessions[0]!, id: 'new' }],
    exerciseSets: [duplicate, duplicate]
  };
  for (const mode of ['merge', 'replace'] as const) {
    await expect(importBackupPayload(broken, mode, local)).rejects.toThrow();
    local.close();
    await local.open();
    expect(await local.workoutSessions.toArray()).toEqual(original.workoutSessions);
    expect(await local.exerciseSets.toArray()).toEqual(original.exerciseSets);
    expect(await local.exercises.toArray()).toEqual(original.exercises);
    expect(await local.settings.get('app-settings')).toEqual(original.settings);
  }
});

it('does not hide an ongoing workout when merging another active session', async () => {
  const local = createTestDb('ongoing');
  await ensureDatabaseSeeded(local);
  const active = await startAdHocWorkoutSession(local);
  const copy = await exportBackupPayload(local);
  copy.workoutSessions = [{ ...active, id: 'different' }];
  await expect(importBackupPayload(copy, 'merge', local)).rejects.toThrow('незавершённая');
  expect(await local.workoutSessions.toArray()).toEqual([active]);
});
