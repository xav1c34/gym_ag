import type { Exercise, ExerciseSet, WeightMode, WorkoutSession } from '@/types';
import { calculateEpley1RM, calculateSetTonnage } from './metrics';
import { formatNumber } from './validation';
import { buildComparabilityKey } from './weight';

export interface ExerciseRecordSummary {
  comparabilityKey: string;
  exerciseId: string;
  exerciseName: string;
  equipmentVariantId: string;
  equipmentVariantName: string;
  weightMode: WeightMode;
  maxWeight: { weight: number; reps: number; dateIso: string; sessionId: string } | null;
  bestE1rm: { e1rm: number; weight: number; reps: number; dateIso: string; sessionId: string } | null;
  maxSessionTonnage: { tonnage: number; dateIso: string; sessionId: string } | null;
  maxWeightByReps: Record<number, { weight: number; dateIso: string; sessionId: string }>;
  maxRepsByWeight: Record<string, { reps: number; dateIso: string; sessionId: string }>;
}

export interface RecentPersonalRecordItem {
  id: string;
  exerciseId: string;
  exerciseName: string;
  equipmentVariantName: string;
  kind: 'max_weight' | 'best_e1rm' | 'max_reps' | 'max_tonnage';
  label: string;
  valueText: string;
  dateIso: string;
  sessionId: string;
}

const kgLabel = (value: number, precision = 2) => formatNumber(value, precision) + ' кг';

export function normalizeWeightKey(weight: number): string {
  return String(Math.round(weight * 100) / 100);
}

/**
 * Computes all personal records deterministically from completed working sets,
 * strictly segmented by (exerciseId, equipmentVariantId, weightMode) so different variants are never mixed.
 */
export function computePersonalRecords(
  sessions: WorkoutSession[],
  sets: ExerciseSet[],
  exercises: Exercise[] = []
): Map<string, ExerciseRecordSummary> {
  const completedSessionMap = new Map(
    sessions.filter((s) => s.status === 'completed').map((s) => [s.id, s])
  );
  const exerciseNameMap = new Map(exercises.map((e) => [e.id, e.name]));

  const snapshotMetaMap = new Map<
    string,
    { exerciseName: string; variantName: string; names?: Record<string,string> }
  >();
  for (const session of completedSessionMap.values()) {
    for (const ex of session.templateSnapshot.exercises) {
      snapshotMetaMap.set(`${session.id}::${ex.id}`, {
        exerciseName: ex.exerciseName,
        names: ex.variantNames, variantName: ex.equipmentVariantName
      });
    }
  }

  const recordsMap = new Map<string, ExerciseRecordSummary>();
  const sessionTonnageAccum = new Map<
    string,
    { key: string; sessionId: string; dateIso: string; tonnage: number }
  >();

  const sortedSets = sets
    .filter((s) => s.completed && s.setType === 'working' && completedSessionMap.has(s.workoutSessionId))
    .toSorted((a, b) => {
      const sA = completedSessionMap.get(a.workoutSessionId)!;
      const sB = completedSessionMap.get(b.workoutSessionId)!;
      return (sA.completedAt ?? sA.startedAt).localeCompare(sB.completedAt ?? sB.startedAt);
    });

  for (const s of sortedSets) {
    const session = completedSessionMap.get(s.workoutSessionId)!;
    const dateIso = session.completedAt ?? session.startedAt;
    const key = buildComparabilityKey(s.exerciseId, s.equipmentVariantId, s.weightMode);
    const meta = snapshotMetaMap.get(`${s.workoutSessionId}::${s.sessionExerciseId}`);

    let summary = recordsMap.get(key);
    if (!summary) {
      summary = {
        comparabilityKey: key,
        exerciseId: s.exerciseId,
        exerciseName: meta?.exerciseName ?? exerciseNameMap.get(s.exerciseId) ?? 'Упражнение',
        equipmentVariantId: s.equipmentVariantId,
        equipmentVariantName: meta?.names?.[s.equipmentVariantId] ?? meta?.variantName ?? s.equipmentVariantId,
        weightMode: s.weightMode,
        maxWeight: null,
        bestE1rm: null,
        maxSessionTonnage: null,
        maxWeightByReps: {},
        maxRepsByWeight: {}
      };
      recordsMap.set(key, summary);
    }

    if (s.reps > 0) {
      if (
        !summary.maxWeight ||
        s.weight > summary.maxWeight.weight ||
        (s.weight === summary.maxWeight.weight && s.reps > summary.maxWeight.reps)
      ) {
        summary.maxWeight = {
          weight: s.weight,
          reps: s.reps,
          dateIso,
          sessionId: session.id
        };
      }

      const e1rm = calculateEpley1RM(s.weight, s.reps);
      if (!summary.bestE1rm || e1rm > summary.bestE1rm.e1rm) {
        summary.bestE1rm = {
          e1rm: Math.round(e1rm * 10) / 10,
          weight: s.weight,
          reps: s.reps,
          dateIso,
          sessionId: session.id
        };
      }

      const existingByRep = summary.maxWeightByReps[s.reps];
      if (!existingByRep || s.weight > existingByRep.weight) {
        summary.maxWeightByReps[s.reps] = {
          weight: s.weight,
          dateIso,
          sessionId: session.id
        };
      }

      const wKey = normalizeWeightKey(s.weight);
      const existingByWeight = summary.maxRepsByWeight[wKey];
      if (!existingByWeight || s.reps > existingByWeight.reps) {
        summary.maxRepsByWeight[wKey] = {
          reps: s.reps,
          dateIso,
          sessionId: session.id
        };
      }
    }

    const tonKey = `${key}::${session.id}`;
    const tonEntry = sessionTonnageAccum.get(tonKey) ?? {
      key,
      sessionId: session.id,
      dateIso,
      tonnage: 0
    };
    tonEntry.tonnage += calculateSetTonnage(s);
    sessionTonnageAccum.set(tonKey, tonEntry);
  }

  for (const entry of sessionTonnageAccum.values()) {
    const summary = recordsMap.get(entry.key);
    if (!summary) continue;
    const rounded = Math.round(entry.tonnage * 10) / 10;
    if (rounded > 0 && (!summary.maxSessionTonnage || rounded > summary.maxSessionTonnage.tonnage)) {
      summary.maxSessionTonnage = {
        tonnage: rounded,
        dateIso: entry.dateIso,
        sessionId: entry.sessionId
      };
    }
  }

  return recordsMap;
}

