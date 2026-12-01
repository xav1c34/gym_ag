import { describe, expect, it } from 'vitest';
import { SEED_EXERCISES } from '@/data/exercises';
import { SEED_WORKOUT_TEMPLATES } from '@/data/program';
import type { Exercise, ExerciseSet, WorkoutSession, WorkoutTemplate } from '@/types';
import { calculateEpley1RM, calculateSetTonnage } from '@/utils/metrics';
import { computeActualMuscleVolume, computePlannedProgramMuscleVolume } from '@/utils/muscleVolume';
import { detectExercisePlateau } from '@/utils/plateau';
import { evaluateDoubleProgression } from '@/utils/progression';
import { computePersonalRecords, detectNewSetPersonalRecords } from '@/utils/records';
import { parseLocalizedNumber } from '@/utils/validation';
import { convertLegPressWeightOnModeSwitch, getLegPressBreakdown } from '@/utils/weight';

function makeSet(overrides: Partial<ExerciseSet>): ExerciseSet {
  return {
    id: overrides.id ?? 's-1',
    workoutSessionId: overrides.workoutSessionId ?? 'ws-1',
    sessionExerciseId: overrides.sessionExerciseId ?? 'se-1',
    exerciseId: overrides.exerciseId ?? 'ex-1',
    setNumber: overrides.setNumber ?? 1,
    setType: overrides.setType ?? 'working',
    weight: overrides.weight ?? 60,
    weightMode: overrides.weightMode ?? 'standard',
    equipmentBaseWeight: overrides.equipmentBaseWeight ?? 0,
    equipmentVariantId: overrides.equipmentVariantId ?? 'default',
    reps: overrides.reps ?? 10,
    rir: overrides.rir === undefined ? 2 : overrides.rir,
    side: overrides.side ?? 'bilateral',
    techniqueRating: overrides.techniqueRating ?? 'good',
    painReported: overrides.painReported ?? false,
    completed: overrides.completed ?? true,
    completedAt: overrides.completedAt ?? '2026-11-01T18:00:00.000Z',
    notes: overrides.notes ?? ''
  };
}

describe('Localized input parsing', () => {
  it('parses decimal numbers with comma or dot', () => {
    expect(parseLocalizedNumber('62,5')).toBe(62.5);
    expect(parseLocalizedNumber('62.5')).toBe(62.5);
    expect(parseLocalizedNumber(' 100 ')).toBe(100);
    expect(parseLocalizedNumber('abc')).toBeNull();
    expect(parseLocalizedNumber('')).toBeNull();
  });
});

describe('Leg press weight formulas', () => {
  it('computes total and plates weights with 46 kg platform', () => {
    expect(getLegPressBreakdown(270, 'plates_only', 46)).toEqual({
      platesKg: 270,
      platformKg: 46,
      totalKg: 316
    });
    expect(getLegPressBreakdown(270, 'total_with_platform', 46)).toEqual({
      platesKg: 224,
      platformKg: 46,
      totalKg: 270
    });
    expect(convertLegPressWeightOnModeSwitch(270, 'plates_only', 'total_with_platform', 46)).toBe(316);
    expect(convertLegPressWeightOnModeSwitch(270, 'total_with_platform', 'plates_only', 46)).toBe(224);
  });
});

describe('Epley e1RM and tonnage', () => {
  it('returns exact weight for 1 rep and Epley estimate for >1 reps', () => {
    expect(calculateEpley1RM(100, 1)).toBe(100);
    expect(calculateEpley1RM(60, 10)).toBeCloseTo(80, 5);
    expect(calculateEpley1RM(0, 10)).toBe(0);
  });

  it('includes platform weight in tonnage for plates_only leg press', () => {
    const s = makeSet({ weight: 270, weightMode: 'plates_only', equipmentBaseWeight: 46, reps: 10 });
    expect(calculateSetTonnage(s)).toBe(3160);
  });
});

