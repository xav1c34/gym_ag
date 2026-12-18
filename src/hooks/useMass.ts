import { useAppStore } from '@/stores/appStore';
import { formatNumber, parseLocalizedNumber } from '@/utils/validation';

// Persistence, comparisons and exports always use kilograms.
export function massUnits(pounds: boolean) {
  const unit = pounds ? 'lb' : 'кг';
  const display = (kg: number) => pounds ? Number((kg / 0.45359237).toFixed(2)) : kg;
  const kg = (n: number) => pounds ? Number((n * 0.45359237).toFixed(8)) : n;
  const parse = (raw: string, original?: number) => {
    const n = parseLocalizedNumber(raw);
    if (n === null) return null;
    return original !== undefined && n === display(original) ? original : kg(n);
  };
  const label = (n: number, precision = 2) => formatNumber(display(n), precision) + ' ' + unit;
  return { unit, display, kg, parse, label };
}
const metric = massUnits(false);
const imperial = massUnits(true);
export function useMass() {
  return useAppStore(s => s.settings?.preferredWeightUnit === 'lb' ? imperial : metric);
}
