import { z } from 'zod';

/**
 * Parses numeric input entered in Russian or English locale (supports comma and dot decimals).
 */
export function parseLocalizedNumber(raw: string | number): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  const normalized = raw.trim().replace(/\s+/g, '').replace(',', '.');
  if (!normalized) return null;
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatNumber(value: number, maxDecimals = 1): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 10 ** maxDecimals) / 10 ** maxDecimals;
  return new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: maxDecimals
  }).format(rounded);
}

export const muscleGroupSchema = z.enum([
  'chest',
  'back',
  'quads',
  'hamstrings',
  'side_delts',
  'rear_delts',
  'front_delts',
  'biceps',
  'triceps',
  'abs',
  'calves',
  'glutes'
]);

export const equipmentTypeSchema = z.enum([
  'smith',
  'leg_press',
  'cable',
  'machine',
  'hammer',
  'dumbbell',
  'barbell',
  'bodyweight',
  'other'
]);

export const weightModeSchema = z.enum([
  'standard',
  'plates_only',
  'total_with_platform',
  'bodyweight_plus_added'
]);

export const setTypeSchema = z.enum(['warmup', 'working', 'dropset']);
export const setSideSchema = z.enum(['bilateral', 'left', 'right']);
export const techniqueRatingSchema = z.enum(['good', 'fair', 'poor']);

export const setInputSchema = z.object({
  weight: z.number().min(0, 'Вес не может быть отрицательным').max(2000, 'Слишком большой вес'),
  reps: z.number().int('Укажите целое число повторений').min(0, 'Повторения не могут быть отрицательными').max(500),
  rir: z.number().int().min(0).max(5).nullable()
});

export const exerciseSchema = z.object({
  id: z.string().min(1),
  seedKey: z.string().optional(),
  name: z.string().trim().min(1, 'Укажите название упражнения').max(140),
  aliases: z.array(z.string()).optional(),
  primaryMuscles: z.array(muscleGroupSchema).min(1),
  secondaryMuscles: z.array(muscleGroupSchema),
  equipment: equipmentTypeSchema,
  movementType: z.enum(['compound', 'isolation']),
  unilateral: z.boolean(),
  weightMode: weightModeSchema,
  equipmentBaseWeight: z.number().min(0).max(500),
  weightIncrement: z.number().min(0.25).max(50),
  recommendedRepRange: z.object({
    min: z.number().int().min(1).max(100),
    max: z.number().int().min(1).max(100)
  }),
  instructions: z.string(),
  commonMistakes: z.string(),
  defaultRestSeconds: z.number().int().min(15).max(600),
  alternativeExerciseIds: z.array(z.string()),
  archived: z.boolean(),
  isCustom: z.boolean().optional(),
  createdAt: z.string(),
  updatedAt: z.string()
});

export const templateExerciseItemSchema = z.object({
  id: z.string().min(1),
  exerciseId: z.string().min(1),
  order: z.number().int().min(0),
  targetSets: z.number().int().min(1).max(20),
  minReps: z.number().int().min(1).max(100),
  maxReps: z.number().int().min(1).max(100),
  restSeconds: z.number().int().min(15).max(600),
  targetRir: z.number().int().min(0).max(5).nullable(),
  notes: z.string().optional()
});

export const workoutTemplateSchema = z.object({
  id: z.string().min(1),
  seedKey: z.string().optional(),
  name: z.string().trim().min(1).max(140),
  description: z.string(),
  cycleOrder: z.number().int().min(0),
  scheduledDays: z.array(z.number().int().min(1).max(7)),
  exercises: z.array(templateExerciseItemSchema),
  createdAt: z.string(),
  updatedAt: z.string()
});

export const legPressSetupMetaSchema = z.object({
  tiltAngle: z.string().optional(),
  machineModel: z.string().optional(),
  backrestPosition: z.string().optional(),
  footStance: z.string().optional(),
  romComment: z.string().optional()
});

export const sessionExerciseSnapshotSchema = z.object({
  id: z.string().min(1),
  exerciseId: z.string().min(1),
  exerciseName: z.string().min(1),
  primaryMuscles: z.array(muscleGroupSchema),
  secondaryMuscles: z.array(muscleGroupSchema),
  equipment: equipmentTypeSchema,
  movementType: z.enum(['compound', 'isolation']),
  unilateral: z.boolean(),
  weightMode: weightModeSchema,
  equipmentBaseWeight: z.number().min(0),
  weightIncrement: z.number().min(0.25),
  order: z.number().int().min(0),
  targetSets: z.number().int().min(1),
  minReps: z.number().int().min(1),
  maxReps: z.number().int().min(1),
  restSeconds: z.number().int().min(15),
  targetRir: z.number().int().min(0).max(5).nullable(),
  equipmentVariantId: z.string().min(1),
  equipmentVariantName: z.string().min(1),
  variantNames: z.record(z.string(), z.string()).optional(),
  legPressMeta: legPressSetupMetaSchema.optional(),
  deferred: z.boolean().optional(),
  remindAtMs: z.number().optional(),
  skipped: z.boolean(),
  notes: z.string()
});