describe('Double Progression engine', () => {
  it('recommends +2.5 kg increase when all working sets hit top reps with RIR >= 1 and good technique', () => {
    const rec = evaluateDoubleProgression({
      targetRepRange: { min: 8, max: 12 },
      weightIncrement: 2.5,
      equipment: 'smith',
      weightMode: 'standard',
      lastSessionWorkingSets: [
        makeSet({ id: '1', setNumber: 1, weight: 60, reps: 12, rir: 2 }),
        makeSet({ id: '2', setNumber: 2, weight: 60, reps: 12, rir: 2 }),
        makeSet({ id: '3', setNumber: 3, weight: 60, reps: 12, rir: 1 })
      ]
    });

    expect(rec.status).toBe('increase');
    expect(rec.recommendedWeight).toBe(62.5);
    expect(rec.requiresConfirmation).toBe(true);
  });

  it('does not increase when RIR is missing, technique is poor, or pain was reported', () => {
    const missingRir = evaluateDoubleProgression({
      targetRepRange: { min: 8, max: 12 },
      weightIncrement: 2.5,
      equipment: 'smith',
      weightMode: 'standard',
      lastSessionWorkingSets: [
        makeSet({ id: '1', weight: 60, reps: 12, rir: null })
      ]
    });
    expect(missingRir.status).toBe('hold');
    expect(missingRir.recommendedWeight).toBe(60);

    const poorTech = evaluateDoubleProgression({
      targetRepRange: { min: 8, max: 12 },
      weightIncrement: 2.5,
      equipment: 'smith',
      weightMode: 'standard',
      lastSessionWorkingSets: [
        makeSet({ id: '1', weight: 60, reps: 12, rir: 2, techniqueRating: 'poor' })
      ]
    });
    expect(poorTech.status).toBe('hold');

    const pain = evaluateDoubleProgression({
      targetRepRange: { min: 8, max: 12 },
      weightIncrement: 2.5,
      equipment: 'smith',
      weightMode: 'standard',
      lastSessionWorkingSets: [
        makeSet({ id: '1', weight: 60, reps: 12, rir: 2, painReported: true })
      ]
    });
    expect(pain.status).toBe('deload_check');
    expect(pain.requiresConfirmation).toBe(false);
  });

  it('ignores warmup sets when evaluating progression', () => {
    const rec = evaluateDoubleProgression({
      targetRepRange: { min: 8, max: 12 },
      weightIncrement: 2.5,
      equipment: 'smith',
      weightMode: 'standard',
      lastSessionWorkingSets: [
        makeSet({ id: 'w1', setType: 'warmup', weight: 30, reps: 5, rir: null }),
        makeSet({ id: '1', setType: 'working', weight: 60, reps: 12, rir: 2 }),
        makeSet({ id: '2', setType: 'working', weight: 60, reps: 12, rir: 2 })
      ]
    });
    expect(rec.status).toBe('increase');
    expect(rec.recommendedWeight).toBe(62.5);
  });

  it('flags deload check when reps fall systematically below minReps', () => {
    const rec = evaluateDoubleProgression({
      targetRepRange: { min: 8, max: 12 },
      weightIncrement: 2.5,
      equipment: 'smith',
      weightMode: 'standard',
      lastSessionWorkingSets: [
        makeSet({ id: '1', weight: 70, reps: 6, rir: 0 }),
        makeSet({ id: '2', weight: 70, reps: 5, rir: 0 })
      ]
    });
    expect(rec.status).toBe('deload_check');
    expect(rec.recommendedWeight).toBe(67.5);
  });
});