/**
 * Checks whether completing a working set breaks an existing comparable PR.
 * Used during an active workout to display a subtle non-blocking badge/toast.
 */
export function detectNewSetPersonalRecords(params: {
  candidateSet: ExerciseSet;
  priorComparableSets: ExerciseSet[];
  label?: typeof kgLabel;
}): Array<{ kind: 'max_weight' | 'best_e1rm' | 'max_reps'; message: string }> {
  const { candidateSet, priorComparableSets, label = kgLabel } = params;
  if (candidateSet.setType !== 'working' || candidateSet.reps <= 0 || candidateSet.weight <= 0) {
    return [];
  }

  const key = buildComparabilityKey(
    candidateSet.exerciseId,
    candidateSet.equipmentVariantId,
    candidateSet.weightMode
  );

  const history = priorComparableSets.filter(
    (s) =>
      s.id !== candidateSet.id &&
      s.completed &&
      s.setType === 'working' &&
      s.reps > 0 &&
      buildComparabilityKey(s.exerciseId, s.equipmentVariantId, s.weightMode) === key
  );

  if (history.length === 0) {
    return [];
  }

  const achievements: Array<{ kind: 'max_weight' | 'best_e1rm' | 'max_reps'; message: string }> = [];

  const prevMaxWeight = history.reduce((acc, s) => Math.max(acc, s.weight), 0);
  if (candidateSet.weight > prevMaxWeight) {
    achievements.push({
      kind: 'max_weight',
      message: `Новый рекорд веса: ${label(candidateSet.weight)}`
    });
  }

  const prevBestE1rm = history.reduce(
    (acc, s) => Math.max(acc, calculateEpley1RM(s.weight, s.reps)),
    0
  );
  const currentE1rm = calculateEpley1RM(candidateSet.weight, candidateSet.reps);
  if (currentE1rm > prevBestE1rm + 0.1) {
    achievements.push({
      kind: 'best_e1rm',
      message: `Новый расчётный 1ПМ: ${label(currentE1rm)}`
    });
  }

  const sameWeightHistory = history.filter(
    (s) => normalizeWeightKey(s.weight) === normalizeWeightKey(candidateSet.weight)
  );
  if (sameWeightHistory.length > 0) {
    const prevMaxReps = sameWeightHistory.reduce((acc, s) => Math.max(acc, s.reps), 0);
    if (candidateSet.reps > prevMaxReps) {
      achievements.push({
        kind: 'max_reps',
        message: `Максимум повторений на ${label(candidateSet.weight)}: ${candidateSet.reps}`
      });
    }
  }

  return achievements;
}

