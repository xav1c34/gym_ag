import type { EquipmentType, ExerciseSet, RepRange, WeightMode } from '@/types';
import { formatNumber } from './validation';

export type ProgressionStatus =
  | 'increase'
  | 'hold'
  | 'deload_check'
  | 'insufficient_data';

export interface ProgressionRecommendation {
  status: ProgressionStatus;
  currentWeight: number | null;
  recommendedWeight: number | null;
  targetRepRange: RepRange;
  weightMode: WeightMode;
  headline: string;
  reason: string;
  requiresConfirmation: boolean;
}

export interface ProgressionInput {
  targetRepRange: RepRange;
  weightIncrement: number;
  equipment: EquipmentType;
  weightMode: WeightMode;
  lastSessionWorkingSets: ExerciseSet[];
  previousComparableSessions?: ExerciseSet[][];
  unilateral?: boolean;
  label?: (value: number) => string;
  plannedSets?: number;
  targetRir?: number | null;
}

function roundToStep(value: number, step: number): number {
  if (step <= 0) return Math.round(value * 10) / 10;
  const rounded = Math.round(value / step) * step;
  return Number(rounded.toFixed(8));
}

/**
 * Evaluates Double Progression rules:
 * - Warmup sets are never included (caller or filter guarantees only working sets).
 * - Recommends increase ONLY when all working sets hit maxReps with RIR >= 1 (and RIR is present),
 *   technique is not 'poor', and pain was not reported.
 * - Never increases automatically: UI must show explicit confirmation button.
 */
