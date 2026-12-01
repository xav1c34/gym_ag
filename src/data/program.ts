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

export interface ProgramPreset {
  id: string;
  name: string;
  badge: string;
  level: string;
  daysPerWeek: number;
  schedule: number[];
  summary: string;
  days: SeedWorkoutTemplateBlueprint[];
}

/**
 * По умолчанию программа не навязывается: пользователь выбирает любой пресет из каталога,
 * создаёт собственные тренировочные дни или запускает свободную тренировку.
 */
export const SEED_WORKOUT_TEMPLATES: SeedWorkoutTemplateBlueprint[] = [];

export const PROGRAM_PRESETS: ProgramPreset[] = [
  {
    id: 'fullbody-abc',
    name: 'Full Body A / B / C',
    badge: '3 дня/нед.',
    level: 'Гипертрофия и сила',
    daysPerWeek: 3,
    schedule: [1, 3, 5],
    summary:
      'Чередующийся 3-дневный цикл A → B → C (Пн / Ср / Пт) с акцентом на грудные, ноги и сбалансированный объём на все группы мышц.',
    days: [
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
    ]
  },
  {
    id: 'upper-lower-4',
    name: 'Верх / Низ (Upper / Lower)',
    badge: '4 дня/нед.',
    level: 'Универсальный',
    daysPerWeek: 4,
    schedule: [1, 2, 4, 5],
    summary:
      'Классический 4-дневный сплит с высокой частотой (2× в неделю на каждую группу): базовый верх, квадрицепс-низ, объёмный верх и задняя цепь.',
    days: [
      {
        seedKey: 'ul-upper-a',
        name: 'Верх A (База)',
        description: 'Грудь, спина, плечи и руки',
        cycleOrder: 0,
        scheduledDays: [1],
        exercises: [
          { exerciseSeedKey: 'barbell-bench-press', targetSets: 3, minReps: 6, maxReps: 8, restSeconds: 180, targetRir: 2 },
          { exerciseSeedKey: 'chest-supported-tbar-row', targetSets: 3, minReps: 8, maxReps: 10, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'incline-dumbbell-press-30', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'lat-pulldown', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'machine-lateral-raise', targetSets: 3, minReps: 12, maxReps: 15, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'ez-bar-curl', targetSets: 2, minReps: 8, maxReps: 12, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'cable-triceps-pushdown-rope', targetSets: 2, minReps: 10, maxReps: 15, restSeconds: 90, targetRir: 2 }
        ]
      },
      {
        seedKey: 'ul-lower-a',
        name: 'Низ A (Квадрицепс)',
        description: 'Гакк, румынская тяга и икры',
        cycleOrder: 1,
        scheduledDays: [2],
        exercises: [
          { exerciseSeedKey: 'hack-squat', targetSets: 3, minReps: 8, maxReps: 10, restSeconds: 180, targetRir: 2 },
          { exerciseSeedKey: 'barbell-romanian-deadlift', targetSets: 3, minReps: 8, maxReps: 10, restSeconds: 180, targetRir: 2 },
          { exerciseSeedKey: 'leg-extension-machine', targetSets: 3, minReps: 12, maxReps: 15, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'seated-leg-curl-machine', targetSets: 2, minReps: 12, maxReps: 15, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'standing-calf-raise', targetSets: 3, minReps: 12, maxReps: 18, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'hanging-leg-raise', targetSets: 3, minReps: 10, maxReps: 15, restSeconds: 90, targetRir: 2 }
        ]
      },
      {
        seedKey: 'ul-upper-b',
        name: 'Верх B (Гипертрофия)',
        description: 'Верх груди, дельты и широчайшие',
        cycleOrder: 2,
        scheduledDays: [4],
        exercises: [
          { exerciseSeedKey: 'incline-hammer-chest-press', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'neutral-grip-lat-pulldown', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'seated-dumbbell-shoulder-press', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'hammer-iso-lateral-row', targetSets: 3, minReps: 10, maxReps: 12, restSeconds: 120, targetRir: 2 },
          { exerciseSeedKey: 'pec-deck-fly', targetSets: 2, minReps: 12, maxReps: 15, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'reverse-pec-deck', targetSets: 3, minReps: 12, maxReps: 20, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'incline-dumbbell-biceps-curl', targetSets: 2, minReps: 10, maxReps: 12, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'cable-overhead-triceps-extension', targetSets: 2, minReps: 10, maxReps: 15, restSeconds: 90, targetRir: 2 }
        ]
      },
      {
        seedKey: 'ul-lower-b',
        name: 'Низ B (Бицепс бедра)',
        description: 'Задняя поверхность, ягодицы и кор',
        cycleOrder: 3,
        scheduledDays: [5],
        exercises: [
          { exerciseSeedKey: 'smith-romanian-deadlift', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 180, targetRir: 2 },
          { exerciseSeedKey: 'leg-press', targetSets: 3, minReps: 10, maxReps: 12, restSeconds: 180, targetRir: 2 },
          { exerciseSeedKey: 'hip-thrust-machine-or-barbell', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'leg-curl-machine', targetSets: 3, minReps: 10, maxReps: 15, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'seated-calf-raise', targetSets: 3, minReps: 12, maxReps: 20, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'cable-kneeling-crunch', targetSets: 3, minReps: 12, maxReps: 15, restSeconds: 90, targetRir: 2 }
        ]
      }
    ]
  },
  {
    id: 'ppl-3',
    name: 'Тяни / Толкай / Ноги (PPL)',
    badge: '3–6 дней/нед.',
    level: 'Продвинутый / Средний',
    daysPerWeek: 3,
    schedule: [1, 3, 5],
    summary:
      'Популярное разделение по двигательным паттернам: жимовые (грудь/дельты/трицепс), тяговые (спина/задняя дельта/бицепс) и день ног.',
    days: [
      {
        seedKey: 'ppl-push',
        name: 'Толкай (Push)',
        description: 'Грудь, передняя/средняя дельта, трицепс',
        cycleOrder: 0,
        scheduledDays: [1],
        exercises: [
          { exerciseSeedKey: 'incline-barbell-press', targetSets: 3, minReps: 6, maxReps: 10, restSeconds: 180, targetRir: 2 },
          { exerciseSeedKey: 'machine-chest-press', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'pec-deck-fly', targetSets: 2, minReps: 12, maxReps: 15, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'machine-shoulder-press', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'lean-away-cable-lateral-raise', targetSets: 3, minReps: 12, maxReps: 20, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'cable-triceps-pushdown-rope', targetSets: 3, minReps: 10, maxReps: 15, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'cable-overhead-triceps-extension', targetSets: 2, minReps: 12, maxReps: 15, restSeconds: 90, targetRir: 2 }
        ]
      },
      {
        seedKey: 'ppl-pull',
        name: 'Тяни (Pull)',
        description: 'Широчайшие, трапеция, задняя дельта и бицепс',
        cycleOrder: 1,
        scheduledDays: [3],
        exercises: [
          { exerciseSeedKey: 'pull-ups', targetSets: 3, minReps: 6, maxReps: 10, restSeconds: 180, targetRir: 2 },
          { exerciseSeedKey: 'hammer-iso-lateral-row', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'close-grip-lat-pulldown', targetSets: 3, minReps: 10, maxReps: 12, restSeconds: 120, targetRir: 2 },
          { exerciseSeedKey: 'cable-face-pull', targetSets: 3, minReps: 12, maxReps: 20, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'dumbbell-shrugs', targetSets: 2, minReps: 12, maxReps: 15, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'ez-bar-preacher-curl', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'dumbbell-hammer-curl', targetSets: 2, minReps: 10, maxReps: 12, restSeconds: 90, targetRir: 2 }
        ]
      },
      {
        seedKey: 'ppl-legs',
        name: 'Ноги (Legs)',
        description: 'Квадрицепс, бицепс бедра, икры и пресс',
        cycleOrder: 2,
        scheduledDays: [5],
        exercises: [
          { exerciseSeedKey: 'barbell-back-squat', targetSets: 3, minReps: 6, maxReps: 10, restSeconds: 180, targetRir: 2 },
          { exerciseSeedKey: 'leg-press', targetSets: 3, minReps: 10, maxReps: 12, restSeconds: 180, targetRir: 2 },
          { exerciseSeedKey: 'seated-leg-curl-machine', targetSets: 3, minReps: 10, maxReps: 15, restSeconds: 120, targetRir: 2 },
          { exerciseSeedKey: 'leg-extension-machine', targetSets: 2, minReps: 12, maxReps: 15, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'standing-calf-raise', targetSets: 3, minReps: 12, maxReps: 20, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'ab-wheel-rollout', targetSets: 3, minReps: 10, maxReps: 15, restSeconds: 90, targetRir: 2 }
        ]
      }
    ]
  },
  {
    id: 'fullbody-ab-minimal',
    name: 'Full Body A / B (Базовый)',
    badge: '2–3 дня/нед.',
    level: 'Для начинающих и занятых',
    daysPerWeek: 2,
    schedule: [1, 4],
    summary:
      'Компактная 2-дневная схема на всё тело (~45 минут): минимум лишнего, максимум базовых движений с гантелями, штангой и блоками.',
    days: [
      {
        seedKey: 'fb-min-a',
        name: 'База A',
        description: 'Грудь, вертикальная тяга и присед',
        cycleOrder: 0,
        scheduledDays: [1],
        exercises: [
          { exerciseSeedKey: 'flat-dumbbell-press', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'lat-pulldown', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'goblet-squat', targetSets: 3, minReps: 10, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'dumbbell-romanian-deadlift', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'lateral-raise', targetSets: 2, minReps: 12, maxReps: 20, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'machine-crunch', targetSets: 2, minReps: 12, maxReps: 15, restSeconds: 90, targetRir: 2 }
        ]
      },
      {
        seedKey: 'fb-min-b',
        name: 'База B',
        description: 'Плечи, тяга в поясе, ноги и руки',
        cycleOrder: 1,
        scheduledDays: [4],
        exercises: [
          { exerciseSeedKey: 'barbell-overhead-press', targetSets: 3, minReps: 6, maxReps: 10, restSeconds: 180, targetRir: 2 },
          { exerciseSeedKey: 'seated-cable-row', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'leg-press', targetSets: 3, minReps: 10, maxReps: 12, restSeconds: 180, targetRir: 2 },
          { exerciseSeedKey: 'leg-curl-machine', targetSets: 3, minReps: 10, maxReps: 15, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'dumbbell-biceps-curl', targetSets: 2, minReps: 10, maxReps: 12, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'cable-triceps-pushdown-v', targetSets: 2, minReps: 10, maxReps: 15, restSeconds: 90, targetRir: 2 }
        ]
      }
    ]
  },
  {
    id: 'torso-limbs-4',
    name: 'Торс / Ноги и руки (Torso / Limbs)',
    badge: '4 дня/нед.',
    level: 'Акцент на руки и плечи',
    daysPerWeek: 4,
    schedule: [1, 2, 4, 5],
    summary:
      'Современный 4-дневный сплит: в дни торса работают грудь, спина и дельты, а руки тренируются свежими вместе с ногами.',
    days: [
      {
        seedKey: 'tl-torso-a',
        name: 'Торс A',
        description: 'Наклонные жимы, тяги и дельты',
        cycleOrder: 0,
        scheduledDays: [1],
        exercises: [
          { exerciseSeedKey: 'incline-dumbbell-press-30', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'chest-supported-dumbbell-row', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'cable-crossover-low-to-high', targetSets: 2, minReps: 12, maxReps: 15, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'neutral-grip-lat-pulldown', targetSets: 3, minReps: 10, maxReps: 12, restSeconds: 120, targetRir: 2 },
          { exerciseSeedKey: 'arnold-press', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 120, targetRir: 2 },
          { exerciseSeedKey: 'reverse-pec-deck', targetSets: 3, minReps: 12, maxReps: 20, restSeconds: 90, targetRir: 2 }
        ]
      },
      {
        seedKey: 'tl-limbs-a',
        name: 'Ноги и руки A',
        description: 'Квадрицепс, сгибания, руки и пресс',
        cycleOrder: 1,
        scheduledDays: [2],
        exercises: [
          { exerciseSeedKey: 'hack-squat', targetSets: 3, minReps: 8, maxReps: 10, restSeconds: 180, targetRir: 2 },
          { exerciseSeedKey: 'seated-leg-curl-machine', targetSets: 3, minReps: 10, maxReps: 15, restSeconds: 120, targetRir: 2 },
          { exerciseSeedKey: 'leg-press-calf-raise', targetSets: 3, minReps: 12, maxReps: 20, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'bayesian-cable-curl', targetSets: 3, minReps: 10, maxReps: 15, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'french-press', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'declined-weighted-crunch', targetSets: 2, minReps: 12, maxReps: 15, restSeconds: 90, targetRir: 2 }
        ]
      },
      {
        seedKey: 'tl-torso-b',
        name: 'Торс B',
        description: 'Хаммеры, широкие тяги и средняя дельта',
        cycleOrder: 2,
        scheduledDays: [4],
        exercises: [
          { exerciseSeedKey: 'hammer-chest-press', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'wide-grip-seated-cable-row', targetSets: 3, minReps: 10, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'dips', targetSets: 2, minReps: 8, maxReps: 12, restSeconds: 120, targetRir: 2 },
          { exerciseSeedKey: 'single-arm-cable-pulldown', targetSets: 2, minReps: 10, maxReps: 12, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'machine-lateral-raise', targetSets: 3, minReps: 12, maxReps: 20, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'cable-face-pull', targetSets: 2, minReps: 12, maxReps: 20, restSeconds: 90, targetRir: 2 }
        ]
      },
      {
        seedKey: 'tl-limbs-b',
        name: 'Ноги и руки B',
        description: 'Задняя поверхность, выпады, Скотт и икры',
        cycleOrder: 3,
        scheduledDays: [5],
        exercises: [
          { exerciseSeedKey: 'smith-romanian-deadlift', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 180, targetRir: 2 },
          { exerciseSeedKey: 'walking-lunges-dumbbell', targetSets: 2, minReps: 10, maxReps: 12, restSeconds: 120, targetRir: 2 },
          { exerciseSeedKey: 'leg-extension-machine', targetSets: 3, minReps: 12, maxReps: 15, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'machine-preacher-curl', targetSets: 3, minReps: 10, maxReps: 12, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'single-arm-cable-pushdown', targetSets: 3, minReps: 10, maxReps: 15, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'standing-calf-raise', targetSets: 3, minReps: 12, maxReps: 20, restSeconds: 90, targetRir: 2 }
        ]
      }
    ]
  },
  {
    id: 'lower-glutes-balance-3',
    name: 'Нижняя часть + Верх + Всё тело',
    badge: '3 дня/нед.',
    level: 'Акцент на ягодицы и спину',
    daysPerWeek: 3,
    schedule: [1, 3, 5],
    summary:
      'Сбалансированный 3-дневный сплит с повышенным вниманием к ягодицам, задней поверхности бедра и красивой осанке верха тела.',
    days: [
      {
        seedKey: 'lgb-day1',
        name: 'Ягодицы и бицепс бедра',
        description: 'Тазово-доминантный день',
        cycleOrder: 0,
        scheduledDays: [1],
        exercises: [
          { exerciseSeedKey: 'hip-thrust-machine-or-barbell', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'barbell-romanian-deadlift', targetSets: 3, minReps: 8, maxReps: 10, restSeconds: 180, targetRir: 2 },
          { exerciseSeedKey: 'bulgarian-split-squat', targetSets: 3, minReps: 10, maxReps: 12, restSeconds: 120, targetRir: 2 },
          { exerciseSeedKey: 'hip-abduction-machine', targetSets: 3, minReps: 12, maxReps: 20, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'cable-glute-kickback', targetSets: 2, minReps: 12, maxReps: 15, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'cable-kneeling-crunch', targetSets: 2, minReps: 12, maxReps: 15, restSeconds: 90, targetRir: 2 }
        ]
      },
      {
        seedKey: 'lgb-day2',
        name: 'Спина, грудь и плечи',
        description: 'Верх тела',
        cycleOrder: 1,
        scheduledDays: [3],
        exercises: [
          { exerciseSeedKey: 'lat-pulldown', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'incline-dumbbell-press-30', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'seated-cable-row', targetSets: 3, minReps: 10, maxReps: 12, restSeconds: 120, targetRir: 2 },
          { exerciseSeedKey: 'machine-shoulder-press', targetSets: 3, minReps: 8, maxReps: 12, restSeconds: 120, targetRir: 2 },
          { exerciseSeedKey: 'lean-away-cable-lateral-raise', targetSets: 3, minReps: 12, maxReps: 20, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'cable-face-pull', targetSets: 2, minReps: 12, maxReps: 20, restSeconds: 90, targetRir: 2 }
        ]
      },
      {
        seedKey: 'lgb-day3',
        name: 'Всё тело и тонус',
        description: 'Квадрицепс, верх и руки',
        cycleOrder: 2,
        scheduledDays: [5],
        exercises: [
          { exerciseSeedKey: 'leg-press', targetSets: 3, minReps: 10, maxReps: 12, restSeconds: 150, targetRir: 2 },
          { exerciseSeedKey: 'single-leg-rdl-dumbbell', targetSets: 2, minReps: 10, maxReps: 12, restSeconds: 120, targetRir: 2 },
          { exerciseSeedKey: 'pec-deck-fly', targetSets: 2, minReps: 12, maxReps: 15, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'single-arm-hammer-row', targetSets: 3, minReps: 10, maxReps: 12, restSeconds: 120, targetRir: 2 },
          { exerciseSeedKey: 'concentration-curl', targetSets: 2, minReps: 10, maxReps: 12, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'cable-triceps-pushdown-rope', targetSets: 2, minReps: 10, maxReps: 15, restSeconds: 90, targetRir: 2 },
          { exerciseSeedKey: 'standing-calf-raise', targetSets: 2, minReps: 12, maxReps: 20, restSeconds: 90, targetRir: 2 }
        ]
      }
    ]
  }
];