describe('Plateau detection', () => {
  const makeSession = (id: string, date: string): WorkoutSession => ({
    id,
    templateId: 'tpl-a',
    templateSnapshot: { name: 'A', description: '', cycleOrder: 0, exercises: [] },
    startedAt: date,
    completedAt: date,
    status: 'completed',
    durationSeconds: 3600,
    notes: '',
    subjectiveRating: 4
  });

  it('flags plateau after 4 consecutive comparable stagnant sessions', () => {
    const sessions = [
      makeSession('ws1', '2026-10-01T18:00:00Z'),
      makeSession('ws2', '2026-10-08T18:00:00Z'),
      makeSession('ws3', '2026-10-15T18:00:00Z'),
      makeSession('ws4', '2026-10-22T18:00:00Z')
    ];
    const sets = sessions.map((s, idx) =>
      makeSet({
        id: `set-${idx}`,
        workoutSessionId: s.id,
        exerciseId: 'ex-1',
        weight: 60,
        reps: 10
      })
    );

    const res = detectExercisePlateau({
      exerciseId: 'ex-1',
      equipmentVariantId: 'default',
      weightMode: 'standard',
      sessions,
      sets
    });
    expect(res.plateauDetected).toBe(true);
    expect(res.suggestions.length).toBe(6);
  });

  it('does not flag plateau when reps or weight improved', () => {
    const sessions = [
      makeSession('ws1', '2026-10-01T18:00:00Z'),
      makeSession('ws2', '2026-10-08T18:00:00Z'),
      makeSession('ws3', '2026-10-15T18:00:00Z'),
      makeSession('ws4', '2026-10-22T18:00:00Z')
    ];
    const sets = [
      makeSet({ id: 's1', workoutSessionId: 'ws1', exerciseId: 'ex-1', weight: 60, reps: 9 }),
      makeSet({ id: 's2', workoutSessionId: 'ws2', exerciseId: 'ex-1', weight: 60, reps: 10 }),
      makeSet({ id: 's3', workoutSessionId: 'ws3', exerciseId: 'ex-1', weight: 60, reps: 11 }),
      makeSet({ id: 's4', workoutSessionId: 'ws4', exerciseId: 'ex-1', weight: 60, reps: 12 })
    ];

    const res = detectExercisePlateau({
      exerciseId: 'ex-1',
      equipmentVariantId: 'default',
      weightMode: 'standard',
      sessions,
      sets
    });
    expect(res.plateauDetected).toBe(false);
  });
});

describe('Preset A/B/C weekly muscle volume and unilateral counting', () => {
  it('matches exact weekly direct sets table from specification', () => {
    const exercises: Exercise[] = SEED_EXERCISES.map((bp) => ({
      id: bp.seedKey,
      seedKey: bp.seedKey,
      name: bp.name,
      primaryMuscles: bp.primaryMuscles,
      secondaryMuscles: bp.secondaryMuscles,
      equipment: bp.equipment,
      movementType: bp.movementType,
      unilateral: bp.unilateral,
      weightMode: bp.weightMode,
      equipmentBaseWeight: bp.equipmentBaseWeight,
      weightIncrement: bp.weightIncrement,
      recommendedRepRange: bp.recommendedRepRange,
      instructions: bp.instructions,
      commonMistakes: bp.commonMistakes,
      defaultRestSeconds: bp.defaultRestSeconds,
      alternativeExerciseIds: [],
      archived: false,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z'
    }));

    const templates: WorkoutTemplate[] = SEED_WORKOUT_TEMPLATES.map((tpl, tIdx) => ({
      id: tpl.seedKey,
      seedKey: tpl.seedKey,
      name: tpl.name,
      description: tpl.description,
      cycleOrder: tIdx,
      scheduledDays: tpl.scheduledDays,
      exercises: tpl.exercises.map((item, idx) => ({
        id: `${tpl.seedKey}-${idx}`,
        exerciseId: item.exerciseSeedKey,
        order: idx,
        targetSets: item.targetSets,
        minReps: item.minReps,
        maxReps: item.maxReps,
        restSeconds: item.restSeconds,
        targetRir: item.targetRir
      })),
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z'
    }));

    const planned = computePlannedProgramMuscleVolume(templates, exercises);
    const byMuscle = Object.fromEntries(planned.map((m) => [m.muscle, m.directSets]));

    expect(byMuscle.chest).toBe(9);
    expect(byMuscle.back).toBe(9);
    expect(byMuscle.quads).toBe(8);
    expect(byMuscle.hamstrings).toBe(7);
    expect(byMuscle.side_delts).toBe(4);
    expect(byMuscle.rear_delts).toBe(2);
    expect(byMuscle.biceps).toBe(4);
    expect(byMuscle.triceps).toBe(4);
    expect(byMuscle.abs).toBe(4);
    expect(byMuscle.calves).toBe(4);
  });

  it('does not double-count unilateral left+right pairs in muscle set volume', () => {
    const session: WorkoutSession = {
      id: 'ws-uni',
      templateId: 'tpl-a',
      templateSnapshot: {
        name: 'A',
        description: '',
        cycleOrder: 0,
        exercises: [
          {
            id: 'se-uni',
            exerciseId: 'ex-uni',
            exerciseName: 'Сгибание ноги в нижнем блоке',
            primaryMuscles: ['hamstrings'],
            secondaryMuscles: [],
            equipment: 'cable',
            movementType: 'isolation',
            unilateral: true,
            weightMode: 'standard',
            equipmentBaseWeight: 0,
            weightIncrement: 2.5,
            order: 0,
            targetSets: 2,
            minReps: 12,
            maxReps: 15,
            restSeconds: 90,
            targetRir: 2,
            equipmentVariantId: 'default',
            equipmentVariantName: 'Блок',
            skipped: false,
            notes: ''
          }
        ]
      },
      startedAt: '2026-11-01T18:00:00Z',
      completedAt: '2026-11-01T19:00:00Z',
      status: 'completed',
      durationSeconds: 3600,
      notes: '',
      subjectiveRating: 5
    };

    const sets: ExerciseSet[] = [
      makeSet({ id: '1l', workoutSessionId: 'ws-uni', sessionExerciseId: 'se-uni', exerciseId: 'ex-uni', setNumber: 1, side: 'left', weight: 15, reps: 12 }),
      makeSet({ id: '1r', workoutSessionId: 'ws-uni', sessionExerciseId: 'se-uni', exerciseId: 'ex-uni', setNumber: 1, side: 'right', weight: 15, reps: 12 }),
      makeSet({ id: '2l', workoutSessionId: 'ws-uni', sessionExerciseId: 'se-uni', exerciseId: 'ex-uni', setNumber: 2, side: 'left', weight: 15, reps: 12 }),
      makeSet({ id: '2r', workoutSessionId: 'ws-uni', sessionExerciseId: 'se-uni', exerciseId: 'ex-uni', setNumber: 2, side: 'right', weight: 15, reps: 12 })
    ];

    const volume = computeActualMuscleVolume([session], sets);
    const ham = volume.find((v) => v.muscle === 'hamstrings');
    expect(ham?.directSets).toBe(2);
  });
});