export function evaluateDoubleProgression(input: ProgressionInput): ProgressionRecommendation {
  const label = input.label ?? (value => formatNumber(value, 2) + ' кг');
  const workingSets = input.lastSessionWorkingSets.filter(
    (s) => s.completed && s.setType === 'working'
  );

  if (workingSets.length === 0) {
    return {
      status: 'insufficient_data',
      currentWeight: null,
      recommendedWeight: null,
      targetRepRange: input.targetRepRange,
      weightMode: input.weightMode,
      headline: 'Нет прошлых данных',
      reason: 'Выполните хотя бы одну сопоставимую тренировку, чтобы рассчитать рекомендацию по весу.',
      requiresConfirmation: false
    };
  }

  const maxWeightUsed = workingSets.reduce((acc, s) => Math.max(acc, s.weight), 0);
  const { min: minReps, max: maxReps } = input.targetRepRange;

  if (workingSets.some((s) => s.painReported)) {
    return {
      status: 'deload_check',
      currentWeight: maxWeightUsed,
      recommendedWeight: maxWeightUsed,
      targetRepRange: input.targetRepRange,
      weightMode: input.weightMode,
      headline: `${label(maxWeightUsed)} — без повышения`,
      reason:
        'На прошлой тренировке отмечен дискомфорт или боль. Повышение веса заблокировано: проверьте технику, амплитуду и самочувствие.',
      requiresConfirmation: false
    };
  }

  if (workingSets.some((s) => s.techniqueRating === 'poor')) {
    return {
      status: 'hold',
      currentWeight: maxWeightUsed,
      recommendedWeight: maxWeightUsed,
      targetRepRange: input.targetRepRange,
      weightMode: input.weightMode,
      headline: `${label(maxWeightUsed)} × ${minReps}–${maxReps}`,
      reason:
        'В одном из подходов техника оценена как нарушенная. Сохраните вес до стабильно чистого выполнения.',
      requiresConfirmation: false
    };
  }

  if (workingSets.some((s) => s.rir === null || s.rir === undefined)) {
    return {
      status: 'hold',
      currentWeight: maxWeightUsed,
      recommendedWeight: maxWeightUsed,
      targetRepRange: input.targetRepRange,
      weightMode: input.weightMode,
      headline: `${label(maxWeightUsed)} × ${minReps}–${maxReps}`,
      reason:
        'В прошлой тренировке не указан RIR. Без оценки запаса сил вес автоматически не повышается.',
      requiresConfirmation: false
    };
  }

  const planned = input.plannedSets ?? 0;
  const sides = input.unilateral ? ['left', 'right'] : ['bilateral'];
  const done = sides.map(side => new Set(workingSets.filter(s => s.side === side).map(s => s.setNumber)));
  const pairs = [...done[0]!].filter(n => done.every(numbers => numbers.has(n))).length;
  if (pairs < planned || new Set(workingSets.map(s => s.weight)).size > 1) {
    return {
      status: 'hold', currentWeight: maxWeightUsed, recommendedWeight: null,
      targetRepRange: input.targetRepRange, weightMode: input.weightMode,
      headline: 'Сохранить веса подходов',
      reason: pairs < planned
        ? `Выполнено ${pairs} из ${planned} запланированных подходов${input.unilateral ? ' на обе стороны' : ''}. Данных для повышения недостаточно.`
        : 'Использовались разные рабочие веса. Для каждого подхода сохранён свой вес.',
      requiresConfirmation: false
    };
  }

  const anyBelowMin = workingSets.some((s) => s.reps < minReps);
  if (anyBelowMin) {
    const prevSessions = input.previousComparableSessions ?? [];
    const prevAlsoBelowMin = prevSessions.slice(0, 1).some((sessionSets) => {
      const completed = sessionSets.filter((s) => s.completed && s.setType === 'working');
      return completed.length > 0 && completed.some((s) => s.reps < minReps);
    });

    if (prevAlsoBelowMin || workingSets.every((s) => s.reps < minReps)) {
      const step = Math.max(0.25, input.weightIncrement);
      const reduced = Math.max(0, roundToStep(maxWeightUsed - step, step));
      return {
        status: 'deload_check',
        currentWeight: maxWeightUsed,
        recommendedWeight: reduced,
        targetRepRange: input.targetRepRange,
        weightMode: input.weightMode,
        headline: `Проверить восстановление (${label(maxWeightUsed)} → ${label(reduced)})`,
        reason: `Повторения систематически ниже нижней границы (${minReps}). Проверьте сон, отдых и при необходимости снизьте вес.`,
        requiresConfirmation: true
      };
    }

    return {
      status: 'hold',
      currentWeight: maxWeightUsed,
      recommendedWeight: maxWeightUsed,
      targetRepRange: input.targetRepRange,
      weightMode: input.weightMode,
      headline: `${label(maxWeightUsed)} × ${minReps}–${maxReps}`,
      reason: `Часть подходов не дошла до нижней границы (${minReps} повт.). Закрепите текущий вес.`,
      requiresConfirmation: false
    };
  }

  const allReachedTop = workingSets.every((s) => s.reps >= maxReps);
  const reserve = Math.max(1, input.targetRir ?? 1);
  const allHaveReserve = workingSets.every((s) => (s.rir ?? 0) >= reserve);

  if (allReachedTop && allHaveReserve) {
    const step = Math.max(0.25, input.weightIncrement);
    const nextWeight = roundToStep(maxWeightUsed + step, step);
    return {
      status: 'increase',
      currentWeight: maxWeightUsed,
      recommendedWeight: nextWeight,
      targetRepRange: input.targetRepRange,
      weightMode: input.weightMode,
      headline: `${label(nextWeight)} × ${minReps}–${maxReps}`,
      reason: `Все рабочие подходы выполнены до ${maxReps} повторений с запасом (RIR ≥ ${reserve}) и хорошей техникой. Можно прибавить ${label(step)} после подтверждения.`,
      requiresConfirmation: true
    };
  }

  if (allReachedTop && !allHaveReserve) {
    return {
      status: 'hold',
      currentWeight: maxWeightUsed,
      recommendedWeight: maxWeightUsed,
      targetRepRange: input.targetRepRange,
      weightMode: input.weightMode,
      headline: `${label(maxWeightUsed)} × ${minReps}–${maxReps}`,
      reason:
        `Верхняя граница достигнута, но не во всех подходах есть запас RIR ≥ ${reserve}.`,
      requiresConfirmation: false
    };
  }

  return {
    status: 'hold',
    currentWeight: maxWeightUsed,
    recommendedWeight: maxWeightUsed,
    targetRepRange: input.targetRepRange,
    weightMode: input.weightMode,
    headline: `${label(maxWeightUsed)} × ${minReps}–${maxReps}`,
    reason: `Продолжайте добавлять повторения до ${maxReps} во всех рабочих подходах с текущим весом.`,
    requiresConfirmation: false
  };
}
