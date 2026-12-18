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
      <div className="pt-1">
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <Timer className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
            <span className="max-[420px]:sr-only">Таймер отдыха</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {[90, 120, 180].map((sec) => (
              <Button
                key={sec}
                variant="secondary"
                size="sm"
                onClick={() => onManualStart(sec)}
                className="px-2 tabular-nums"
              >
                {formatDurationCompact(sec)}
              </Button>
            ))}
            {![90, 120, 180].includes(defaultRestSeconds) && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onManualStart(defaultRestSeconds)}
                className="px-2 tabular-nums"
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
      className={`rounded-xl border px-1.5 py-1 ${
        isFinished
          ? 'border-[var(--accent)] bg-[var(--accent-muted)]'
          : 'border-[var(--border-subtle)] bg-[var(--bg-card)]'
      }`}
    >
      <div className="flex items-center justify-between gap-1">
        <div className="min-w-0 flex-1">
          <p className="truncate text-nowrap text-xs font-medium text-[var(--text-secondary)]">
            {isFinished ? 'Готово' : isPaused ? 'На паузе' : 'Отдых'}<span className="max-[400px]:hidden"> · {timer.exerciseName}</span>
          </p>
          <p
            className={`text-xl font-bold tracking-tight tabular-nums ${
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
            className="gap-0.5 px-1 tabular-nums"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            15с
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onAddSeconds(30)}
            aria-label="Добавить 30 секунд"
            className="gap-0.5 px-1 tabular-nums"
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

      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]">
        <div
          className="h-full rounded-full bg-[var(--accent)]"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </section>
  );
}
