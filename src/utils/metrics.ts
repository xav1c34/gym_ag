import type { ExerciseSet, SessionExerciseSnapshot, WorkoutSession, WorkoutTemplate } from '@/types';
import { resolveTotalLoadKg } from './weight';

/**
 * Estimates 1RM using Epley's formula:
 * - For 1 rep: returns actual weight
 * - For > 1 reps: weight * (1 + reps / 30)
 */
export function calculateEpley1RM(weight: number, reps: number): number {
  if (!Number.isFinite(weight) || !Number.isFinite(reps) || weight <= 0 || reps <= 0) {
    return 0;
  }
  if (reps === 1) {
    return weight;
  }
  return weight * (1 + reps / 30);
}

export function isHighRepE1rmEstimate(reps: number): boolean {
  return reps > 15;
}

/**
 * Computes tonnage for a single set using the physical load moved.
 * For bodyweight exercises, uses added external load unless body weight is explicitly supplied.
 */
export function calculateSetTonnage(
  set: Pick<ExerciseSet, 'weight' | 'weightMode' | 'equipmentBaseWeight' | 'reps'>,
  userBodyWeightKg?: number | null
): number {
  if (set.reps <= 0) return 0;
  const load = resolveTotalLoadKg(
    set.weight,
    set.weightMode,
    set.equipmentBaseWeight,
    userBodyWeightKg
  );
  if (load <= 0) return 0;
  return load * set.reps;
}

export interface SessionSummaryMetrics {
  completedExercisesCount: number;
  workingSetsCount: number;
  totalWorkingReps: number;
  totalTonnageKg: number;
  hasMixedBodyweightOrMachines: boolean;
  warmupSetsCount: number;
  dropsetCount: number;
}

/**
 * Summarizes a session's completed working metrics.
 * Unilateral left and right sets both contribute reps and tonnage, while muscle-group set counting
 * deduplicates paired left/right setNumbers separately in muscleVolume.ts.
 */
export function computeSessionSummaryMetrics(
  session: WorkoutSession,
  sets: ExerciseSet[],
  userBodyWeightKg?: number | null
): SessionSummaryMetrics {
  const completedSets = sets.filter((s) => s.workoutSessionId === session.id && s.completed);
  const workingSets = completedSets.filter((s) => s.setType === 'working');
  const warmupSets = completedSets.filter((s) => s.setType === 'warmup');
  const dropsets = completedSets.filter((s) => s.setType === 'dropset');

  const completedExerciseIds = new Set(workingSets.map((s) => s.sessionExerciseId));
  const totalWorkingReps = workingSets.reduce((sum, s) => sum + Math.max(0, s.reps), 0);
  const totalTonnageKg = workingSets.reduce(
    (sum, s) => sum + calculateSetTonnage(s, userBodyWeightKg),
    0
  );

  const modes = new Set(workingSets.map((s) => s.weightMode));

  return {
    completedExercisesCount: completedExerciseIds.size,
    workingSetsCount: workingSets.length,
    totalWorkingReps,
    totalTonnageKg: Math.round(totalTonnageKg * 10) / 10,
    hasMixedBodyweightOrMachines: modes.size > 1,
    warmupSetsCount: warmupSets.length,
    dropsetCount: dropsets.length
  };
}

/**
 * Estimates realistic workout duration in minutes for a workout template.
 * Accounts for set execution (~45s), rest intervals, unilateral extra side time, and transitions (~90s/ex).
 */
export function estimateTemplateDurationMinutes(
  template: WorkoutTemplate,
  unilateralMap?: Map<string, boolean>
): number {
  let totalSeconds = 0;
  for (const item of template.exercises) {
    const isUnilateral = unilateralMap?.get(item.exerciseId) ?? false;
    const setWorkSec = isUnilateral ? 65 : 40;
    const setsCount = item.targetSets;
    totalSeconds += setsCount * setWorkSec + Math.max(0, setsCount - 1) * item.restSeconds + 120;
  }
  return Math.max(15, Math.round(totalSeconds / 60));
}

export function countTemplateWorkingSets(template: WorkoutTemplate): number {
  return template.exercises.reduce((sum, ex) => sum + ex.targetSets, 0);
}

/**
 * Counts working sets completed vs total prescribed across active session exercises,
 * accounting for unilateral exercises where each prescribed set has left + right entries.
 */
export function computeActiveSessionProgress(
  exercises: SessionExerciseSnapshot[],
  sets: ExerciseSet[]
): {
  completedExercises: number;
  totalExercises: number;
  completedWorkingSlots: number;
  totalWorkingSlots: number;
  percentage: number;
} {
  const activeExercises = exercises.filter((e) => !e.skipped);
  let completedExercises = 0;
  let completedWorkingSlots = 0;
  let totalWorkingSlots = 0;

  for (const ex of activeExercises) {
    const exWorkingSets = sets.filter(
      (s) => s.sessionExerciseId === ex.id && s.setType === 'working'
    );
    const exCompletedSets = exWorkingSets.filter((s) => s.completed);
    const totalForEx = exWorkingSets.length > 0 ? exWorkingSets.length : ex.targetSets * (ex.unilateral ? 2 : 1);

    totalWorkingSlots += totalForEx;
    completedWorkingSlots += exCompletedSets.length;

    if (totalForEx > 0 && exCompletedSets.length >= totalForEx) {
      completedExercises += 1;
    }
  }

  const percentage =
    totalWorkingSlots > 0 ? Math.min(100, Math.round((completedWorkingSlots / totalWorkingSlots) * 100)) : 0;

  return {
    completedExercises,
    totalExercises: activeExercises.length,
    completedWorkingSlots,
    totalWorkingSlots,
    percentage
  };
}
