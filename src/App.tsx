import { AlertTriangle } from 'lucide-react';
import * as React from 'react';
import { AppShell } from '@/components/AppShell';
import { Card } from '@/components/ui/Card';
import { ToastRegion } from '@/components/ui/ToastRegion';
import { HistoryPage } from '@/pages/HistoryPage';
import { HomePage } from '@/pages/HomePage';
import { ProgramPage } from '@/pages/ProgramPage';
import { WorkoutPage } from '@/pages/WorkoutPage';

import { applyThemePreference, useAppStore } from '@/stores/appStore';

const SettingsPage = React.lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const ProgressPage = React.lazy(() =>
  import('@/pages/ProgressPage').then((m) => ({ default: m.ProgressPage }))
);

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="mx-auto max-w-md px-4 py-12">
          <Card className="space-y-3 border-[var(--error)]/40">
            <div className="flex items-center gap-2 text-[var(--error)]">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              <h1 className="text-base font-bold">Произошла ошибка интерфейса</h1>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {this.state.message || 'Попробуйте перезагрузить страницу. Локальные данные в IndexedDB не затронуты.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] w-full rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-contrast)] cursor-pointer"
            >
              Перезагрузить
            </button>
          </Card>
        </main>
      );
    }
    return this.props.children;
  }
}

export function App() {
  const initialized = useAppStore((s) => s.initialized);
  const dbError = useAppStore((s) => s.dbError);
  const route = useAppStore((s) => s.route);
  const settings = useAppStore((s) => s.settings);
  const initialize = useAppStore((s) => s.initialize);
  const syncFromLocation = useAppStore((s) => s.syncFromLocation);

  React.useEffect(() => {
    void initialize();
  }, [initialize]);

  React.useEffect(() => {
    const onPopState = () => syncFromLocation();
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [syncFromLocation]);

  React.useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const onChange = () => {
      if (settings?.theme === 'system') {
        applyThemePreference('system');
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [settings?.theme]);

  if (!initialized) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[var(--bg-primary)] px-4">
        <p className="text-sm text-[var(--text-secondary)]">Загрузка GymTrack...</p>
      </main>
    );
  }

  if (dbError) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md items-center px-4">
        <Card className="w-full space-y-3 border-[var(--error)]/50">
          <div className="flex items-center gap-2 text-[var(--error)]">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h1 className="text-base font-bold">Локальное хранилище недоступно</h1>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">{dbError}</p>
          <p className="text-xs text-[var(--text-secondary)]">
            На iPhone проверьте, не включён ли «Частный доступ» (Private Browsing) или блокировка данных сайтов в настройках Safari.
          </p>
        </Card>
      </main>
    );
  }

  return (
    <AppErrorBoundary>
      <ToastRegion />
      <AppShell>
        {route === '/' && <HomePage />}
        {route === '/program' && <ProgramPage />}
        {route === '/progress' && (
          <React.Suspense
            fallback={
              <div className="py-12 text-center text-xs text-[var(--text-secondary)]">
                Загрузка аналитики...
              </div>
            }
          >
            <ProgressPage />
          </React.Suspense>
        )}
        {route === '/history' && <HistoryPage />}
        {route === '/settings' && (
          <React.Suspense fallback={<p className="py-12 text-center text-xs">Загрузка настроек...</p>}>
            <SettingsPage />
          </React.Suspense>
        )}
        {route === '/workout' && <WorkoutPage />}
      </AppShell>
    </AppErrorBoundary>
  );
}

export default App;
