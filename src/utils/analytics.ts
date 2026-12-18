import { subMonths } from 'date-fns';
import type { ExerciseSet, WeightMode, WorkoutSession } from '@/types';
import { calculateEpley1RM, calculateSetTonnage } from './metrics';
import { formatRussianDate } from './date';
import { buildComparabilityKey } from './weight';

export type AnalyticsPeriod = '1m' | '3m' | '6m' | '1y' | 'all';

export interface ExerciseProgressPoint {
  sessionId: string;
  dateIso: string;
  label: string;
  fullDate: string;
  maxWeight: number;
  repsAtSelectedWeight: number;
  topSetReps: number;
  topSetRir: number | null;
  tonnage: number;
  bestE1rm: number;
  workingSetsCount: number;
  weightMode: WeightMode;
  equipmentVariantId: string;
}

export function getPeriodStartDate(period: AnalyticsPeriod, now = new Date()): Date | null {
  switch (period) {
    case '1m':
      return subMonths(now, 1);
    case '3m':
      return subMonths(now, 3);
    case '6m':
      return subMonths(now, 6);
    case '1y':
      return subMonths(now, 12);
    case 'all':
      return null;
  }
}

export function getAvailableComparabilityVariants(
  exerciseId: string,
  sessions: WorkoutSession[],
  sets: ExerciseSet[]
): Array<{ key: string; equipmentVariantId: string; equipmentVariantName: string; weightMode: WeightMode }> {
  const completedSessionMap = new Map(
    sessions.filter((s) => s.status === 'completed').map((s) => [s.id, s])
  );
  const map = new Map<
    string,
    { key: string; equipmentVariantId: string; equipmentVariantName: string; weightMode: WeightMode }
  >();

  for (const s of sets) {
    if (s.exerciseId !== exerciseId || !s.completed || s.setType !== 'working') continue;
    const session = completedSessionMap.get(s.workoutSessionId);
    if (!session) continue;

    const key = buildComparabilityKey(s.exerciseId, s.equipmentVariantId, s.weightMode);
    if (!map.has(key)) {
      const snap = session.templateSnapshot.exercises.find((e) => e.id === s.sessionExerciseId);
      map.set(key, {
        key,
        equipmentVariantId: s.equipmentVariantId,
        equipmentVariantName: snap?.variantNames?.[s.equipmentVariantId] ?? snap?.equipmentVariantName ?? s.equipmentVariantId,
        weightMode: s.weightMode
      });
    }
  }

  return Array.from(map.values());
}

export function buildExerciseProgressSeries(params: {
  exerciseId: string;
  equipmentVariantId?: string;
  weightMode?: WeightMode;
  selectedWeightFilter?: number | null;
  period: AnalyticsPeriod;
  sessions: WorkoutSession[];
  sets: ExerciseSet[];
  now?: Date;
}): ExerciseProgressPoint[] {
  const cutoff = getPeriodStartDate(params.period, params.now);
  const completedSessions = params.sessions
    .filter((s) => s.status === 'completed')
    .filter((s) => {
      if (!cutoff) return true;
      return new Date(s.completedAt ?? s.startedAt) >= cutoff;
    })
    .toSorted((a, b) => (a.completedAt ?? a.startedAt).localeCompare(b.completedAt ?? b.startedAt));

  const points: ExerciseProgressPoint[] = [];

  for (const session of completedSessions) {
    const matchingSets = params.sets.filter((s) => {
      if (s.workoutSessionId !== session.id) return false;
      if (s.exerciseId !== params.exerciseId) return false;
      if (!s.completed || s.setType !== 'working') return false;
      if (params.equipmentVariantId && s.equipmentVariantId !== params.equipmentVariantId) {
        return false;
      }
      if (params.weightMode && s.weightMode !== params.weightMode) return false;
      return true;
    });

    if (matchingSets.length === 0) continue;

    const topSet = matchingSets.reduce((best, cur) => {
      if (cur.weight > best.weight) return cur;
      if (cur.weight === best.weight && cur.reps > best.reps) return cur;
      return best;
    }, matchingSets[0]!);

    const bestE1rmSet = matchingSets.reduce((best, cur) => {
      const curScore = calculateEpley1RM(cur.weight, cur.reps);
      const bestScore = calculateEpley1RM(best.weight, best.reps);
      return curScore > bestScore ? cur : best;
    }, matchingSets[0]!);

    const repsAtSelected =
      params.selectedWeightFilter !== null && params.selectedWeightFilter !== undefined
        ? matchingSets
            .filter((s) => Math.abs(s.weight - params.selectedWeightFilter!) < 0.01)
            .reduce((acc, s) => Math.max(acc, s.reps), 0)
        : topSet.reps;

    const tonnage = matchingSets.reduce((sum, s) => sum + calculateSetTonnage(s), 0);
    const dateIso = session.completedAt ?? session.startedAt;

    points.push({
      sessionId: session.id,
      dateIso,
      label: formatRussianDate(dateIso, 'd.MM'),
      fullDate: formatRussianDate(dateIso, 'd MMM yyyy'),
      maxWeight: topSet.weight,
      repsAtSelectedWeight: repsAtSelected,
      topSetReps: topSet.reps,
      topSetRir: topSet.rir,
      tonnage: Math.round(tonnage * 10) / 10,
      bestE1rm: Math.round(calculateEpley1RM(bestE1rmSet.weight, bestE1rmSet.reps) * 10) / 10,
      workingSetsCount: matchingSets.length,
      weightMode: topSet.weightMode,
      equipmentVariantId: topSet.equipmentVariantId
    });
  }

  return points;
}

