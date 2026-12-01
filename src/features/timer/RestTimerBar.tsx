import { Pause, Play, Plus, SkipForward, Timer } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { ActiveTimerState } from '@/types';
import { formatDurationCompact } from '@/utils/date';

interface RestTimerBarProps {
  timer: ActiveTimerState | null;
  remainingSeconds: number;
  isPaused: boolean;
  isFinished: boolean;
  onAddSeconds: (delta: number) => void;
  onTogglePause: () => void;
  onSkip: () => void;
  onManualStart: (seconds: number) => void;
  defaultRestSeconds: number;
}

export function RestTimerBar({
  timer,
  remainingSeconds,
  isPaused,
  isFinished,
  onAddSeconds,
  onTogglePause,
  onSkip,
  onManualStart,
  defaultRestSeconds
}: RestTimerBarProps) {
  if (!timer) {
    return (
      <div className="rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <Timer className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
            <span>Таймер отдыха</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {[90, 120, 180].map((sec) => (
              <Button
                key={sec}
                variant="secondary"
                size="sm"
                onClick={() => onManualStart(sec)}
                className="tabular-nums"
              >
                {formatDurationCompact(sec)}
              </Button>
            ))}
            {![90, 120, 180].includes(defaultRestSeconds) && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onManualStart(defaultRestSeconds)}
                className="tabular-nums"
              >
                {formatDurationCompact(defaultRestSeconds)}
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const progressPct =
    timer.targetSeconds > 0
      ? Math.min(100, Math.max(0, Math.round((remainingSeconds / timer.targetSeconds) * 100)))
      : 0;

  return (
    <section
      aria-label="Таймер отдыха"
      className={`rounded-[18px] border p-3.5 shadow-lg ${
        isFinished
          ? 'border-[var(--accent)] bg-[var(--accent-muted)]'
          : 'border-[var(--border-subtle)] bg-[var(--bg-card)]'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-[var(--text-secondary)]">
            {isFinished ? 'Отдых завершён' : isPaused ? 'На паузе' : 'Отдых'} · {timer.exerciseName}
          </p>
          <p
            className={`mt-0.5 text-3xl font-bold tracking-tight tabular-nums ${
              isFinished ? 'text-[var(--accent-text)]' : 'text-[var(--text-primary)]'
            }`}
            aria-live="off"
          >
            {formatDurationCompact(remainingSeconds)}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onAddSeconds(15)}
            aria-label="Добавить 15 секунд"
            className="px-2.5 tabular-nums"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            15с
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onAddSeconds(30)}
            aria-label="Добавить 30 секунд"
            className="px-2.5 tabular-nums"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            30с
          </Button>
          <Button
            variant="secondary"
            size="icon"
            onClick={onTogglePause}
            aria-label={isPaused ? 'Продолжить таймер' : 'Пауза таймера'}
          >
            {isPaused ? (
              <Play className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Pause className="h-4 w-4" aria-hidden="true" />
            )}
          </Button>
          <Button
            variant={isFinished ? 'primary' : 'ghost'}
            size="icon"
            onClick={onSkip}
            aria-label="Пропустить отдых"
          >
            <SkipForward className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]">
        <div
          className="h-full rounded-full bg-[var(--accent)]"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </section>
  );
}
