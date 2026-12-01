import { afterEach, describe, expect, it } from 'vitest';
import { SEED_EXERCISES } from '@/data/exercises';
import { GymTrackDatabase } from '@/db/database';
import {
  completeWorkoutSession,
  deleteExerciseFromLibrary,
  exportBackupPayload,
  getAllTemplates,
  getSettings,
  importBackupPayload,
  startWorkoutFromTemplate,
  updateExerciseSet,
  validateBackupJson
} from '@/db/repositories';
import { ensureDatabaseSeeded } from '@/db/seed';
import { countTemplateWorkingSets } from '@/utils/metrics';

const createdDbs: GymTrackDatabase[] = [];

function createTestDb(name: string): GymTrackDatabase {
  const instance = new GymTrackDatabase(`test-${name}-${Math.random().toString(36).slice(2)}`);
  createdDbs.push(instance);
  return instance;
}

afterEach(async () => {
  while (createdDbs.length > 0) {
    const dbInstance = createdDbs.pop();
    if (dbInstance) {
      await dbInstance.delete();
    }
  }
});

describe('IndexedDB seeding, cycle, history safety, and backup', () => {
  it('seeds Full Body A/B/C once without duplicating exercises across repeated calls', async () => {
    const testDb = createTestDb('seed-once');
    await ensureDatabaseSeeded(testDb);
    await ensureDatabaseSeeded(testDb);

    const exercises = await testDb.exercises.toArray();
    const templates = await getAllTemplates(testDb);
    expect(exercises.length).toBe(SEED_EXERCISES.length);
    const seedKeySet = new Set(exercises.map((e) => e.seedKey));
    expect(seedKeySet.size).toBe(SEED_EXERCISES.length);
    const exerciseIdSet = new Set(exercises.map((e) => e.id));
    for (const ex of exercises) {
      for (const altId of ex.alternativeExerciseIds) {
        expect(exerciseIdSet.has(altId)).toBe(true);
      }
    }
    expect(templates.map((t) => t.name)).toEqual(['Тренировка A', 'Тренировка B', 'Тренировка C']);
    expect(countTemplateWorkingSets(templates[0]!)).toBe(19);
    expect(countTemplateWorkingSets(templates[1]!)).toBe(17);
    expect(countTemplateWorkingSets(templates[2]!)).toBe(19);

    const settings = await getSettings(testDb);
    expect(settings.legPressBaseWeight).toBe(46);
    expect(settings.weeklyWorkoutGoal).toBe(3);
  });

  it('starts a workout as an independent snapshot, advances A->B->C on completion, and preserves history if exercise is deleted', async () => {
    const testDb = createTestDb('workout-flow');
    await ensureDatabaseSeeded(testDb);
    const templates = await getAllTemplates(testDb);
    const templateA = templates[0]!;
    const templateB = templates[1]!;

    const session = await startWorkoutFromTemplate(templateA.id, testDb);
    expect(session.status).toBe('active');

    const sets = await testDb.exerciseSets.where('workoutSessionId').equals(session.id).toArray();
    // Includes unilateral left+right pairs for Сгибание ноги в нижнем блоке (2 sets -> 4 side rows), total rows = 17 + 4 = 21
    expect(sets.length).toBe(21);

    const firstSet = sets[0]!;
    await updateExerciseSet(firstSet.id, { weight: 65, reps: 10, rir: 2, completed: true }, testDb);

    await completeWorkoutSession(
      session.id,
      { notes: 'Отличная тренировка', subjectiveRating: 5, discardIncompleteSets: true },
      testDb
    );

    const settingsAfter = await getSettings(testDb);
    expect(settingsAfter.currentTemplateId).toBe(templateB.id);

    const completedSets = await testDb.exerciseSets.where('workoutSessionId').equals(session.id).toArray();
    expect(completedSets.length).toBe(1);

    // Deleting the exercise from library must not destroy workout history
    await deleteExerciseFromLibrary(firstSet.exerciseId, testDb);
    const storedSession = await testDb.workoutSessions.get(session.id);
    const storedSets = await testDb.exerciseSets.where('workoutSessionId').equals(session.id).toArray();
    expect(storedSession?.status).toBe('completed');
    expect(storedSets.length).toBe(1);
    expect(storedSession?.templateSnapshot.exercises.length).toBe(8);
  });

  it('validates backup JSON safely and prevents duplicate records on merge import', async () => {
    const testDb = createTestDb('backup-flow');
    await ensureDatabaseSeeded(testDb);

    const invalidResult = validateBackupJson('{"schemaVersion": 1, "bad": true}');
    expect(invalidResult.ok).toBe(false);

    const payload = await exportBackupPayload(testDb);
    const serialized = JSON.stringify(payload);
    const validated = validateBackupJson(serialized);
    expect(validated.ok).toBe(true);

    const mergeResult = await importBackupPayload(validated.payload!, 'merge', testDb);
    expect(mergeResult.importedExercises).toBe(0);

    const replaceResult = await importBackupPayload(validated.payload!, 'replace', testDb);
    expect(replaceResult.importedExercises).toBe(payload.exercises.length);
  });

  it('incrementally adds newly introduced library exercises to an existing DB without duplicating old ones', async () => {
    const testDb = createTestDb('incremental-topup');
    await ensureDatabaseSeeded(testDb);

    // Simulate older DB state by deleting 5 newer exercises while keeping settings and templates
    const allEx = await testDb.exercises.toArray();
    const removed = allEx.slice(-5);
    await testDb.exercises.bulkDelete(removed.map((e) => e.id));
    expect(await testDb.exercises.count()).toBe(SEED_EXERCISES.length - 5);

    await ensureDatabaseSeeded(testDb);
    expect(await testDb.exercises.count()).toBe(SEED_EXERCISES.length);
  });
});
