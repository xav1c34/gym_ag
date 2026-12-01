import type { ExerciseSet, WorkoutSession } from '@/types';
import { calculateEpley1RM } from './metrics';
import { buildComparabilityKey } from './weight';

export interface PlateauAnalysisResult {
  plateauDetected: boolean;
  comparableSessionsCount: number;
  message: string;
  suggestions: string[];
}

const PLATEAU_SUGGESTIONS: string[] = [
  'Проверьте фактическую длительность отдыха между рабочими подходами.',
  'Оцените восстановление: продолжительность сна и уровень накопленной усталости.',
  'Проверьте текущий недельный объём на мышечную группу.',
  'Оцените стабильность техники и амплитуды движения.',
  'Временно сохраните текущий рабочий вес без форсирования прибавки.',
  'Рассмотрите плановое снижение нагрузки (разгрузку) при признаках усталости.'
];

interface SessionExerciseMetrics {
  sessionId: string;
  dateIso: string;
  maxWeight: number;
  totalReps: number;
  bestE1rm: number;
}

/**
 * Checks whether the last 4 consecutive comparable sessions show stagnation
 * across working weight, working reps, and estimated 1RM.
 * Only comparable sets (same exerciseId, equipmentVariantId, weightMode, working type, non-poor technique) are analyzed.
 */
export function detectExercisePlateau(params: {
  exerciseId: string;
  equipmentVariantId: string;
  weightMode: ExerciseSet['weightMode'];
  sessions: WorkoutSession[];
  sets: ExerciseSet[];
}): PlateauAnalysisResult {
  const targetKey = buildComparabilityKey(
    params.exerciseId,
    params.equipmentVariantId,
    params.weightMode
  );

  const completedSessionMap = new Map(
    params.sessions
      .filter((s) => s.status === 'completed')
      .map((s) => [s.id, s])
  );

  const groupedBySession = new Map<string, ExerciseSet[]>();
  for (const s of params.sets) {
    if (!s.completed || s.setType !== 'working') continue;
    if (s.techniqueRating === 'poor' || s.painReported) continue;
    if (!completedSessionMap.has(s.workoutSessionId)) continue;
    const key = buildComparabilityKey(s.exerciseId, s.equipmentVariantId, s.weightMode);
    if (key !== targetKey) continue;

    const arr = groupedBySession.get(s.workoutSessionId) ?? [];
    arr.push(s);
    groupedBySession.set(s.workoutSessionId, arr);
  }

  const summaries: SessionExerciseMetrics[] = [];
  for (const [sessionId, sessionSets] of groupedBySession.entries()) {
    const session = completedSessionMap.get(sessionId);
    if (!session) continue;

    const maxWeight = sessionSets.reduce((acc, s) => Math.max(acc, s.weight), 0);
    const totalReps = sessionSets.reduce((acc, s) => acc + Math.max(0, s.reps), 0);
    const bestE1rm = sessionSets.reduce(
      (acc, s) => Math.max(acc, calculateEpley1RM(s.weight, s.reps)),
      0
    );

    summaries.push({
      sessionId,
      dateIso: session.completedAt ?? session.startedAt,
      maxWeight,
      totalReps,
      bestE1rm
    });
  }

  const chronological = summaries.toSorted((a, b) => a.dateIso.localeCompare(b.dateIso));
  if (chronological.length < 4) {
    return {
      plateauDetected: false,
      comparableSessionsCount: chronological.length,
      message: 'Недостаточно сопоставимых тренировок для оценки плато (нужно минимум 4).',
      suggestions: []
    };
  }

  const window4 = chronological.slice(-4);
  const first = window4[0]!;
  const latest = window4[3]!;

  // Check if there was any noticeable positive progression from the start of the 4-session window
  // or peak exceeding baseline across consecutive sessions
  const peakWeightInRest = Math.max(window4[1]!.maxWeight, window4[2]!.maxWeight, latest.maxWeight);
  const peakRepsInRest = Math.max(window4[1]!.totalReps, window4[2]!.totalReps, latest.totalReps);
  const peakE1rmInRest = Math.max(window4[1]!.bestE1rm, window4[2]!.bestE1rm, latest.bestE1rm);

  const weightImproved = latest.maxWeight > first.maxWeight || peakWeightInRest > first.maxWeight;
  const repsImproved = latest.totalReps > first.totalReps || peakRepsInRest > first.totalReps;
  const e1rmImproved = latest.bestE1rm > first.bestE1rm + 0.5 || peakE1rmInRest > first.bestE1rm + 0.5;

  const plateauDetected = !weightImproved && !repsImproved && !e1rmImproved;

  return {
    plateauDetected,
    comparableSessionsCount: chronological.length,
    message: plateauDetected
      ? 'За последние 4 сопоставимые тренировки не зафиксирована положительная динамика рабочего веса, повторений или расчётного 1ПМ.'
      : 'Динамика остаётся положительной или находится в фазе накопления повторений.',
    suggestions: plateauDetected ? PLATEAU_SUGGESTIONS : []
  };
}
