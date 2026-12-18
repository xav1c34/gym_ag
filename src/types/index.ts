export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'quads'
  | 'hamstrings'
  | 'side_delts'
  | 'rear_delts'
  | 'front_delts'
  | 'biceps'
  | 'triceps'
  | 'abs'
  | 'calves'
  | 'glutes';

export type EquipmentType =
  | 'smith'
  | 'leg_press'
  | 'cable'
  | 'machine'
  | 'hammer'
  | 'dumbbell'
  | 'barbell'
  | 'bodyweight'
  | 'other';

export type MovementType = 'compound' | 'isolation';

export type WeightMode =
  | 'standard'
  | 'plates_only'
  | 'total_with_platform'
  | 'bodyweight_plus_added';

export type SetType = 'warmup' | 'working' | 'dropset';

export type SetSide = 'bilateral' | 'left' | 'right';

export type TechniqueRating = 'good' | 'fair' | 'poor';

export type SessionStatus = 'active' | 'completed' | 'cancelled';

export type ThemePreference = 'dark' | 'light' | 'system';

export type MotionPreference = 'system' | 'reduce' | 'no-preference';

export interface RepRange {
  min: number;
  max: number;
}

export interface Exercise {
  id: string;
  seedKey?: string;
  name: string;
  aliases?: string[];
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  equipment: EquipmentType;
  movementType: MovementType;
  unilateral: boolean;
  weightMode: WeightMode;
  equipmentBaseWeight: number;
  weightIncrement: number;
  recommendedRepRange: RepRange;
  instructions: string;
  commonMistakes: string;
  defaultRestSeconds: number;
  alternativeExerciseIds: string[];
  archived: boolean;
  isCustom?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TemplateExerciseItem {
  id: string;
  exerciseId: string;
  order: number;
  targetSets: number;
  minReps: number;
  maxReps: number;
  restSeconds: number;
  targetRir: number | null;
  notes?: string;
}

export interface WorkoutTemplate {
  id: string;
  seedKey?: string;
  name: string;
  description: string;
  cycleOrder: number;
  scheduledDays: number[];
  exercises: TemplateExerciseItem[];
  createdAt: string;
  updatedAt: string;
}

export interface LegPressSetupMeta {
  tiltAngle?: string;
  machineModel?: string;
  backrestPosition?: string;
  footStance?: string;
  romComment?: string;
}

export interface EquipmentVariant {
  id: string;
  exerciseKey: string;
  name: string;
  baseWeight: number;
  defaultWeightMode: WeightMode;
  weightIncrement: number;
  legPressMeta?: LegPressSetupMeta;
  isDefault?: boolean;
}

export interface ExerciseBaseline {
  id: string;
  exerciseId: string;
  equipmentVariantId: string;
  weightMode: WeightMode;
  weight: number;
  baseWeight: number;
  reps: number;
  recordedAt: string;
  note?: string;
  clarifiedWeightMode: boolean;
}

export interface SessionExerciseSnapshot {
  id: string;
  exerciseId: string;
  exerciseName: string;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  equipment: EquipmentType;
  movementType: MovementType;
  unilateral: boolean;
  weightMode: WeightMode;
  equipmentBaseWeight: number;
  weightIncrement: number;
  order: number;
  targetSets: number;
  minReps: number;
  maxReps: number;
  restSeconds: number;
  targetRir: number | null;
  equipmentVariantId: string;
  equipmentVariantName: string;
  variantNames?: Record<string, string>;
  legPressMeta?: LegPressSetupMeta;
  deferred?: boolean;
  remindAtMs?: number;
  skipped: boolean;
  notes: string;
}

export interface WorkoutTemplateSnapshot {
  name: string;
  description: string;
  cycleOrder: number;
  exercises: SessionExerciseSnapshot[];
}

export interface ActiveTimerState {
  sessionExerciseId: string;
  exerciseName: string;
  targetSeconds: number;
  endsAtMs: number | null;
  pausedRemainingMs: number | null;
  startedAtMs: number;
}

export interface WorkoutSession {
  id: string;
  templateId: string | null;
  templateSnapshot: WorkoutTemplateSnapshot;
  startedAt: string;
  completedAt: string | null;
  deletedAt?: string;
  pausedAtMs?: number;
  pausedMs?: number;
  resumeRest?: boolean;
  status: SessionStatus;
  durationSeconds: number;
  notes: string;
  subjectiveRating: number | null;
  activeTimer?: ActiveTimerState | null;
}

export interface ExerciseSet {
  id: string;
  workoutSessionId: string;
  sessionExerciseId: string;
  exerciseId: string;
  setNumber: number;
  setType: SetType;
  weight: number;
  weightMode: WeightMode;
  equipmentBaseWeight: number;
  equipmentVariantId: string;
  reps: number;
  rir: number | null;
  side: SetSide;
  techniqueRating: TechniqueRating;
  painReported: boolean;
  completed: boolean;
  completedAt: string | null;
  notes: string;
}

export interface BodyMeasurement {
  id: string;
  date: string;
  bodyWeight: number | null;
  sleepHours: number | null;
  wellbeing: number | null;
  fatigue: number | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
  experienceMonths: number | null;
  goal: string;
  priorityMuscles: MuscleGroup[];
  anthropometryNotes: string;
  isConfigured: boolean;
}

export interface AppSettings {
  id: string;
  userProfile: UserProfile;
  theme: ThemePreference;
  reducedMotion: MotionPreference;
  preferredWeightUnit: 'kg' | 'lb';
  weeklyWorkoutGoal: number;
  workoutSchedule: number[];
  defaultRestTime: number;
  defaultTargetRir: number | null;
  sideRest?: 'pair' | 'each' | 'short';
  autoStartTimer: boolean;
  soundEnabled: boolean;
  legPressBaseWeight: number;
  defaultWeightIncrements: Record<EquipmentType, number>;
  equipmentVariants: EquipmentVariant[];
  exerciseBaselines: Record<string, ExerciseBaseline>;
  currentTemplateId: string | null;
  lastBackupAt: string | null;
  lastBackupReminderDismissedAt: string | null;
  schemaVersion: number;
}

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  profile: UserProfile;
  settings: AppSettings;
  exercises: Exercise[];
  workoutTemplates: WorkoutTemplate[];
  workoutSessions: WorkoutSession[];
  exerciseSets: ExerciseSet[];
  bodyMeasurements: BodyMeasurement[];
}
