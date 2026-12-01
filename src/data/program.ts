export interface SeedTemplateExerciseBlueprint {
  exerciseSeedKey: string;
  targetSets: number;
  minReps: number;
  maxReps: number;
  restSeconds: number;
  targetRir: number | null;
}

export interface SeedWorkoutTemplateBlueprint {
  seedKey: string;
  name: string;
  description: string;
  cycleOrder: number;
  scheduledDays: number[];
  exercises: SeedTemplateExerciseBlueprint[];
}

/**
 * По умолчанию программа не навязывается: пользователь создаёт собственные тренировочные дни
 * или запускает свободную тренировку на основе универсальной библиотеки упражнений.
 */
export const SEED_WORKOUT_TEMPLATES: SeedWorkoutTemplateBlueprint[] = [];
