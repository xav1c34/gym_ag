import { SEED_EXERCISES } from '@/data/exercises';
import { DEFAULT_WEIGHT_INCREMENTS } from '@/data/labels';
import type {
  AppSettings,
  EquipmentVariant,
  Exercise,
  UserProfile
} from '@/types';
import { CURRENT_SCHEMA_VERSION, createId, db, type GymTrackDatabase } from './database';

export function createDefaultUserProfile(): UserProfile {
  return {
    age: null,
    heightCm: null,
    weightKg: null,
    experienceMonths: null,
    goal: '',
    priorityMuscles: [],
    anthropometryNotes: '',
    isConfigured: false
  };
}

export function createDefaultEquipmentVariants(legPressBaseWeight = 0): EquipmentVariant[] {
  return [
    {
      id: 'leg-press-standard',
      exerciseKey: 'leg-press',
      name: 'Жим ногами (основной тренажёр)',
      baseWeight: legPressBaseWeight,
      defaultWeightMode: 'plates_only',
      weightIncrement: 5,
      legPressMeta: {
        tiltAngle: '',
        machineModel: '',
        backrestPosition: '',
        footStance: '',
        romComment: ''
      },
      isDefault: true
    }
  ];
}

export function createDefaultSettings(firstTemplateId: string | null): AppSettings {
  return {
    id: 'app-settings',
    userProfile: createDefaultUserProfile(),
    theme: 'dark',
    reducedMotion: 'system',
    preferredWeightUnit: 'kg',
    weeklyWorkoutGoal: 3,
    workoutSchedule: [],
    defaultRestTime: 120,
    defaultTargetRir: 2,
    autoStartTimer: true,
    soundEnabled: true,
    legPressBaseWeight: 0,
    defaultWeightIncrements: { ...DEFAULT_WEIGHT_INCREMENTS },
    equipmentVariants: createDefaultEquipmentVariants(0),
    exerciseBaselines: {},
    currentTemplateId: firstTemplateId,
    lastBackupAt: null,
    lastBackupReminderDismissedAt: null,
    schemaVersion: CURRENT_SCHEMA_VERSION
  };
}

function buildSeedExercisesFromBlueprints(
  blueprints: typeof SEED_EXERCISES,
  seedKeyToId: Map<string, string>,
  nowIso: string
): Exercise[] {
  for (const bp of blueprints) {
    if (!seedKeyToId.has(bp.seedKey)) {
      seedKeyToId.set(bp.seedKey, createId());
    }
  }

  return blueprints.map((bp) => ({
    id: seedKeyToId.get(bp.seedKey)!,
    seedKey: bp.seedKey,
    name: bp.name,
    primaryMuscles: [...bp.primaryMuscles],
    secondaryMuscles: [...bp.secondaryMuscles],
    equipment: bp.equipment,
    movementType: bp.movementType,
    unilateral: bp.unilateral,
    weightMode: bp.weightMode,
    equipmentBaseWeight: bp.equipmentBaseWeight,
    weightIncrement: bp.weightIncrement,
    recommendedRepRange: { ...bp.recommendedRepRange },
    instructions: bp.instructions,
    commonMistakes: bp.commonMistakes,
    defaultRestSeconds: bp.defaultRestSeconds,
    alternativeExerciseIds: bp.alternativeSeedKeys
      .map((key) => seedKeyToId.get(key))
      .filter((id): id is string => Boolean(id)),
    archived: false,
    isCustom: false,
    createdAt: nowIso,
    updatedAt: nowIso
  }));
}

async function ensureSeededExercisesInTx(
  targetDb: GymTrackDatabase,
  nowIso: string,
  unarchiveExisting = false
): Promise<Map<string, string>> {
  const existingExercises = await targetDb.exercises.toArray();
  const seedKeyToId = new Map<string, string>();
  for (const ex of existingExercises) {
    if (ex.seedKey) {
      seedKeyToId.set(ex.seedKey, ex.id);
      if (unarchiveExisting && ex.archived) {
        await targetDb.exercises.update(ex.id, { archived: false, updatedAt: nowIso });
      }
    }
  }

  for (const bp of SEED_EXERCISES) {
    if (!seedKeyToId.has(bp.seedKey)) {
      seedKeyToId.set(bp.seedKey, createId());
    }
  }

  const missingBlueprints = SEED_EXERCISES.filter((bp) =>
    existingExercises.every((ex) => ex.seedKey !== bp.seedKey)
  );
  if (missingBlueprints.length > 0) {
    const toAdd = buildSeedExercisesFromBlueprints(missingBlueprints, seedKeyToId, nowIso);
    await targetDb.exercises.bulkAdd(toAdd);
  }

  // Merge newly added seed alternative links into existing seeded exercises without touching user edits
  const blueprintMap = new Map(SEED_EXERCISES.map((bp) => [bp.seedKey, bp]));
  for (const ex of existingExercises) {
    if (!ex.seedKey) continue;
    const bp = blueprintMap.get(ex.seedKey);
    if (!bp) continue;
    const resolvedAlts = bp.alternativeSeedKeys
      .map((key) => seedKeyToId.get(key))
      .filter((id): id is string => Boolean(id));
    const mergedAlts = Array.from(new Set([...ex.alternativeExerciseIds, ...resolvedAlts]));
    if (mergedAlts.length > ex.alternativeExerciseIds.length) {
      await targetDb.exercises.update(ex.id, { alternativeExerciseIds: mergedAlts });
    }
  }

  return seedKeyToId;
}

let seedPromise: Promise<void> | null = null;

/**
 * Ensures universal exercise library and default settings exist once in IndexedDB without duplicating records.
 */
export async function ensureDatabaseSeeded(targetDb: GymTrackDatabase = db): Promise<void> {
  if (targetDb === db && seedPromise) {
    return seedPromise;
  }

  const run = async () => {
    await targetDb.open();
    await targetDb.transaction(
      'rw',
      targetDb.exercises,
      targetDb.workoutTemplates,
      targetDb.settings,
      async () => {
        const existingSettings = await targetDb.settings.get('app-settings');
        const existingExercises = await targetDb.exercises.toArray();
        const existingTemplates = await targetDb.workoutTemplates.toArray();

        const existingSeedKeys = new Set(
          existingExercises.map((ex) => ex.seedKey).filter((k): k is string => Boolean(k))
        );
        const hasMissingSeedExercises = SEED_EXERCISES.some(
          (bp) => !existingSeedKeys.has(bp.seedKey)
        );

        if (existingSettings && existingExercises.length > 0 && !hasMissingSeedExercises) {
          return;
        }

        const nowIso = new Date().toISOString();
        await ensureSeededExercisesInTx(targetDb, nowIso, false);

        const firstTemplateId: string | null =
          existingTemplates.toSorted((a, b) => a.cycleOrder - b.cycleOrder)[0]?.id ?? null;

        if (!existingSettings) {
          await targetDb.settings.put(createDefaultSettings(firstTemplateId));
        }
      }
    );
  };

  if (targetDb === db) {
    seedPromise = run().finally(() => {
      seedPromise = null;
    });
    return seedPromise;
  }

  return run();
}