describe('Personal records isolation across machine variants', () => {
  it('keeps records separated by equipmentVariantId and weightMode', () => {
    const s1 = makeSet({
      id: '1',
      workoutSessionId: 'ws1',
      exerciseId: 'lp',
      equipmentVariantId: 'leg-press-standard',
      weightMode: 'plates_only',
      equipmentBaseWeight: 46,
      weight: 200,
      reps: 10
    });
    const s2 = makeSet({
      id: '2',
      workoutSessionId: 'ws2',
      exerciseId: 'lp',
      equipmentVariantId: 'leg-press-other',
      weightMode: 'plates_only',
      equipmentBaseWeight: 55,
      weight: 260,
      reps: 10
    });

    const sessions: WorkoutSession[] = [
      {
        id: 'ws1',
        templateId: null,
        templateSnapshot: { name: 'A', description: '', cycleOrder: 0, exercises: [] },
        startedAt: '2026-11-01T18:00:00Z',
        completedAt: '2026-11-01T19:00:00Z',
        status: 'completed',
        durationSeconds: 3600,
        notes: '',
        subjectiveRating: 4
      },
      {
        id: 'ws2',
        templateId: null,
        templateSnapshot: { name: 'A', description: '', cycleOrder: 0, exercises: [] },
        startedAt: '2026-11-05T18:00:00Z',
        completedAt: '2026-11-05T19:00:00Z',
        status: 'completed',
        durationSeconds: 3600,
        notes: '',
        subjectiveRating: 4
      }
    ];

    const records = computePersonalRecords(sessions, [s1, s2]);
    expect(records.size).toBe(2);

    const newPr = detectNewSetPersonalRecords({
      candidateSet: makeSet({
        id: '3',
        workoutSessionId: 'ws3',
        exerciseId: 'lp',
        equipmentVariantId: 'leg-press-standard',
        weightMode: 'plates_only',
        weight: 220,
        reps: 10
      }),
      priorComparableSets: [s1, s2]
    });
    expect(newPr.some((r) => r.kind === 'max_weight')).toBe(true);
  });
});