export const workoutSessionSchema = z.object({
  id: z.string().min(1),
  templateId: z.string().nullable(),
  templateSnapshot: z.object({
    name: z.string().min(1),
    description: z.string(),
    cycleOrder: z.number().int().min(0),
    exercises: z.array(sessionExerciseSnapshotSchema)
  }),
  startedAt: z.string(),
  completedAt: z.string().nullable(),
  deletedAt: z.string().optional(),
  pausedAtMs: z.number().optional(),
  pausedMs: z.number().min(0).optional(),
  resumeRest: z.boolean().optional(),
  status: z.enum(['active', 'completed', 'cancelled']),
  durationSeconds: z.number().min(0),
  notes: z.string(),
  subjectiveRating: z.number().int().min(1).max(5).nullable(),
  activeTimer: z
    .object({
      sessionExerciseId: z.string(),
      exerciseName: z.string(),
      targetSeconds: z.number().min(0),
      endsAtMs: z.number().nullable(),
      pausedRemainingMs: z.number().nullable(),
      startedAtMs: z.number()
    })
    .nullable()
    .optional()
});

export const exerciseSetSchema = z.object({
  id: z.string().min(1),
  workoutSessionId: z.string().min(1),
  sessionExerciseId: z.string().min(1),
  exerciseId: z.string().min(1),
  setNumber: z.number().int().min(1),
  setType: setTypeSchema,
  weight: z.number().min(0),
  weightMode: weightModeSchema,
  equipmentBaseWeight: z.number().min(0),
  equipmentVariantId: z.string().min(1),
  reps: z.number().int().min(0),
  rir: z.number().int().min(0).max(5).nullable(),
  side: setSideSchema,
  techniqueRating: techniqueRatingSchema,
  painReported: z.boolean(),
  completed: z.boolean(),
  completedAt: z.string().nullable(),
  notes: z.string()
});

export const bodyMeasurementSchema = z.object({
  id: z.string().min(1),
  date: z.string().min(1),
  bodyWeight: z.number().min(20).max(400).nullable(),
  sleepHours: z.number().min(0).max(24).nullable(),
  wellbeing: z.number().int().min(1).max(5).nullable(),
  fatigue: z.number().int().min(1).max(5).nullable(),
  notes: z.string(),
  createdAt: z.string(),
  updatedAt: z.string()
});

export const userProfileSchema = z.object({
  age: z.number().int().min(10).max(120).nullable(),
  heightCm: z.number().min(100).max(260).nullable(),
  weightKg: z.number().min(20).max(400).nullable(),
  experienceMonths: z.number().min(0).max(600).nullable(),
  goal: z.string(),
  priorityMuscles: z.array(muscleGroupSchema),
  anthropometryNotes: z.string(),
  isConfigured: z.boolean()
});

export const equipmentVariantSchema = z.object({
  id: z.string().min(1),
  exerciseKey: z.string().min(1),
  name: z.string().min(1),
  baseWeight: z.number().min(0),
  defaultWeightMode: weightModeSchema,
  weightIncrement: z.number().min(0.25),
  legPressMeta: legPressSetupMetaSchema.optional(),
  isDefault: z.boolean().optional()
});

export const exerciseBaselineSchema = z.object({
  id: z.string().min(1),
  exerciseId: z.string().min(1),
  equipmentVariantId: z.string().min(1),
  weightMode: weightModeSchema,
  weight: z.number().min(0),
  baseWeight: z.number().min(0),
  reps: z.number().int().min(1),
  recordedAt: z.string(),
  note: z.string().optional(),
  clarifiedWeightMode: z.boolean()
});

export const appSettingsSchema = z.object({
  id: z.string().min(1),
  userProfile: userProfileSchema,
  theme: z.enum(['dark', 'light', 'system']),
  reducedMotion: z.enum(['system', 'reduce', 'no-preference']),
  preferredWeightUnit: z.enum(['kg', 'lb']),
  weeklyWorkoutGoal: z.number().int().min(1).max(14),
  workoutSchedule: z.array(z.number().int().min(1).max(7)),
  defaultRestTime: z.number().int().min(15).max(600),
  defaultTargetRir: z.number().int().min(0).max(5).nullable(),
  sideRest: z.enum(['pair', 'each', 'short']).optional(),
  autoStartTimer: z.boolean(),
  soundEnabled: z.boolean(),
  legPressBaseWeight: z.number().min(0).max(300),
  defaultWeightIncrements: z.record(equipmentTypeSchema, z.number().min(0.25)),
  equipmentVariants: z.array(equipmentVariantSchema),
  exerciseBaselines: z.record(z.string(), exerciseBaselineSchema),
  currentTemplateId: z.string().nullable(),
  lastBackupAt: z.string().nullable(),
  lastBackupReminderDismissedAt: z.string().nullable(),
  schemaVersion: z.number().int().min(1)
});

export const backupPayloadSchema = z.object({
  schemaVersion: z.number().int().min(1).max(10),
  exportedAt: z.string().min(1),
  profile: userProfileSchema,
  settings: appSettingsSchema,
  exercises: z.array(exerciseSchema),
  workoutTemplates: z.array(workoutTemplateSchema),
  workoutSessions: z.array(workoutSessionSchema),
  exerciseSets: z.array(exerciseSetSchema),
  bodyMeasurements: z.array(bodyMeasurementSchema)
});
