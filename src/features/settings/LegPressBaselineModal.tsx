import { useMass } from '@/hooks/useMass';
import * as React from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { db } from '@/db/database';
import { updateSettings } from '@/db/repositories';
import { useAppStore } from '@/stores/appStore';
import type { WeightMode } from '@/types';
import { parseLocalizedNumber } from '@/utils/validation';
import { getLegPressBreakdown } from '@/utils/weight';

interface LegPressBaselineModalProps {
  open: boolean;
  onClose: () => void;
  legPressExerciseId: string | null;
}

/**
 * Registers an optional starting baseline for Leg Press ONLY after clarifying
 * whether the user counts plates-only or plates + platform weight, without creating a fake workout.
 */
export function LegPressBaselineModal({
  open,
  onClose,
  legPressExerciseId
}: LegPressBaselineModalProps) {
  const mass = useMass();
  const settings = useAppStore((s) => s.settings);
  const setSettings = useAppStore((s) => s.setSettings);
  const pushToast = useAppStore((s) => s.pushToast);

  const defaultVariant =
    settings?.equipmentVariants.find((v) => v.exerciseKey === 'leg-press' && v.isDefault) ??
    settings?.equipmentVariants.find((v) => v.exerciseKey === 'leg-press');

  const existingBaseline = legPressExerciseId && settings
    ? Object.values(settings.exerciseBaselines).find((b) => b.exerciseId === legPressExerciseId)
    : undefined;

  const [weightMode, setWeightMode] = React.useState<WeightMode | ''>('');
  const [platformWeightStr, setPlatformWeightStr] = React.useState(
    String(mass.display(settings?.legPressBaseWeight ?? 0))
  );
  const [weightStr, setWeightStr] = React.useState(
    existingBaseline ? String(mass.display(existingBaseline.weight)) : ''
  );
  const [repsStr, setRepsStr] = React.useState(
    existingBaseline ? String(existingBaseline.reps) : '12'
  );
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open && settings) {
      setPlatformWeightStr(String(mass.display(settings.legPressBaseWeight ?? 0)));
      setWeightMode(existingBaseline?.weightMode ?? '');
      setWeightStr(existingBaseline ? String(mass.display(existingBaseline.weight)) : '');
      setRepsStr(existingBaseline ? String(existingBaseline.reps) : '12');
      setError(null);
    }
  }, [open, settings, existingBaseline]);

  const parsedPlatform = mass.parse(platformWeightStr,settings?.legPressBaseWeight) ?? -1;
  const parsedWeight = mass.parse(weightStr, existingBaseline?.weight);
  const parsedReps = parseLocalizedNumber(repsStr);

  const preview =
    weightMode && parsedWeight !== null && parsedWeight >= 0
      ? getLegPressBreakdown(parsedWeight, weightMode, parsedPlatform)
      : null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings || !legPressExerciseId) return;

    if (!weightMode) {
      setError('Сначала уточните способ учёта веса на платформе.');
      return;
    }
    if (parsedPlatform < 0 || parsedPlatform > 300) {
      setError(`Вес платформы должен быть от 0 до ${mass.label(300)}.`);
      return;
    }
    if (parsedWeight === null || parsedWeight <= 0) {
      setError('Введите положительный рабочий вес.');
      return;
    }
    if (parsedReps === null || !Number.isInteger(parsedReps) || parsedReps < 1) {
      setError('Введите целое количество повторений (от 1).');
      return;
    }
    if (weightMode === 'total_with_platform' && parsedWeight < parsedPlatform) {
      setError('Суммарный вес не может быть меньше веса пустой платформы.');
      return;
    }

    const variantId = defaultVariant?.id ?? 'leg-press-standard';
    const nextVariants = settings.equipmentVariants.map((v) =>
      v.id === variantId
        ? { ...v, baseWeight: parsedPlatform, defaultWeightMode: weightMode }
        : v
    );

    const updated = await updateSettings(
      {
        legPressBaseWeight: parsedPlatform,
        equipmentVariants: nextVariants,
        exerciseBaselines: {
          ...settings.exerciseBaselines,
          [variantId]: {
            id: variantId,
            exerciseId: legPressExerciseId,
            equipmentVariantId: variantId,
            weightMode,
            weight: parsedWeight,
            baseWeight: parsedPlatform,
            reps: parsedReps,
            recordedAt: new Date().toISOString(),
            note: 'Начальный ориентир без создания завершённой тренировки',
            clarifiedWeightMode: true
          }
        }
      },
      db
    );

    setSettings(updated);
    pushToast({
      title: 'Ориентир жима ногами сохранён',
      description: 'Он подставит начальный вес в первую тренировку, не создавая фиктивной записи в истории.',
      tone: 'success'
    });
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Ориентир жима ногами"
      description="Укажите прошлый рабочий ориентир и способ подсчёта веса. Фиктивная тренировка в истории не создаётся."
    >
      <form onSubmit={handleSave} className="space-y-4">
        <fieldset className="space-y-2">
          <legend className="text-xs font-medium text-[var(--text-secondary)]">
            1. Как именно считался вес? (обязательно уточнить)
          </legend>
          <div className="grid grid-cols-1 gap-2">
            <label
              className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm ${
                weightMode === 'plates_only'
                  ? 'border-[var(--accent)] bg-[var(--accent-muted)] text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
              }`}
            >
              <input
                type="radio"
                name="lp-mode"
                value="plates_only"
                checked={weightMode === 'plates_only'}
                onChange={() => {
                  setWeightMode('plates_only');
                  setError(null);
                }}
              />
              <div>
                <span className="font-medium text-[var(--text-primary)]">Только вес блинов</span>
                <p className="text-xs text-[var(--text-secondary)]">
                  Платформа ({mass.label(parsedPlatform)}) прибавляется автоматически в суммарную нагрузку.
                </p>
              </div>
            </label>

            <label
              className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm ${
                weightMode === 'total_with_platform'
                  ? 'border-[var(--accent)] bg-[var(--accent-muted)] text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
              }`}
            >
              <input
                type="radio"
                name="lp-mode"
                value="total_with_platform"
                checked={weightMode === 'total_with_platform'}
                onChange={() => {
                  setWeightMode('total_with_platform');
                  setError(null);
                }}
              />
              <div>
                <span className="font-medium text-[var(--text-primary)]">Суммарный вес (блины + платформа)</span>
                <p className="text-xs text-[var(--text-secondary)]">
                  Вы вводите общую массу, вес блинов рассчитывается за вычетом {mass.label(parsedPlatform)}.
                </p>
              </div>
            </label>
          </div>
        </fieldset>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label htmlFor="lp-plat" className="mb-1 block text-xs text-[var(--text-secondary)]">
              Платформа ({mass.unit})
            </label>
            <Input
              id="lp-plat"
              type="text"
              inputMode="decimal"
              value={platformWeightStr}
              onChange={(e) => setPlatformWeightStr(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="lp-weight" className="mb-1 block text-xs text-[var(--text-secondary)]">
              Вес ({mass.unit})
            </label>
            <Input
              id="lp-weight"
              type="text"
              inputMode="decimal"
              placeholder="Напр. 120"
              value={weightStr}
              onChange={(e) => {
                setWeightStr(e.target.value);
                setError(null);
              }}
            />
          </div>
          <div>
            <label htmlFor="lp-reps" className="mb-1 block text-xs text-[var(--text-secondary)]">
              Повторения
            </label>
            <Input
              id="lp-reps"
              type="text"
              inputMode="numeric"
              placeholder="12"
              value={repsStr}
              onChange={(e) => {
                setRepsStr(e.target.value);
                setError(null);
              }}
            />
          </div>
        </div>

        {preview && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2.5 text-xs">
            <p className="font-medium text-[var(--text-primary)]">
              Итоговый расчёт нагрузки:
            </p>
            <p className="mt-1 tabular-nums text-[var(--text-secondary)]">
              Блины: <strong className="text-[var(--text-primary)]">{mass.label(preview.platesKg)}</strong> · Платформа:{' '}
              <strong className="text-[var(--text-primary)]">{mass.label(preview.platformKg)}</strong> · Суммарно:{' '}
              <strong className="text-[var(--accent-text)]">{mass.label(preview.totalKg)}</strong>
            </p>
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm font-medium text-[var(--error)]">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Закрыть
          </Button>
          <Button type="submit" variant="primary">
            Сохранить ориентир
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}
