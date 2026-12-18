import { useLiveQuery } from 'dexie-react-hooks';
import { getSessionSets } from '@/db/repositories';
import { AlertTriangle, CheckCircle2, Trophy } from 'lucide-react';
import * as React from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Input';
import { ModalDialog } from '@/components/ui/ModalDialog';
import type { Exercise, ExerciseSet, WorkoutSession } from '@/types';
import { formatDurationCompact } from '@/utils/date';
import { computeSessionSummaryMetrics } from '@/utils/metrics';
import { findSessionNewRecords } from '@/utils/records';
import { formatNumber } from '@/utils/validation';

interface WorkoutSummaryModalProps {
  open: boolean;
  onClose: () => void;
  session: WorkoutSession;
  sessionSets: ExerciseSet[];
  allCompletedSessions: WorkoutSession[];
  allCompletedSets: ExerciseSet[];
  exercises: Exercise[];
  elapsedSeconds: number;
  userBodyWeightKg?: number | null;
  onConfirmFinish: (params: {
    notes: string;
    subjectiveRating: number | null;
    discardIncompleteSets: boolean;
  }) => Promise<void>;
}

export function WorkoutSummaryModal({
  open,
  onClose,
  session,
  sessionSets,
  allCompletedSessions,
  allCompletedSets,
  exercises,
  elapsedSeconds,
  userBodyWeightKg,
  onConfirmFinish
}: WorkoutSummaryModalProps) {
  const [rating, setRating] = React.useState<number | null>(session.subjectiveRating ?? 4);
  const [notes, setNotes] = React.useState(session.notes ?? '');
  const [saving, setSaving] = React.useState(false);

  // Find previous analogous session (same templateId or matching name)
  const previousAnalog = React.useMemo(() => !open ? undefined : allCompletedSessions
    .filter(
      (s) =>
        s.status === 'completed' &&
        s.id !== session.id &&
        ((session.templateId && s.templateId === session.templateId) ||
          s.templateSnapshot.name === session.templateSnapshot.name)
    )
    .toSorted((a, b) => (b.completedAt ?? b.startedAt).localeCompare(a.completedAt ?? a.startedAt))[0],
    [open, allCompletedSessions, session.id, session.templateId, session.templateSnapshot.name]
  );

  // A previous workout may contain exercises absent from today's plan.
  const previousId = previousAnalog?.id;
  const previousSets = useLiveQuery(
    () => open && previousId ? getSessionSets(previousId) : undefined,
    [open, previousId]
  );
  if (!open) return null;

  const completedWorkingSets = sessionSets.filter(
    (s) => s.completed && s.setType === 'working'
  );
  const incompleteWorkingSets = sessionSets.filter(
    (s) => !s.completed && s.setType === 'working'
  );

  // Preview metrics computed strictly on completed sets
  const previewMetrics = computeSessionSummaryMetrics(
    session,
    sessionSets.filter((s) => s.completed),
    userBodyWeightKg
  );

  const prevAnalogMetrics = previousAnalog && previousSets
    ? computeSessionSummaryMetrics(previousAnalog, previousSets, userBodyWeightKg)
    : null;

  const previewSession: WorkoutSession = {
    ...session,
    status: 'completed',
    completedAt: new Date().toISOString()
  };

  const potentialNewRecords = findSessionNewRecords(
    session.id,
    [...allCompletedSessions, previewSession],
    [...allCompletedSets, ...sessionSets.filter((s) => s.completed)],
    exercises
  );

  const handleFinish = async (discardIncompleteSets: boolean) => {
    setSaving(true);
    try {
      await onConfirmFinish({
        notes: notes.trim(),
        subjectiveRating: rating,
        discardIncompleteSets
      });
    } finally {
      setSaving(false);
    }
  };

  const tonnageDiff = prevAnalogMetrics
    ? Math.round(previewMetrics.totalTonnageKg - prevAnalogMetrics.totalTonnageKg)
    : null;

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Итоги тренировки"
      description={`${session.templateSnapshot.name} · ${session.templateSnapshot.description}`}
    >
      <div className="space-y-4">
        {incompleteWorkingSets.length > 0 && (
          <div className="rounded-2xl border border-[var(--warning)]/50 bg-[var(--warning-muted)] p-3 text-xs">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[var(--text-primary)]">
                  Есть незавершённые подходы ({incompleteWorkingSets.length})
                </p>
                <p className="mt-0.5 text-[var(--text-secondary)]">
                  Вы можете вернуться и доделать их или сохранить только отмеченные галочкой подходы ({completedWorkingSets.length}).
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <div className="rounded-2xl bg-[var(--bg-secondary)] p-3">
            <span className="block text-xs text-[var(--text-secondary)]">Длительность</span>
            <strong className="mt-0.5 block text-lg font-bold tabular-nums">
              {formatDurationCompact(elapsedSeconds)}
            </strong>
          </div>
          <div className="rounded-2xl bg-[var(--bg-secondary)] p-3">
            <span className="block text-xs text-[var(--text-secondary)]">Упражнений</span>
            <strong className="mt-0.5 block text-lg font-bold tabular-nums">
              {previewMetrics.completedExercisesCount}
            </strong>
          </div>
          <div className="rounded-2xl bg-[var(--bg-secondary)] p-3">
            <span className="block text-xs text-[var(--text-secondary)]">Рабочих подходов</span>
            <strong className="mt-0.5 block text-lg font-bold tabular-nums">
              {previewMetrics.workingSetsCount}
            </strong>
          </div>
          <div className="rounded-2xl bg-[var(--bg-secondary)] p-3">
            <span className="block text-xs text-[var(--text-secondary)]">Повторений</span>
            <strong className="mt-0.5 block text-lg font-bold tabular-nums">
              {previewMetrics.totalWorkingReps}
            </strong>
          </div>
          <div className="col-span-2 rounded-2xl bg-[var(--bg-secondary)] p-3">
            <span className="block text-xs text-[var(--text-secondary)]">Суммарный тоннаж</span>
            <strong className="mt-0.5 block text-lg font-bold text-[var(--accent-text)] tabular-nums">
              {formatNumber(previewMetrics.totalTonnageKg, 0)} кг
            </strong>
            {prevAnalogMetrics && tonnageDiff !== null && (
              <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                К прошлой «{previousAnalog?.templateSnapshot.name}»:{' '}
                {tonnageDiff >= 0 ? `+${formatNumber(tonnageDiff, 0)}` : formatNumber(tonnageDiff, 0)} кг (
                {previewMetrics.workingSetsCount - prevAnalogMetrics.workingSetsCount >= 0 ? '+' : ''}
                {previewMetrics.workingSetsCount - prevAnalogMetrics.workingSetsCount} подх.)
              </span>
            )}
          </div>
        </div>

        {potentialNewRecords.length > 0 && (
          <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-muted)] p-3">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[var(--accent-text)]">
              <Trophy className="h-4 w-4" aria-hidden="true" />
              Новые личные рекорды ({potentialNewRecords.length})
            </p>
            <ul className="mt-2 space-y-1">
              {potentialNewRecords.map((rec) => (
                <li key={rec.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate text-[var(--text-primary)]">{rec.exerciseName}</span>
                  <Badge variant="accent">{rec.valueText}</Badge>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <span className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
            Оценка тренировки (1 — тяжело, 5 — отлично)
          </span>
          <div className="grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map((val) => (
              <button
                key={val}
                type="button"
                aria-pressed={rating === val}
                onClick={() => setRating(rating === val ? null : val)}
                className={`min-h-[44px] rounded-xl border text-sm font-bold tabular-nums cursor-pointer ${
                  rating === val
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
          <label htmlFor="ws-notes" className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Заметки к тренировке
          </label>
          <Textarea
            id="ws-notes"
            placeholder="Энергия, техника, что изменить в следующий раз..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Продолжить тренировку
          </Button>
          <Button
            variant="primary"
            disabled={saving || completedWorkingSets.length === 0}
            onClick={() => void handleFinish(true)}
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {incompleteWorkingSets.length > 0
              ? 'Сохранить выполненные подходы'
              : 'Сохранить и завершить'}
          </Button>
        </div>
      </div>
    </ModalDialog>
  );
}
