import { useMass } from '@/hooks/useMass';
import * as React from 'react';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { db } from '@/db/database';
import { saveBodyMeasurement } from '@/db/repositories';
import { useAppStore } from '@/stores/appStore';
import { getLocalDateKey } from '@/utils/date';
import { parseLocalizedNumber } from '@/utils/validation';

interface BodyMeasurementModalProps {
  open: boolean;
  onClose: () => void;
}

export function BodyMeasurementModal({ open, onClose }: BodyMeasurementModalProps) {
  const mass = useMass();
  const pushToast = useAppStore((s) => s.pushToast);
  const refreshSettingsAndActive = useAppStore((s) => s.refreshSettingsAndActive);

  const [date, setDate] = React.useState(() => getLocalDateKey(new Date()));
  const [weightStr, setWeightStr] = React.useState('');
  const [sleepStr, setSleepStr] = React.useState('');
  const [wellbeing, setWellbeing] = React.useState<number | null>(4);
  const [fatigue, setFatigue] = React.useState<number | null>(2);
  const [notes, setNotes] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setDate(getLocalDateKey(new Date()));
      setError(null);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedWeight = weightStr.trim() ? mass.parse(weightStr) : null;
    const parsedSleep = sleepStr.trim() ? parseLocalizedNumber(sleepStr) : null;

    if (weightStr.trim() && (parsedWeight === null || parsedWeight < 20 || parsedWeight > 400)) {
      setError(`Укажите массу тела от ${mass.display(20)} до ${mass.label(400)}.`);
      return;
    }
    if (sleepStr.trim() && (parsedSleep === null || parsedSleep < 0 || parsedSleep > 24)) {
      setError('Укажите продолжительность сна от 0 до 24 часов.');
      return;
    }
    if (parsedWeight === null && parsedSleep === null && !notes.trim()) {
      setError('Заполните хотя бы массу тела, сон или комментарий.');
      return;
    }

    setSaving(true);
    try {
      await saveBodyMeasurement(
        {
          date,
          bodyWeight: parsedWeight,
          sleepHours: parsedSleep,
          wellbeing,
          fatigue,
          notes: notes.trim()
        },
        db
      );
      await refreshSettingsAndActive();
      pushToast({ title: 'Запись сохранена', tone: 'success' });
      setWeightStr('');
      setSleepStr('');
      setNotes('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить запись.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Вес тела и восстановление"
      description="Журнал самоконтроля. Масса тела используется только для личной аналитики."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="bm-date" className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Дата
          </label>
          <Input
            id="bm-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="bm-weight" className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Масса тела ({mass.unit})
            </label>
            <Input
              id="bm-weight"
              type="text"
              inputMode="decimal"
              placeholder="Напр. 72,5"
              value={weightStr}
              onChange={(e) => {
                setWeightStr(e.target.value);
                setError(null);
              }}
            />
          </div>
          <div>
            <label htmlFor="bm-sleep" className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Сон (часов)
            </label>
            <Input
              id="bm-sleep"
              type="text"
              inputMode="decimal"
              placeholder="Напр. 8"
              value={sleepStr}
              onChange={(e) => {
                setSleepStr(e.target.value);
                setError(null);
              }}
            />
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
            Самочувствие (1 — плохо, 5 — отлично)
          </span>
          <div className="grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map((val) => (
              <button
                key={val}
                type="button"
                aria-pressed={wellbeing === val}
                onClick={() => setWellbeing(wellbeing === val ? null : val)}
                className={`min-h-[44px] rounded-xl border text-sm font-semibold tabular-nums cursor-pointer ${
                  wellbeing === val
                    ? 'border-[var(--accent)] bg-[var(--accent-muted)] text-[var(--accent-text)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
            Уровень усталости (1 — свежий, 5 — сильная усталость)
          </span>
          <div className="grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map((val) => (
              <button
                key={val}
                type="button"
                aria-pressed={fatigue === val}
                onClick={() => setFatigue(fatigue === val ? null : val)}
                className={`min-h-[44px] rounded-xl border text-sm font-semibold tabular-nums cursor-pointer ${
                  fatigue === val
                    ? 'border-[var(--warning)] bg-[var(--warning-muted)] text-[var(--warning)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="bm-notes" className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Комментарий
          </label>
          <Textarea
            id="bm-notes"
            placeholder="Качество сна, стресс, самочувствие перед тренировкой..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        {error && (
          <p role="alert" className="text-sm font-medium text-[var(--error)]">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? 'Сохранение...' : 'Сохранить'}
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}