export interface GeneralAnalyticsSummary {
  weekWorkouts: number;
  monthWorkouts: number;
  allTimeWorkouts: number;
  avgDurationMinutes: number;
  totalWorkingSets: number;
  avgWorkoutsPerWeek: number;
  volumeTrend: Array<{ dateIso: string; label: string; tonnageKg: number; workingSets: number }>;
}

export function computeGeneralAnalytics(
  sessions: WorkoutSession[],
  sets: ExerciseSet[],
  now = new Date()
): GeneralAnalyticsSummary {
  const completed = sessions
    .filter((s) => s.status === 'completed')
    .toSorted((a, b) => (a.completedAt ?? a.startedAt).localeCompare(b.completedAt ?? b.startedAt));

  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const monthCutoff = subMonths(now, 1);

  const weekWorkouts = completed.filter(
    (s) => new Date(s.completedAt ?? s.startedAt) >= weekAgo
  ).length;
  const monthWorkouts = completed.filter(
    (s) => new Date(s.completedAt ?? s.startedAt) >= monthCutoff
  ).length;

  const avgDurationMinutes =
    completed.length > 0
      ? Math.round(
          completed.reduce((sum, s) => sum + s.durationSeconds, 0) / completed.length / 60
        )
      : 0;

  const completedSessionIds = new Set(completed.map((s) => s.id));
  const workingSets = sets.filter(
    (s) => s.completed && s.setType === 'working' && completedSessionIds.has(s.workoutSessionId)
  );

  let avgWorkoutsPerWeek = 0;
  if (completed.length >= 2) {
    const firstMs = new Date(completed[0]!.completedAt ?? completed[0]!.startedAt).getTime();
    const spanWeeks = Math.max(1, (now.getTime() - firstMs) / (7 * 24 * 60 * 60 * 1000));
    avgWorkoutsPerWeek = Math.round((completed.length / spanWeeks) * 10) / 10;
  } else {
    avgWorkoutsPerWeek = completed.length;
  }

  const setsBySession = Object.groupBy(workingSets, (s) => s.workoutSessionId);
  const volumeTrend = completed.map((s) => {
    const sSets = setsBySession[s.id] ?? [];
    const tonnageKg = sSets.reduce((sum, item) => sum + calculateSetTonnage(item), 0);
    const dateIso = s.completedAt ?? s.startedAt;
    return {
      dateIso,
      label: formatRussianDate(dateIso, 'd.MM'),
      tonnageKg: Math.round(tonnageKg),
      workingSets: sSets.length
    };
  });

  return {
    weekWorkouts,
    monthWorkouts,
    allTimeWorkouts: completed.length,
    avgDurationMinutes,
    totalWorkingSets: workingSets.length,
    avgWorkoutsPerWeek,
    volumeTrend
  };
}
