import { elapsedSeconds } from '@/db/workoutSafety';
import {
  Activity,
  BarChart3,
  ClipboardList,
  Dumbbell,
  History,
  Home,
  RefreshCw,
  Settings
} from 'lucide-react';
import * as React from 'react';
import { db } from '@/db/database';
import { useLiveQuery } from 'dexie-react-hooks';
import { computeTimerRemainingSeconds } from '@/hooks/useRestTimer';
import { useAppStore, type AppRoute } from '@/stores/appStore';
import { formatDurationCompact } from '@/utils/date';
import { Button } from './ui/Button';

const NAV_ITEMS: Array<{
  route: AppRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { route: '/', label: 'Главная', icon: Home },
  { route: '/program', label: 'Программа', icon: ClipboardList },
  { route: '/progress', label: 'Прогресс', icon: BarChart3 },
  { route: '/history', label: 'История', icon: History },
  { route: '/settings', label: 'Настройки', icon: Settings }
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const route = useAppStore((s) => s.route);
  const navigate = useAppStore((s) => s.navigate);
  const activeSession = useAppStore((s) => s.activeSession);
  const swNeedRefresh = useAppStore((s) => s.swNeedRefresh);
  const triggerSwUpdate = useAppStore((s) => s.triggerSwUpdate);

  const [nowMs, setNowMs] = React.useState(() => Date.now());
  const activeSets = useLiveQuery(
    async () =>
      activeSession
        ? db.exerciseSets.where('workoutSessionId').equals(activeSession.id).toArray()
        : [],
    [activeSession?.id],
    []
  );

  React.useEffect(() => {
    if (!activeSession) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeSession]);

  const showFloatingWorkoutBar = Boolean(activeSession && route !== '/workout');
  const elapsedSec = activeSession
    ? elapsedSeconds(activeSession, nowMs)
    : 0;
  const completedSetsCount = activeSets.filter((s) => s.completed && s.setType === 'working').length;
  const timerRemaining = activeSession?.activeTimer
    ? computeTimerRemainingSeconds(activeSession.activeTimer, nowMs)
    : 0;

  return (
    <div className="min-h-dvh bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {swNeedRefresh && (
        <div
          role="region"
          aria-label="Доступно обновление"
          className={`${route === '/workout' ? '' : 'sticky top-0'} z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 safe-top-bar`}
        >
          <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-2 sm:flex-nowrap sm:gap-3">
            <p className="text-xs text-[var(--text-secondary)]">
              Доступна новая версия GymTrack.
              {activeSession ? ' Завершите тренировку перед перезапуском.' : ''}
            </p>
            <Button
              size="sm"
              variant="primary"
              onClick={() => void triggerSwUpdate()}
              disabled={Boolean(activeSession)}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Обновить приложение
            </Button>
          </div>
        </div>
      )}

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-2xl px-3.5 pt-[max(1rem,env(safe-area-inset-top,0px))] main-scroll-pad"
      >
        {children}
      </main>

      {showFloatingWorkoutBar && activeSession && (
        <aside
          aria-label="Текущая тренировка"
          className="fixed inset-x-0 z-30 px-3"
          style={{
            bottom: 'calc(4.75rem + env(safe-area-inset-bottom, 0px))'
          }}
        >
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 rounded-[18px] border border-[var(--accent)]/50 bg-[var(--bg-card)] px-3.5 py-2.5 shadow-xl">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-muted)] text-[var(--accent-text)]">
                <Dumbbell className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                  {activeSession.templateSnapshot.name}
                </p>
                <p className="flex items-center gap-2 text-xs text-[var(--text-secondary)] tabular-nums">
                  <span>{activeSession.pausedAtMs ? 'Пауза · ' : ''}{formatDurationCompact(elapsedSec)}</span>
                  <span>·</span>
                  <span>{completedSetsCount} подх.</span>
                  {activeSession.activeTimer && timerRemaining > 0 && (
                    <>
                      <span>·</span>
                      <span className="font-semibold text-[var(--accent-text)]">
                        Отдых {formatDurationCompact(timerRemaining)}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>

            <Button
              size="sm"
              variant="primary"
              onClick={() => navigate('/workout')}
              className="shrink-0"
            >
              <Activity className="h-4 w-4" aria-hidden="true" />
              Вернуться
            </Button>
          </div>
        </aside>
      )}

      <nav
        aria-label="Основная навигация"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-card)]/95 backdrop-blur-md safe-bottom-nav"
      >
        <ul className="mx-auto grid max-w-2xl grid-cols-5 gap-1 pt-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isCurrent = route === item.route;
            return (
              <li key={item.route} className="min-w-0">
                <a
                  href={item.route}
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={(e) => {
                    if (
                      e.metaKey ||
                      e.ctrlKey ||
                      e.shiftKey ||
                      e.altKey ||
                      e.button !== 0
                    ) {
                      return;
                    }
                    e.preventDefault();
                    navigate(item.route);
                  }}
                  className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-medium transition-colors ${
                    isCurrent
                      ? 'bg-[var(--accent-muted)] text-[var(--accent-text)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="truncate max-w-full">{item.label}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