export function getRecentPersonalRecordsList(
  recordsMap: Map<string, ExerciseRecordSummary>,
  limit = 6, label = kgLabel
): RecentPersonalRecordItem[] {
  const items: RecentPersonalRecordItem[] = [];

  for (const rec of recordsMap.values()) {
    if (rec.maxWeight) {
      items.push({
        id: `${rec.comparabilityKey}::maxWeight`,
        exerciseId: rec.exerciseId,
        exerciseName: rec.exerciseName,
        equipmentVariantName: rec.equipmentVariantName,
        kind: 'max_weight',
        label: 'Макс. вес',
        valueText: `${label(rec.maxWeight.weight)} × ${rec.maxWeight.reps}`,
        dateIso: rec.maxWeight.dateIso,
        sessionId: rec.maxWeight.sessionId
      });
    }
    if (rec.bestE1rm) {
      items.push({
        id: `${rec.comparabilityKey}::e1rm`,
        exerciseId: rec.exerciseId,
        exerciseName: rec.exerciseName,
        equipmentVariantName: rec.equipmentVariantName,
        kind: 'best_e1rm',
        label: 'Лучший e1RM',
        valueText: `${label(rec.bestE1rm.e1rm)}`,
        dateIso: rec.bestE1rm.dateIso,
        sessionId: rec.bestE1rm.sessionId
      });
    }
  }

  return items
    .toSorted((a, b) => b.dateIso.localeCompare(a.dateIso))
    .slice(0, limit);
}

export function findSessionNewRecords(
  sessionId: string,
  allSessions: WorkoutSession[],
  allSets: ExerciseSet[],
  exercises: Exercise[], label = kgLabel
): RecentPersonalRecordItem[] {
  const target = allSessions.find((s) => s.id === sessionId);
  if (!target) return [];
  const targetDate = target.completedAt ?? target.startedAt;

  const priorSessions = allSessions.filter(
    (s) => s.status === 'completed' && s.id !== sessionId && (s.completedAt ?? s.startedAt) < targetDate
  );
  const priorIds = new Set(priorSessions.map((s) => s.id));
  const priorSets = allSets.filter((s) => priorIds.has(s.workoutSessionId));

  const beforeMap = computePersonalRecords(priorSessions, priorSets, exercises);
  const withSessionMap = computePersonalRecords(
    [...priorSessions, target],
    allSets.filter((s) => priorIds.has(s.workoutSessionId) || s.workoutSessionId === sessionId),
    exercises
  );

  const newRecords: RecentPersonalRecordItem[] = [];
  for (const [key, after] of withSessionMap.entries()) {
    const before = beforeMap.get(key);
    if (
      after.maxWeight &&
      after.maxWeight.sessionId === sessionId &&
      (!before?.maxWeight || after.maxWeight.weight > before.maxWeight.weight)
    ) {
      newRecords.push({
        id: `${key}::newMaxWeight`,
        exerciseId: after.exerciseId,
        exerciseName: after.exerciseName,
        equipmentVariantName: after.equipmentVariantName,
        kind: 'max_weight',
        label: 'Макс. рабочий вес',
        valueText: `${label(after.maxWeight.weight)} × ${after.maxWeight.reps}`,
        dateIso: after.maxWeight.dateIso,
        sessionId
      });
    }
    if (
      after.bestE1rm &&
      after.bestE1rm.sessionId === sessionId &&
      (!before?.bestE1rm || after.bestE1rm.e1rm > before.bestE1rm.e1rm + 0.1)
    ) {
      newRecords.push({
        id: `${key}::newE1rm`,
        exerciseId: after.exerciseId,
        exerciseName: after.exerciseName,
        equipmentVariantName: after.equipmentVariantName,
        kind: 'best_e1rm',
        label: 'Расчётный 1ПМ',
        valueText: `${label(after.bestE1rm.e1rm)}`,
        dateIso: after.bestE1rm.dateIso,
        sessionId
      });
    }
    if (
      after.maxSessionTonnage &&
      after.maxSessionTonnage.sessionId === sessionId &&
      before?.maxSessionTonnage &&
      after.maxSessionTonnage.tonnage > before.maxSessionTonnage.tonnage
    ) {
      newRecords.push({
        id: `${key}::newTonnage`,
        exerciseId: after.exerciseId,
        exerciseName: after.exerciseName,
        equipmentVariantName: after.equipmentVariantName,
        kind: 'max_tonnage',
        label: 'Тоннаж упражнения',
        valueText: `${label(after.maxSessionTonnage.tonnage, 0)}`,
        dateIso: after.maxSessionTonnage.dateIso,
        sessionId
      });
    }
  }

  return newRecords;
}
