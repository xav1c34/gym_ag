import {
  addDays,
  endOfDay,
  format,
  parseISO,
  startOfDay
} from 'date-fns';
import {
  type ActiveTimerState,
  type AppSettings,
  type BackupPayload,
  type BodyMeasurement,
  type EquipmentVariant,
  type Exercise,
  type ExerciseBaseline,
  type ExerciseSet,
  type LegPressSetupMeta,
  type SessionExerciseSnapshot,
  type SetSide,
  type SetType,
  type WorkoutSession,
  type WorkoutTemplate
} from '@/types';
import { PROGRAM_PRESETS } from '@/data/program';
import { backupPayloadSchema } from '@/utils/validation';
import {
  CURRENT_SCHEMA_VERSION,
  createId,
  db,
  type GymTrackDatabase
} from './database';
import { ensureDatabaseSeeded } from './seed';

export async function getAllExercises(targetDb: GymTrackDatabase = db): Promise<Exercise[]> {
  return targetDb.exercises.orderBy('name').toArray();
}

export async function createExercise(
  input: Omit<Exercise, 'id' | 'createdAt' | 'updatedAt'>,
  targetDb: GymTrackDatabase = db
): Promise<Exercise> {
  const nowIso = new Date().toISOString();
  const exercise: Exercise = {
    ...input,
    id: createId(),
    isCustom: true,
    createdAt: nowIso,
    updatedAt: nowIso
  };
  await targetDb.exercises.add(exercise);
  return exercise;
}

export async function updateExercise(
  id: string,
  patch: Partial<Omit<Exercise, 'id' | 'createdAt'>>,
  targetDb: GymTrackDatabase = db
): Promise<void> {
  await targetDb.exercises.update(id, {
    ...patch,
    updatedAt: new Date().toISOString()
  });
}

/**
 * Deletes an exercise from the library without removing historical sessions or logged sets.
 */
export async function deleteExerciseFromLibrary(
  id: string,
  targetDb: GymTrackDatabase = db
): Promise<void> {
  await targetDb.transaction('rw', targetDb.exercises, targetDb.workoutTemplates, async () => {
    await targetDb.exercises.delete(id);
    const templates = await targetDb.workoutTemplates.toArray();
    const nowIso = new Date().toISOString();
    for (const tpl of templates) {
      if (tpl.exercises.some((ex) => ex.exerciseId === id)) {
        const remaining = tpl.exercises
          .filter((ex) => ex.exerciseId !== id)
          .map((ex, idx) => ({ ...ex, order: idx }));
        await targetDb.workoutTemplates.update(tpl.id, {
          exercises: remaining,
          updatedAt: nowIso
        });
      }
    }
  });
}

export async function getAllTemplates(
  targetDb: GymTrackDatabase = db
): Promise<WorkoutTemplate[]> {
  const list = await targetDb.workoutTemplates.toArray();
  return list.toSorted((a, b) => a.cycleOrder - b.cycleOrder);
}

export async function saveTemplate(
  template: WorkoutTemplate,
  targetDb: GymTrackDatabase = db
): Promise<void> {
  await targetDb.workoutTemplates.put({
    ...template,
    updatedAt: new Date().toISOString()
  });
}

export async function createTemplate(
  input: Omit<WorkoutTemplate, 'id' | 'createdAt' | 'updatedAt'>,
  targetDb: GymTrackDatabase = db
): Promise<WorkoutTemplate> {
  const nowIso = new Date().toISOString();
  const template: WorkoutTemplate = {
    ...input,
    id: createId(),
    createdAt: nowIso,
    updatedAt: nowIso
  };
  await targetDb.workoutTemplates.add(template);
  return template;
}

export async function duplicateTemplate(
  templateId: string,
  targetDb: GymTrackDatabase = db
): Promise<WorkoutTemplate> {
  const source = await targetDb.workoutTemplates.get(templateId);
  if (!source) {
    throw new Error('Шаблон тренировки не найден');
  }
  const all = await getAllTemplates(targetDb);
  const maxOrder = all.reduce((acc, t) => Math.max(acc, t.cycleOrder), -1);
  const nowIso = new Date().toISOString();
  const copy: WorkoutTemplate = {
    ...structuredClone(source),
    id: createId(),
    seedKey: undefined,
    name: `${source.name} (копия)`,
    cycleOrder: maxOrder + 1,
    exercises: source.exercises.map((ex, idx) => ({
      ...ex,
      id: createId(),
      order: idx
    })),
    createdAt: nowIso,
    updatedAt: nowIso
  };
  await targetDb.workoutTemplates.add(copy);
  return copy;
}

export async function deleteTemplate(
  templateId: string,
  targetDb: GymTrackDatabase = db
): Promise<void> {
  await targetDb.transaction('rw', targetDb.workoutTemplates, targetDb.settings, async () => {
    await targetDb.workoutTemplates.delete(templateId);
    const remaining = await getAllTemplates(targetDb);
    const reordered = remaining.map((t, idx) => ({ ...t, cycleOrder: idx }));
    await targetDb.workoutTemplates.bulkPut(reordered);

    const settings = await targetDb.settings.get('app-settings');
    if (settings && settings.currentTemplateId === templateId) {
      await targetDb.settings.update('app-settings', {
        currentTemplateId: reordered[0]?.id ?? null
      });
    }
  });
}

interface ResolvedTemplateDraft {
  seedKey?: string;
  name: string;
  description: string;
  scheduledDays: number[];
  exercises: Array<{
    exerciseId: string;
    targetSets: number;
    minReps: number;
    maxReps: number;
    restSeconds: number;
    targetRir: number | null;
  }>;
}

