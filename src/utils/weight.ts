import type { ExerciseSet, WeightMode } from '@/types';
import { formatNumber } from './validation';

/**
 * Returns the physical total load moved on the machine/exercise according to weightMode.
 * - standard: entered weight
 * - plates_only: plates + platform baseWeight
 * - total_with_platform: entered total weight
 * - bodyweight_plus_added: added external load (or bodyWeight + added when bodyWeightKg provided)
 */
export function resolveTotalLoadKg(
  weight: number,
  weightMode: WeightMode,
  equipmentBaseWeight: number,
  userBodyWeightKg?: number | null
): number {
  const safeWeight = Math.max(0, weight);
  const safeBase = Math.max(0, equipmentBaseWeight);

  switch (weightMode) {
    case 'plates_only':
      return safeWeight + safeBase;
    case 'total_with_platform':
      return safeWeight;
    case 'bodyweight_plus_added':
      return userBodyWeightKg && userBodyWeightKg > 0 ? userBodyWeightKg + safeWeight : safeWeight;
    case 'standard':
    default:
      return safeWeight;
  }
}

export function getLegPressBreakdown(
  enteredWeight: number,
  weightMode: WeightMode,
  platformWeight: number
): { platesKg: number; platformKg: number; totalKg: number } {
  const safeEntered = Math.max(0, enteredWeight);
  const safePlatform = Math.max(0, platformWeight);

  if (weightMode === 'plates_only') {
    return {
      platesKg: safeEntered,
      platformKg: safePlatform,
      totalKg: safeEntered + safePlatform
    };
  }

  if (weightMode === 'total_with_platform') {
    return {
      platesKg: Math.max(0, safeEntered - safePlatform),
      platformKg: safePlatform,
      totalKg: safeEntered
    };
  }

  return {
    platesKg: safeEntered,
    platformKg: 0,
    totalKg: safeEntered
  };
}

/**
 * Converts an entered weight when toggling between plates_only and total_with_platform.
 */
export function convertLegPressWeightOnModeSwitch(
  currentWeight: number,
  fromMode: WeightMode,
  toMode: WeightMode,
  platformWeight: number
): number {
  if (fromMode === toMode) return currentWeight;
  const safePlatform = Math.max(0, platformWeight);

  if (fromMode === 'plates_only' && toMode === 'total_with_platform') {
    return currentWeight + safePlatform;
  }
  if (fromMode === 'total_with_platform' && toMode === 'plates_only') {
    return Math.max(0, currentWeight - safePlatform);
  }
  return currentWeight;
}

export function buildComparabilityKey(
  exerciseId: string,
  equipmentVariantId: string,
  weightMode: WeightMode
): string {
  return `${exerciseId}::${equipmentVariantId}::${weightMode}`;
}

export function formatSetWeightDisplay(set: Pick<ExerciseSet, 'weight' | 'weightMode' | 'equipmentBaseWeight'>): string {
  if (set.weightMode === 'plates_only') {
    const total = set.weight + set.equipmentBaseWeight;
    return `${formatNumber(set.weight)} кг блины (${formatNumber(total)} кг всего)`;
  }
  if (set.weightMode === 'total_with_platform') {
    const plates = Math.max(0, set.weight - set.equipmentBaseWeight);
    return `${formatNumber(set.weight)} кг всего (${formatNumber(plates)} кг блины)`;
  }
  if (set.weightMode === 'bodyweight_plus_added') {
    return set.weight > 0 ? `СВ + ${formatNumber(set.weight)} кг` : 'Собственный вес';
  }
  return `${formatNumber(set.weight)} кг`;
}
