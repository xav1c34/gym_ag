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

export const SEED_WORKOUT_TEMPLATES: SeedWorkoutTemplateBlueprint[] = [
  {
    seedKey: 'fullbody-a',
    name: 'Тренировка A',
    description: 'Грудь и квадрицепс',
    cycleOrder: 0,
    scheduledDays: [1],
    exercises: [
      {
        exerciseSeedKey: 'incline-smith-press-30',
        targetSets: 3,
        minReps: 8,
        maxReps: 10,
        restSeconds: 180,
        targetRir: 2
      },
      {
        exerciseSeedKey: 'leg-press',
        targetSets: 3,
        minReps: 10,
        maxReps: 12,
        restSeconds: 180,
        targetRir: 2
      },
      {
        exerciseSeedKey: 'seated-cable-row',
        targetSets: 3,
        minReps: 8,
        maxReps: 12,
        restSeconds: 150,
        targetRir: 2
      },
      {
        exerciseSeedKey: 'cable-single-leg-curl',
        targetSets: 2,
        minReps: 12,
        maxReps: 15,
        restSeconds: 90,
        targetRir: 2
      },
      {
        exerciseSeedKey: 'lateral-raise',
        targetSets: 2,
        minReps: 12,
        maxReps: 20,
        restSeconds: 90,
        targetRir: 2
      },
      {
        exerciseSeedKey: 'cable-triceps-pushdown-v',
        targetSets: 2,
        minReps: 10,
        maxReps: 15,
        restSeconds: 90,
        targetRir: 2
      },
      {
        exerciseSeedKey: 'machine-crunch',
        targetSets: 2,
        minReps: 12,
        maxReps: 15,
        restSeconds: 90,
        targetRir: 2
      },
      {
        exerciseSeedKey: 'calf-raise',
        targetSets: 2,
        minReps: 12,
        maxReps: 20,
        restSeconds: 90,
        targetRir: 2
      }
    ]
  },
  {
    seedKey: 'fullbody-b',
    name: 'Тренировка B',
    description: 'Спина и задняя поверхность бедра',
    cycleOrder: 1,
    scheduledDays: [3],
    exercises: [
      {
        exerciseSeedKey: 'smith-romanian-deadlift',
        targetSets: 3,
        minReps: 8,
        maxReps: 12,
        restSeconds: 180,
        targetRir: 2
      },
      {
        exerciseSeedKey: 'lat-pulldown',
        targetSets: 3,
        minReps: 8,
        maxReps: 12,
        restSeconds: 150,
        targetRir: 2
      },
      {
        exerciseSeedKey: 'hammer-chest-press',
        targetSets: 3,
        minReps: 10,
        maxReps: 12,
        restSeconds: 180,
        targetRir: 2
      },
      {
        exerciseSeedKey: 'bulgarian-split-squat',
        targetSets: 2,
        minReps: 10,
        maxReps: 12,
        restSeconds: 120,
        targetRir: 2
      },
      {
        exerciseSeedKey: 'reverse-cable-fly',
        targetSets: 2,
        minReps: 12,
        maxReps: 20,
        restSeconds: 90,
        targetRir: 2
      },
      {
        exerciseSeedKey: 'cable-biceps-curl-v',
        targetSets: 2,
        minReps: 10,
        maxReps: 12,
        restSeconds: 90,
        targetRir: 2
      },
      {
        exerciseSeedKey: 'calf-raise',
        targetSets: 2,
        minReps: 12,
        maxReps: 20,
        restSeconds: 90,
        targetRir: 2
      }
    ]
  },
  {
    seedKey: 'fullbody-c',
    name: 'Тренировка C',
    description: 'Грудь и руки',
    cycleOrder: 2,
    scheduledDays: [5],
    exercises: [
      {
        exerciseSeedKey: 'incline-smith-press-30',
        targetSets: 3,
        minReps: 8,
        maxReps: 12,
        restSeconds: 180,
        targetRir: 2
      },
      {
        exerciseSeedKey: 'leg-press',
        targetSets: 3,
        minReps: 10,
        maxReps: 15,
        restSeconds: 180,
        targetRir: 2
      },
      {
        exerciseSeedKey: 'seated-cable-row',
        targetSets: 3,
        minReps: 10,
        maxReps: 12,
        restSeconds: 150,
        targetRir: 2
      },
      {
        exerciseSeedKey: 'cable-single-leg-curl',
        targetSets: 2,
        minReps: 12,
        maxReps: 15,
        restSeconds: 90,
        targetRir: 2
      },
      {
        exerciseSeedKey: 'lateral-raise',
        targetSets: 2,
        minReps: 12,
        maxReps: 20,
        restSeconds: 90,
        targetRir: 2
      },
      {
        exerciseSeedKey: 'cable-biceps-curl-v',
        targetSets: 2,
        minReps: 10,
        maxReps: 12,
        restSeconds: 90,
        targetRir: 2
      },
      {
        exerciseSeedKey: 'cable-triceps-pushdown-v',
        targetSets: 2,
        minReps: 10,
        maxReps: 15,
        restSeconds: 90,
        targetRir: 2
      },
      {
        exerciseSeedKey: 'machine-crunch',
        targetSets: 2,
        minReps: 12,
        maxReps: 15,
        restSeconds: 90,
        targetRir: 2
      }
    ]
  }
];