async function applyTemplateDraftsInTx(
  params: {
    drafts: ResolvedTemplateDraft[];
    weeklyWorkoutGoal: number;
    workoutSchedule: number[];
    mode: 'replace' | 'append';
  },
  targetDb: GymTrackDatabase
): Promise<WorkoutTemplate[]> {
  return targetDb.transaction(
    'rw',
    targetDb.workoutTemplates,
    targetDb.settings,
    async () => {
      const existingTemplates = await getAllTemplates(targetDb);
      const startOrder =
        params.mode === 'replace'
          ? 0
          : existingTemplates.reduce((acc, t) => Math.max(acc, t.cycleOrder), -1) + 1;

      if (params.mode === 'replace') {
        await targetDb.workoutTemplates.clear();
      }

      const nowIso = new Date().toISOString();
      const createdTemplates: WorkoutTemplate[] = params.drafts.map((day, idx) => ({
        id: createId(),
        seedKey: params.mode === 'replace' ? day.seedKey : undefined,
        name: day.name,
        description: day.description,
        cycleOrder: startOrder + idx,
        scheduledDays: [...day.scheduledDays],
        exercises: day.exercises.map((item, exIdx) => ({
          id: createId(),
          exerciseId: item.exerciseId,
          order: exIdx,
          targetSets: item.targetSets,
          minReps: item.minReps,
          maxReps: item.maxReps,
          restSeconds: item.restSeconds,
          targetRir: item.targetRir
        })),
        createdAt: nowIso,
        updatedAt: nowIso
      }));

      if (createdTemplates.length > 0) {
        await targetDb.workoutTemplates.bulkAdd(createdTemplates);
      }

      const settings = await targetDb.settings.get('app-settings');
      if (settings) {
        if (params.mode === 'replace') {
          await targetDb.settings.update('app-settings', {
            currentTemplateId: createdTemplates[0]?.id ?? null,
            weeklyWorkoutGoal: params.weeklyWorkoutGoal,
            workoutSchedule: [...params.workoutSchedule]
          });
        } else if (!settings.currentTemplateId && createdTemplates[0]) {
          await targetDb.settings.update('app-settings', {
            currentTemplateId: createdTemplates[0].id
          });
        }
      }

      return createdTemplates;
    }
  );
}

export async function applyProgramPreset(
  presetId: string,
  mode: 'replace' | 'append' = 'replace',
  targetDb: GymTrackDatabase = db
): Promise<WorkoutTemplate[]> {
  const preset = PROGRAM_PRESETS.find((p) => p.id === presetId);
  if (!preset) {
    throw new Error('Пресет программы не найден');
  }

  await ensureDatabaseSeeded(targetDb);
  const exercises = await targetDb.exercises.toArray();
  const seedKeyToId = new Map<string, string>();
  for (const ex of exercises) {
    if (ex.seedKey) {
      seedKeyToId.set(ex.seedKey, ex.id);
    }
  }

  const drafts: ResolvedTemplateDraft[] = preset.days.map((day) => ({
    seedKey: day.seedKey,
    name: day.name,
    description: day.description,
    scheduledDays: day.scheduledDays,
    exercises: day.exercises
      .map((item) => {
        const resolvedId = seedKeyToId.get(item.exerciseSeedKey);
        if (!resolvedId) return null;
        return {
          exerciseId: resolvedId,
          targetSets: item.targetSets,
          minReps: item.minReps,
          maxReps: item.maxReps,
          restSeconds: item.restSeconds,
          targetRir: item.targetRir
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
  }));

  return applyTemplateDraftsInTx(
    {
      drafts,
      weeklyWorkoutGoal: preset.daysPerWeek,
      workoutSchedule: preset.schedule,
      mode
    },
    targetDb
  );
}

export async function applyGeneratedProgram(
  params: {
    days: Array<{
      name: string;
      description: string;
      scheduledDays: number[];
      exercises: Array<{
        exerciseId: string;
        targetSets: number;
        minReps: number;
        maxReps: number;
        restSeconds: number;
        targetRir: number | null;
      }>;
    }>;
    weeklyWorkoutGoal: number;
    workoutSchedule: number[];
  },
  mode: 'replace' | 'append' = 'replace',
  targetDb: GymTrackDatabase = db
): Promise<WorkoutTemplate[]> {
  await ensureDatabaseSeeded(targetDb);
  return applyTemplateDraftsInTx(
    {
      drafts: params.days,
      weeklyWorkoutGoal: params.weeklyWorkoutGoal,
      workoutSchedule: params.workoutSchedule,
      mode
    },
    targetDb
  );
}

export async function getSettings(targetDb: GymTrackDatabase = db): Promise<AppSettings> {
  await ensureDatabaseSeeded(targetDb);
  const settings = await targetDb.settings.get('app-settings');
  if (!settings) {
    throw new Error('Настройки приложения не найдены');
  }
  return settings;
}

export async function updateSettings(
  patch: Partial<Omit<AppSettings, 'id'>>,
  targetDb: GymTrackDatabase = db
): Promise<AppSettings> {
  const current = await getSettings(targetDb);
  const updated: AppSettings = {
    ...current,
    ...patch,
    id: 'app-settings'
  };
  await targetDb.settings.put(updated);
  return updated;
}

export function getDefaultVariantForExercise(
  exercise: Exercise,
  settings: AppSettings
): EquipmentVariant {
  if (exercise.equipment === 'leg_press') {
    const lpVariant = settings.equipmentVariants.find(
      (v) => v.exerciseKey === 'leg-press' && v.isDefault
    ) ?? settings.equipmentVariants.find((v) => v.exerciseKey === 'leg-press');
    if (lpVariant) {
      return lpVariant;
    }
    return {
      id: 'leg-press-standard',
      exerciseKey: 'leg-press',
      name: 'Жим ногами (основной тренажёр)',
      baseWeight: settings.legPressBaseWeight,
      defaultWeightMode: exercise.weightMode,
      weightIncrement: exercise.weightIncrement,
      isDefault: true
    };
  }
  return {
    id: 'default',
    exerciseKey: exercise.seedKey ?? exercise.id,
    name: exercise.name,
    baseWeight: exercise.equipmentBaseWeight,
    defaultWeightMode: exercise.weightMode,
    weightIncrement: exercise.weightIncrement,
    isDefault: true
  };
}

export async function getLastComparableWorkingSets(
  exerciseId: string,
  equipmentVariantId: string,
  weightMode: Exercise['weightMode'],
  targetDb: GymTrackDatabase = db,
  excludeSessionId?: string
): Promise<ExerciseSet[]> {
  const completedSessions = await targetDb.workoutSessions
    .where('status')
    .equals('completed')
    .toArray();

  const sortedSessions = completedSessions
    .filter((s) => s.id !== excludeSessionId)
    .toSorted((a, b) => (b.completedAt ?? b.startedAt).localeCompare(a.completedAt ?? a.startedAt));

  for (const session of sortedSessions) {
    const sets = await targetDb.exerciseSets
      .where('workoutSessionId')
      .equals(session.id)
      .toArray();

    const matching = sets
      .filter(
        (s) =>
          s.exerciseId === exerciseId &&
          s.completed &&
          s.setType === 'working' &&
          s.equipmentVariantId === equipmentVariantId &&
          s.weightMode === weightMode
      )
      .toSorted((a, b) => a.setNumber - b.setNumber);

    if (matching.length > 0) {
      return matching;
    }
  }

  return [];
}

function createPreFilledSetsForExercise(
  sessionId: string,
  snapshot: SessionExerciseSnapshot,
  targetSetsCount: number,
  previousSets: ExerciseSet[],
  baseline?: ExerciseBaseline
): ExerciseSet[] {
  const result: ExerciseSet[] = [];
  const sides: SetSide[] = snapshot.unilateral ? ['left', 'right'] : ['bilateral'];

  for (let setNum = 1; setNum <= targetSetsCount; setNum++) {
    for (const side of sides) {
      const prevExact =
        previousSets.find((p) => p.setNumber === setNum && p.side === side) ??
        previousSets.find((p) => p.setNumber === setNum) ??
        previousSets.at(-1);

      const defaultWeight = prevExact
        ? prevExact.weight
        : baseline &&
            baseline.equipmentVariantId === snapshot.equipmentVariantId &&
            baseline.weightMode === snapshot.weightMode
          ? baseline.weight
          : 0;

      const defaultReps = prevExact
        ? prevExact.reps
        : baseline &&
            baseline.equipmentVariantId === snapshot.equipmentVariantId &&
            baseline.weightMode === snapshot.weightMode
          ? baseline.reps
          : snapshot.minReps;

      result.push({
        id: createId(),
        workoutSessionId: sessionId,
        sessionExerciseId: snapshot.id,
        exerciseId: snapshot.exerciseId,
        setNumber: setNum,
        setType: 'working',
        weight: defaultWeight,
        weightMode: snapshot.weightMode,
        equipmentBaseWeight: snapshot.equipmentBaseWeight,
        equipmentVariantId: snapshot.equipmentVariantId,
        reps: defaultReps,
        rir: null,
        side,
        techniqueRating: 'good',
        painReported: false,
        completed: false,
        completedAt: null,
        notes: ''
      });
    }
  }

  return result;
}

export async function getActiveWorkoutSession(
  targetDb: GymTrackDatabase = db
): Promise<WorkoutSession | null> {
  const active = await targetDb.workoutSessions.where('status').equals('active').first();
  return active ?? null;
}

async function buildSessionExerciseAndSets(params: {
  sessionId: string;
  exercise: Exercise;
  order: number;
  targetSets: number;
  minReps: number;
  maxReps: number;
  restSeconds: number;
  targetRir: number | null;
  notes?: string;
  settings: AppSettings;
  targetDb: GymTrackDatabase;
}): Promise<{ snapshot: SessionExerciseSnapshot; sets: ExerciseSet[] }> {
  const variant = getDefaultVariantForExercise(params.exercise, params.settings);
  const snapshot: SessionExerciseSnapshot = {
    id: createId(),
    exerciseId: params.exercise.id,
    exerciseName: params.exercise.name,
    primaryMuscles: [...params.exercise.primaryMuscles],
    secondaryMuscles: [...params.exercise.secondaryMuscles],
    equipment: params.exercise.equipment,
    movementType: params.exercise.movementType,
    unilateral: params.exercise.unilateral,
    weightMode: variant.defaultWeightMode,
    equipmentBaseWeight: variant.baseWeight,
    weightIncrement: variant.weightIncrement || params.exercise.weightIncrement,
    order: params.order,
    targetSets: params.targetSets,
    minReps: params.minReps,
    maxReps: params.maxReps,
    restSeconds: params.restSeconds,
    targetRir: params.targetRir,
    equipmentVariantId: variant.id,
    equipmentVariantName: variant.name,
    legPressMeta: variant.legPressMeta ? { ...variant.legPressMeta } : undefined,
    skipped: false,
    notes: params.notes ?? ''
  };

  const prevSets = await getLastComparableWorkingSets(
    params.exercise.id,
    snapshot.equipmentVariantId,
    snapshot.weightMode,
    params.targetDb
  );
  const baseline = Object.values(params.settings.exerciseBaselines).find(
    (b) =>
      b.exerciseId === params.exercise.id &&
      b.equipmentVariantId === snapshot.equipmentVariantId &&
      b.weightMode === snapshot.weightMode
  );

  const sets = createPreFilledSetsForExercise(
    params.sessionId,
    snapshot,
    params.targetSets,
    prevSets,
    baseline
  );

  return { snapshot, sets };
}

export async function startAdHocWorkoutSession(
  targetDb: GymTrackDatabase = db
): Promise<WorkoutSession> {
  const existingActive = await getActiveWorkoutSession(targetDb);
  if (existingActive) {
    return existingActive;
  }

  const session: WorkoutSession = {
    id: createId(),
    templateId: null,
    templateSnapshot: {
      name: 'Свободная тренировка',
      description: 'Произвольный набор упражнений',
      cycleOrder: 0,
      exercises: []
    },
    startedAt: new Date().toISOString(),
    completedAt: null,
    status: 'active',
    durationSeconds: 0,
    notes: '',
    subjectiveRating: null,
    activeTimer: null
  };

  await targetDb.workoutSessions.add(session);
  return session;
}

export async function addExerciseToActiveSession(
  sessionId: string,
  exercise: Exercise,
  targetDb: GymTrackDatabase = db
): Promise<void> {
  const session = await targetDb.workoutSessions.get(sessionId);
  if (!session) return;
  const settings = await getSettings(targetDb);
  const nextOrder = session.templateSnapshot.exercises.length;

  const built = await buildSessionExerciseAndSets({
    sessionId,
    exercise,
    order: nextOrder,
    targetSets: 3,
    minReps: exercise.recommendedRepRange.min,
    maxReps: exercise.recommendedRepRange.max,
    restSeconds: exercise.defaultRestSeconds,
    targetRir: settings.defaultTargetRir,
    settings,
    targetDb
  });

  await targetDb.transaction('rw', targetDb.workoutSessions, targetDb.exerciseSets, async () => {
    const fresh = await targetDb.workoutSessions.get(sessionId);
    if (!fresh) return;
    await targetDb.workoutSessions.update(sessionId, {
      templateSnapshot: {
        ...fresh.templateSnapshot,
        exercises: [...fresh.templateSnapshot.exercises, built.snapshot]
      }
    });
    if (built.sets.length > 0) {
      await targetDb.exerciseSets.bulkAdd(built.sets);
    }
  });
}

export async function startWorkoutFromTemplate(
  templateId: string,
  targetDb: GymTrackDatabase = db
): Promise<WorkoutSession> {
  const existingActive = await getActiveWorkoutSession(targetDb);
  if (existingActive) {
    return existingActive;
  }

  const template = await targetDb.workoutTemplates.get(templateId);
  if (!template) {
    throw new Error('Выбранный шаблон тренировки не найден');
  }

  const settings = await getSettings(targetDb);
  const allExercises = await targetDb.exercises.toArray();
  const exerciseMap = new Map(allExercises.map((e) => [e.id, e]));

  const sessionId = createId();
  const nowIso = new Date().toISOString();
  const sortedItems = template.exercises.toSorted((a, b) => a.order - b.order);

  const snapshots: SessionExerciseSnapshot[] = [];
  const setsToInsert: ExerciseSet[] = [];

  for (let idx = 0; idx < sortedItems.length; idx++) {
    const item = sortedItems[idx]!;
    const ex = exerciseMap.get(item.exerciseId);
    if (!ex) continue;

    const built = await buildSessionExerciseAndSets({
      sessionId,
      exercise: ex,
      order: idx,
      targetSets: item.targetSets,
      minReps: item.minReps,
      maxReps: item.maxReps,
      restSeconds: item.restSeconds,
      targetRir: item.targetRir,
      notes: item.notes,
      settings,
      targetDb
    });
    snapshots.push(built.snapshot);
    setsToInsert.push(...built.sets);
  }

  const session: WorkoutSession = {
    id: sessionId,
    templateId: template.id,
    templateSnapshot: {
      name: template.name,
      description: template.description,
      cycleOrder: template.cycleOrder,
      exercises: snapshots
    },
    startedAt: nowIso,
    completedAt: null,
    status: 'active',
    durationSeconds: 0,
    notes: '',
    subjectiveRating: null,
    activeTimer: null
  };

  await targetDb.transaction('rw', targetDb.workoutSessions, targetDb.exerciseSets, async () => {
    await targetDb.workoutSessions.add(session);
    if (setsToInsert.length > 0) {
      await targetDb.exerciseSets.bulkAdd(setsToInsert);
    }
  });

  return session;
}

export async function repeatWorkoutFromSession(
  sourceSessionId: string,
  targetDb: GymTrackDatabase = db
): Promise<WorkoutSession> {
  const existingActive = await getActiveWorkoutSession(targetDb);
  if (existingActive) {
    return existingActive;
  }

  const source = await targetDb.workoutSessions.get(sourceSessionId);
  if (!source) {
    throw new Error('Исходная тренировка не найдена');
  }

  const sourceSets = await targetDb.exerciseSets
    .where('workoutSessionId')
    .equals(sourceSessionId)
    .toArray();

  const sessionId = createId();
  const nowIso = new Date().toISOString();
  const snapshots: SessionExerciseSnapshot[] = [];
  const setsToInsert: ExerciseSet[] = [];

  const ordered = source.templateSnapshot.exercises.toSorted((a, b) => a.order - b.order);
  for (let idx = 0; idx < ordered.length; idx++) {
    const oldEx = ordered[idx]!;
    const newSessionExerciseId = createId();
    const snapshot: SessionExerciseSnapshot = {
      ...structuredClone(oldEx),
      id: newSessionExerciseId,
      order: idx,
      skipped: false
    };
    snapshots.push(snapshot);

    const prevWorking = sourceSets
      .filter((s) => s.sessionExerciseId === oldEx.id && s.completed && s.setType === 'working')
      .toSorted((a, b) => a.setNumber - b.setNumber);

    const initialSets = createPreFilledSetsForExercise(
      sessionId,
      snapshot,
      snapshot.targetSets,
      prevWorking
    );
    setsToInsert.push(...initialSets);
  }

  const session: WorkoutSession = {
    id: sessionId,
    templateId: source.templateId,
    templateSnapshot: {
      name: source.templateSnapshot.name,
      description: source.templateSnapshot.description,
      cycleOrder: source.templateSnapshot.cycleOrder,
      exercises: snapshots
    },
    startedAt: nowIso,
    completedAt: null,
    status: 'active',
    durationSeconds: 0,
    notes: '',
    subjectiveRating: null,
    activeTimer: null
  };

  await targetDb.transaction('rw', targetDb.workoutSessions, targetDb.exerciseSets, async () => {
    await targetDb.workoutSessions.add(session);
    if (setsToInsert.length > 0) {
      await targetDb.exerciseSets.bulkAdd(setsToInsert);
    }
  });

  return session;
}

export async function getSessionSets(
  workoutSessionId: string,
  targetDb: GymTrackDatabase = db
): Promise<ExerciseSet[]> {
  return targetDb.exerciseSets
    .where('workoutSessionId')
    .equals(workoutSessionId)
    .toArray();
}

export async function updateExerciseSet(
  setId: string,
  patch: Partial<ExerciseSet>,
  targetDb: GymTrackDatabase = db
): Promise<void> {
  await targetDb.exerciseSets.update(setId, patch);
}

export async function addSetToSessionExercise(
  params: {
    workoutSessionId: string;
    sessionExercise: SessionExerciseSnapshot;
    setType?: SetType;
    copyPreviousFrom?: ExerciseSet;
  },
  targetDb: GymTrackDatabase = db
): Promise<ExerciseSet[]> {
  const existing = await targetDb.exerciseSets
    .where('[workoutSessionId+sessionExerciseId]')
    .equals([params.workoutSessionId, params.sessionExercise.id])
    .toArray();

  const maxSetNumber = existing.reduce((acc, s) => Math.max(acc, s.setNumber), 0);
  const nextNum = maxSetNumber + 1;
  const sides: SetSide[] = params.sessionExercise.unilateral ? ['left', 'right'] : ['bilateral'];

  const added: ExerciseSet[] = sides.map((side) => {
    const prevSameSide =
      params.copyPreviousFrom ??
      existing.filter((s) => s.side === side).toSorted((a, b) => a.setNumber - b.setNumber).at(-1) ??
      existing.toSorted((a, b) => a.setNumber - b.setNumber).at(-1);

    return {
      id: createId(),
      workoutSessionId: params.workoutSessionId,
      sessionExerciseId: params.sessionExercise.id,
      exerciseId: params.sessionExercise.exerciseId,
      setNumber: nextNum,
      setType: params.setType ?? 'working',
      weight: prevSameSide?.weight ?? 0,
      weightMode: params.sessionExercise.weightMode,
      equipmentBaseWeight: params.sessionExercise.equipmentBaseWeight,
      equipmentVariantId: params.sessionExercise.equipmentVariantId,
      reps: prevSameSide?.reps ?? params.sessionExercise.minReps,
      rir: null,
      side,
      techniqueRating: 'good',
      painReported: false,
      completed: false,
      completedAt: null,
      notes: ''
    };
  });

  await targetDb.exerciseSets.bulkAdd(added);
  return added;
}

export async function removeSetById(
  setId: string,
  targetDb: GymTrackDatabase = db
): Promise<void> {
  await targetDb.exerciseSets.delete(setId);
}

export async function saveSessionTimer(
  sessionId: string,
  activeTimer: ActiveTimerState | null,
  targetDb: GymTrackDatabase = db
): Promise<void> {
  await targetDb.workoutSessions.update(sessionId, { activeTimer });
}

export async function updateSessionSnapshotExercises(
  sessionId: string,
  exercises: SessionExerciseSnapshot[],
  targetDb: GymTrackDatabase = db
): Promise<void> {
  const session = await targetDb.workoutSessions.get(sessionId);
  if (!session) return;
  await targetDb.workoutSessions.update(sessionId, {
    templateSnapshot: {
      ...session.templateSnapshot,
      exercises
    }
  });
}

export async function replaceExerciseInSession(
  params: {
    sessionId: string;
    sessionExerciseId: string;
    newExercise: Exercise;
    suggestedWeight?: number;
  },
  targetDb: GymTrackDatabase = db
): Promise<void> {
  const session = await targetDb.workoutSessions.get(params.sessionId);
  if (!session) return;
  const settings = await getSettings(targetDb);
  const variant = getDefaultVariantForExercise(params.newExercise, settings);

  const prevSets = await getLastComparableWorkingSets(
    params.newExercise.id,
    variant.id,
    variant.defaultWeightMode,
    targetDb,
    params.sessionId
  );

  await targetDb.transaction('rw', targetDb.workoutSessions, targetDb.exerciseSets, async () => {
    const oldEx = session.templateSnapshot.exercises.find(
      (e) => e.id === params.sessionExerciseId
    );
    if (!oldEx) return;

    const updatedEx: SessionExerciseSnapshot = {
      ...oldEx,
      exerciseId: params.newExercise.id,
      exerciseName: params.newExercise.name,
      primaryMuscles: [...params.newExercise.primaryMuscles],
      secondaryMuscles: [...params.newExercise.secondaryMuscles],
      equipment: params.newExercise.equipment,
      movementType: params.newExercise.movementType,
      unilateral: params.newExercise.unilateral,
      weightMode: variant.defaultWeightMode,
      equipmentBaseWeight: variant.baseWeight,
      weightIncrement: variant.weightIncrement || params.newExercise.weightIncrement,
      restSeconds: params.newExercise.defaultRestSeconds,
      equipmentVariantId: variant.id,
      equipmentVariantName: variant.name,
      legPressMeta: variant.legPressMeta ? { ...variant.legPressMeta } : undefined
    };

    const nextExercises = session.templateSnapshot.exercises.map((e) =>
      e.id === params.sessionExerciseId ? updatedEx : e
    );

    await targetDb.workoutSessions.update(params.sessionId, {
      templateSnapshot: {
        ...session.templateSnapshot,
        exercises: nextExercises
      }
    });

    await targetDb.exerciseSets
      .where('[workoutSessionId+sessionExerciseId]')
      .equals([params.sessionId, params.sessionExerciseId])
      .delete();

    const newSets = createPreFilledSetsForExercise(
      params.sessionId,
      updatedEx,
      updatedEx.targetSets,
      prevSets
    ).map((s) =>
      prevSets.length === 0 &&
      params.suggestedWeight !== undefined &&
      params.suggestedWeight > 0 &&
      s.setType === 'working'
        ? { ...s, weight: params.suggestedWeight }
        : s
    );
    await targetDb.exerciseSets.bulkAdd(newSets);
  });
}

export async function updateSessionLegPressOrVariantSetup(
  params: {
    sessionId: string;
    sessionExerciseId: string;
    weightMode: Exercise['weightMode'];
    equipmentBaseWeight: number;
    equipmentVariantId: string;
    equipmentVariantName: string;
    legPressMeta?: LegPressSetupMeta;
  },
  targetDb: GymTrackDatabase = db
): Promise<void> {
  await targetDb.transaction('rw', targetDb.workoutSessions, targetDb.exerciseSets, async () => {
    const session = await targetDb.workoutSessions.get(params.sessionId);
    if (!session) return;
    const nextExercises = session.templateSnapshot.exercises.map((ex) =>
      ex.id === params.sessionExerciseId
        ? {
            ...ex,
            weightMode: params.weightMode,
            equipmentBaseWeight: params.equipmentBaseWeight,
            equipmentVariantId: params.equipmentVariantId,
            equipmentVariantName: params.equipmentVariantName,
            legPressMeta: params.legPressMeta
          }
        : ex
    );
    await targetDb.workoutSessions.update(params.sessionId, {
      templateSnapshot: {
        ...session.templateSnapshot,
        exercises: nextExercises
      }
    });
    await targetDb.exerciseSets
      .where('[workoutSessionId+sessionExerciseId]')
      .equals([params.sessionId, params.sessionExerciseId])
      .modify({
        weightMode: params.weightMode,
        equipmentBaseWeight: params.equipmentBaseWeight,
        equipmentVariantId: params.equipmentVariantId
      });
  });
}

export async function completeWorkoutSession(
  sessionId: string,
  options: {
    notes: string;
    subjectiveRating: number | null;
    discardIncompleteSets: boolean;
    durationSeconds?: number;
  },
  targetDb: GymTrackDatabase = db
): Promise<WorkoutSession> {
  return targetDb.transaction(
    'rw',
    targetDb.workoutSessions,
    targetDb.exerciseSets,
    targetDb.workoutTemplates,
    targetDb.settings,
    async () => {
      const session = await targetDb.workoutSessions.get(sessionId);
      if (!session) {
        throw new Error('Тренировка не найдена');
      }

      if (options.discardIncompleteSets) {
        const sets = await targetDb.exerciseSets
          .where('workoutSessionId')
          .equals(sessionId)
          .toArray();
        const incompleteIds = sets.filter((s) => !s.completed).map((s) => s.id);
        if (incompleteIds.length > 0) {
          await targetDb.exerciseSets.bulkDelete(incompleteIds);
        }
      }

      const completedAt = new Date().toISOString();
      const computedDuration =
        options.durationSeconds ??
        Math.max(
          60,
          Math.round((Date.parse(completedAt) - Date.parse(session.startedAt)) / 1000)
        );

      const updatedSession: WorkoutSession = {
        ...session,
        status: 'completed',
        completedAt,
        durationSeconds: computedDuration,
        notes: options.notes,
        subjectiveRating: options.subjectiveRating,
        activeTimer: null
      };

      await targetDb.workoutSessions.put(updatedSession);

      // Advance template cycle reliably without resetting on skipped calendar days
      const templates = await getAllTemplates(targetDb);
      const settings = await targetDb.settings.get('app-settings');
      if (session.templateId && settings && templates.length > 0) {
        const idx = templates.findIndex((t) => t.id === session.templateId);
        const nextTemplate =
          idx >= 0 ? templates[(idx + 1) % templates.length]! : templates[0]!;
        await targetDb.settings.update('app-settings', {
          currentTemplateId: nextTemplate.id
        });
      }

      return updatedSession;
    }
  );
}

export async function cancelWorkoutSession(
  sessionId: string,
  targetDb: GymTrackDatabase = db
): Promise<void> {
  await targetDb.transaction('rw', targetDb.workoutSessions, targetDb.exerciseSets, async () => {
    await targetDb.exerciseSets.where('workoutSessionId').equals(sessionId).delete();
    await targetDb.workoutSessions.delete(sessionId);
  });
}

export async function deleteWorkoutSession(
  sessionId: string,
  targetDb: GymTrackDatabase = db
): Promise<void> {
  await targetDb.transaction('rw', targetDb.workoutSessions, targetDb.exerciseSets, async () => {
    await targetDb.exerciseSets.where('workoutSessionId').equals(sessionId).delete();
    await targetDb.workoutSessions.delete(sessionId);
  });
}

export async function saveEditedSessionAndSets(
  session: WorkoutSession,
  sets: ExerciseSet[],
  targetDb: GymTrackDatabase = db
): Promise<void> {
  await targetDb.transaction('rw', targetDb.workoutSessions, targetDb.exerciseSets, async () => {
    await targetDb.workoutSessions.put(session);
    await targetDb.exerciseSets.where('workoutSessionId').equals(session.id).delete();
    if (sets.length > 0) {
      await targetDb.exerciseSets.bulkAdd(sets);
    }
  });
}

export async function createRetroactiveWorkoutSession(
  params: {
    templateId: string;
    localDateStr: string; // YYYY-MM-DD
    durationMinutes: number;
    notes: string;
    subjectiveRating: number | null;
    setsByExercise: Array<{
      exercise: Exercise;
      sets: Array<{
        weight: number;
        reps: number;
        rir: number | null;
        setType: SetType;
        side: SetSide;
      }>;
    }>;
  },
  targetDb: GymTrackDatabase = db
): Promise<WorkoutSession> {
  const template = await targetDb.workoutTemplates.get(params.templateId);
  const settings = await getSettings(targetDb);
  const sessionId = createId();

  const localStart = startOfDay(parseISO(params.localDateStr));
  localStart.setHours(18, 0, 0, 0);
  const startedAt = localStart.toISOString();
  const durationSeconds = Math.max(60, Math.round(params.durationMinutes * 60));
  const completedAt = new Date(localStart.getTime() + durationSeconds * 1000).toISOString();

  const snapshots: SessionExerciseSnapshot[] = [];
  const setsToInsert: ExerciseSet[] = [];

  params.setsByExercise.forEach((entry, idx) => {
    const variant = getDefaultVariantForExercise(entry.exercise, settings);
    const sessionExId = createId();
    snapshots.push({
      id: sessionExId,
      exerciseId: entry.exercise.id,
      exerciseName: entry.exercise.name,
      primaryMuscles: [...entry.exercise.primaryMuscles],
      secondaryMuscles: [...entry.exercise.secondaryMuscles],
      equipment: entry.exercise.equipment,
      movementType: entry.exercise.movementType,
      unilateral: entry.exercise.unilateral,
      weightMode: variant.defaultWeightMode,
      equipmentBaseWeight: variant.baseWeight,
      weightIncrement: variant.weightIncrement || entry.exercise.weightIncrement,
      order: idx,
      targetSets: Math.max(1, entry.sets.length),
      minReps: entry.exercise.recommendedRepRange.min,
      maxReps: entry.exercise.recommendedRepRange.max,
      restSeconds: entry.exercise.defaultRestSeconds,
      targetRir: 2,
      equipmentVariantId: variant.id,
      equipmentVariantName: variant.name,
      legPressMeta: variant.legPressMeta ? { ...variant.legPressMeta } : undefined,
      skipped: false,
      notes: ''
    });

    entry.sets.forEach((s, setIdx) => {
      setsToInsert.push({
        id: createId(),
        workoutSessionId: sessionId,
        sessionExerciseId: sessionExId,
        exerciseId: entry.exercise.id,
        setNumber: setIdx + 1,
        setType: s.setType,
        weight: s.weight,
        weightMode: variant.defaultWeightMode,
        equipmentBaseWeight: variant.baseWeight,
        equipmentVariantId: variant.id,
        reps: s.reps,
        rir: s.rir,
        side: s.side,
        techniqueRating: 'good',
        painReported: false,
        completed: true,
        completedAt,
        notes: ''
      });
    });
  });

  const session: WorkoutSession = {
    id: sessionId,
    templateId: template?.id ?? null,
    templateSnapshot: {
      name: template?.name ?? 'Пользовательская тренировка',
      description: template?.description ?? 'Добавлена задним числом',
      cycleOrder: template?.cycleOrder ?? 0,
      exercises: snapshots
    },
    startedAt,
    completedAt,
    status: 'completed',
    durationSeconds,
    notes: params.notes,
    subjectiveRating: params.subjectiveRating,
    activeTimer: null
  };

  await targetDb.transaction('rw', targetDb.workoutSessions, targetDb.exerciseSets, async () => {
    await targetDb.workoutSessions.add(session);
    if (setsToInsert.length > 0) {
      await targetDb.exerciseSets.bulkAdd(setsToInsert);
    }
  });

  return session;
}

export async function saveBodyMeasurement(
  input: Omit<BodyMeasurement, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  targetDb: GymTrackDatabase = db
): Promise<BodyMeasurement> {
  const nowIso = new Date().toISOString();
  const record: BodyMeasurement = {
    id: input.id ?? createId(),
    date: input.date,
    bodyWeight: input.bodyWeight,
    sleepHours: input.sleepHours,
    wellbeing: input.wellbeing,
    fatigue: input.fatigue,
    notes: input.notes,
    createdAt: nowIso,
    updatedAt: nowIso
  };

  await targetDb.transaction('rw', targetDb.bodyMeasurements, targetDb.settings, async () => {
    await targetDb.bodyMeasurements.put(record);
    if (record.bodyWeight !== null) {
      const settings = await targetDb.settings.get('app-settings');
      if (settings) {
        const all = await targetDb.bodyMeasurements.toArray();
        const latestWeightEntry = all
          .filter((m) => m.bodyWeight !== null)
          .toSorted((a, b) => b.date.localeCompare(a.date))[0];
        if (latestWeightEntry && latestWeightEntry.bodyWeight !== null) {
          await targetDb.settings.update('app-settings', {
            userProfile: {
              ...settings.userProfile,
              weightKg: latestWeightEntry.bodyWeight
            }
          });
        }
      }
    }
  });

  return record;
}

export async function deleteBodyMeasurement(
  id: string,
  targetDb: GymTrackDatabase = db
): Promise<void> {
  await targetDb.bodyMeasurements.delete(id);
}

export async function exportBackupPayload(
  targetDb: GymTrackDatabase = db
): Promise<BackupPayload> {
  await ensureDatabaseSeeded(targetDb);
  const [settings, exercises, workoutTemplates, workoutSessions, exerciseSets, bodyMeasurements] =
    await Promise.all([
      getSettings(targetDb),
      targetDb.exercises.toArray(),
      targetDb.workoutTemplates.toArray(),
      targetDb.workoutSessions.toArray(),
      targetDb.exerciseSets.toArray(),
      targetDb.bodyMeasurements.toArray()
    ]);

  const exportedAt = new Date().toISOString();
  await targetDb.settings.update('app-settings', { lastBackupAt: exportedAt });

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt,
    profile: settings.userProfile,
    settings: { ...settings, lastBackupAt: exportedAt },
    exercises,
    workoutTemplates,
    workoutSessions,
    exerciseSets,
    bodyMeasurements
  };
}

export function validateBackupJson(rawText: string): {
  ok: boolean;
  payload?: BackupPayload;
  error?: string;
} {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Файл не является корректным JSON.' };
  }

  const result = backupPayloadSchema.safeParse(parsedJson);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    return {
      ok: false,
      error: `Некорректная структура резервной копии: ${firstIssue?.path.join('.') || 'корень'} — ${firstIssue?.message ?? 'ошибка валидации'}`
    };
  }

  if (result.data.schemaVersion > CURRENT_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Версия схемы файла (${result.data.schemaVersion}) новее текущей версии приложения (${CURRENT_SCHEMA_VERSION}). Обновите приложение.`
    };
  }

  return { ok: true, payload: result.data };
}

export async function importBackupPayload(
  payload: BackupPayload,
  mode: 'merge' | 'replace',
  targetDb: GymTrackDatabase = db
): Promise<{ importedSessions: number; importedSets: number; importedExercises: number }> {
  return targetDb.transaction(
    'rw',
    [
      targetDb.exercises,
      targetDb.workoutTemplates,
      targetDb.workoutSessions,
      targetDb.exerciseSets,
      targetDb.bodyMeasurements,
      targetDb.settings
    ],
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          targetDb.exercises.clear(),
          targetDb.workoutTemplates.clear(),
          targetDb.workoutSessions.clear(),
          targetDb.exerciseSets.clear(),
          targetDb.bodyMeasurements.clear(),
          targetDb.settings.clear()
        ]);

        if (payload.exercises.length > 0) await targetDb.exercises.bulkAdd(payload.exercises);
        if (payload.workoutTemplates.length > 0) {
          await targetDb.workoutTemplates.bulkAdd(payload.workoutTemplates);
        }
        if (payload.workoutSessions.length > 0) {
          await targetDb.workoutSessions.bulkAdd(payload.workoutSessions);
        }
        if (payload.exerciseSets.length > 0) {
          await targetDb.exerciseSets.bulkAdd(payload.exerciseSets);
        }
        if (payload.bodyMeasurements.length > 0) {
          await targetDb.bodyMeasurements.bulkAdd(payload.bodyMeasurements);
        }
        await targetDb.settings.put({
          ...payload.settings,
          id: 'app-settings',
          userProfile: payload.profile ?? payload.settings.userProfile
        });

        return {
          importedSessions: payload.workoutSessions.length,
          importedSets: payload.exerciseSets.length,
          importedExercises: payload.exercises.length
        };
      }

      // Merge mode: prevent duplicates by id (and seedKey for exercises)
      const [existingEx, existingTpl, existingSes, existingSets, existingMeas] = await Promise.all([
        targetDb.exercises.toArray(),
        targetDb.workoutTemplates.toArray(),
        targetDb.workoutSessions.toArray(),
        targetDb.exerciseSets.toArray(),
        targetDb.bodyMeasurements.toArray()
      ]);

      const exIds = new Set(existingEx.map((e) => e.id));
      const exSeedKeys = new Set(existingEx.map((e) => e.seedKey).filter(Boolean));
      const newExercises = payload.exercises.filter(
        (e) => !exIds.has(e.id) && (!e.seedKey || !exSeedKeys.has(e.seedKey))
      );

      const tplIds = new Set(existingTpl.map((t) => t.id));
      const newTemplates = payload.workoutTemplates.filter((t) => !tplIds.has(t.id));

      const sesIds = new Set(existingSes.map((s) => s.id));
      const newSessions = payload.workoutSessions.filter((s) => !sesIds.has(s.id));

      const setIds = new Set(existingSets.map((s) => s.id));
      const newSets = payload.exerciseSets.filter((s) => !setIds.has(s.id));

      const measIds = new Set(existingMeas.map((m) => m.id));
      const newMeas = payload.bodyMeasurements.filter((m) => !measIds.has(m.id));

      if (newExercises.length > 0) await targetDb.exercises.bulkAdd(newExercises);
      if (newTemplates.length > 0) await targetDb.workoutTemplates.bulkAdd(newTemplates);
      if (newSessions.length > 0) await targetDb.workoutSessions.bulkAdd(newSessions);
      if (newSets.length > 0) await targetDb.exerciseSets.bulkAdd(newSets);
      if (newMeas.length > 0) await targetDb.bodyMeasurements.bulkAdd(newMeas);

      return {
        importedSessions: newSessions.length,
        importedSets: newSets.length,
        importedExercises: newExercises.length
      };
    }
  );
}

export function buildHistoryCsv(
  sessions: WorkoutSession[],
  sets: ExerciseSet[]
): string {
  const escapeCell = (val: string | number | boolean | null | undefined) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r;]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = [
    'Дата',
    'Тренировка',
    'Длительность (мин)',
    'Оценка (1-5)',
    'Упражнение',
    'Вариант тренажёра',
    'Подход №',
    'Тип подхода',
    'Сторона',
    'Способ учёта веса',
    'Вес (кг)',
    'Платформа (кг)',
    'Повторения',
    'RIR',
    'Техника',
    'Боль',
    'Заметка'
  ];

  const rows: string[] = [headers.map(escapeCell).join(',')];
  const setsBySession = Object.groupBy(sets, (s) => s.workoutSessionId);

  for (const session of sessions.toSorted((a, b) =>
    (b.completedAt ?? b.startedAt).localeCompare(a.completedAt ?? a.startedAt)
  )) {
    if (session.status !== 'completed') continue;
    const dateLabel = format(
      new Date(session.completedAt ?? session.startedAt),
      'yyyy-MM-dd HH:mm'
    );
    const durationMin = Math.round(session.durationSeconds / 60);
    const exMap = new Map(
      session.templateSnapshot.exercises.map((e) => [e.id, e])
    );
    const sessionSets = (setsBySession[session.id] ?? [])
      .filter((s) => s.completed)
      .toSorted((a, b) => a.setNumber - b.setNumber);

    for (const s of sessionSets) {
      const snap = exMap.get(s.sessionExerciseId);
      rows.push(
        [
          dateLabel,
          session.templateSnapshot.name,
          durationMin,
          session.subjectiveRating ?? '',
          snap?.exerciseName ?? s.exerciseId,
          snap?.equipmentVariantName ?? s.equipmentVariantId,
          s.setNumber,
          s.setType,
          s.side,
          s.weightMode,
          s.weight,
          s.equipmentBaseWeight,
          s.reps,
          s.rir ?? '',
          s.techniqueRating,
          s.painReported ? 'Да' : 'Нет',
          s.notes || session.notes
        ]
          .map(escapeCell)
          .join(',')
      );
    }
  }

  return '\uFEFF' + rows.join('\r\n');
}

export async function fullResetDatabase(targetDb: GymTrackDatabase = db): Promise<void> {
  await targetDb.transaction(
    'rw',
    [
      targetDb.exercises,
      targetDb.workoutTemplates,
      targetDb.workoutSessions,
      targetDb.exerciseSets,
      targetDb.bodyMeasurements,
      targetDb.settings
    ],
    async () => {
      await Promise.all([
        targetDb.exercises.clear(),
        targetDb.workoutTemplates.clear(),
        targetDb.workoutSessions.clear(),
        targetDb.exerciseSets.clear(),
        targetDb.bodyMeasurements.clear(),
        targetDb.settings.clear()
      ]);
    }
  );
  await ensureDatabaseSeeded(targetDb);
}

export function filterSessionsByDateRange(
  sessions: WorkoutSession[],
  daysBack: number | null,
  referenceDate = new Date()
): WorkoutSession[] {
  if (daysBack === null) return sessions;
  const cutoff = startOfDay(addDays(referenceDate, -daysBack));
  const end = endOfDay(referenceDate);
  return sessions.filter((s) => {
    const dt = new Date(s.completedAt ?? s.startedAt);
    return dt >= cutoff && dt <= end;
  });
}
