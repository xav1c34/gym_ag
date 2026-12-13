import { create } from 'zustand';
import {
  checkIndexedDbAvailability,
  db,
  requestPersistentStorage,
  type StoragePersistenceResult
} from '@/db/database';
import { getActiveWorkoutSession, getSettings } from '@/db/repositories';
import { ensureDatabaseSeeded } from '@/db/seed';
import {
  clearAiConfig,
  isAiConfigured,
  loadAiConfig,
  saveAiConfig,
  type AiConfig
} from '@/services/aiConfig';
import {
  applyWaitingServiceWorkerUpdate,
  inspectAndCheckRegistrationUpdate,
  type UpdateCheckResult
} from '@/services/pwaUpdate';
import type { AppSettings, MotionPreference, ThemePreference, WorkoutSession } from '@/types';

export type AppRoute = '/' | '/program' | '/progress' | '/history' | '/settings' | '/workout';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

const VALID_ROUTES = new Set<AppRoute>([
  '/',
  '/program',
  '/progress',
  '/history',
  '/settings',
  '/workout'
]);

export function normalizeRoute(pathname: string): AppRoute {
  if (VALID_ROUTES.has(pathname as AppRoute)) {
    return pathname as AppRoute;
  }
  return '/';
}

const ROUTE_TITLES: Record<AppRoute, string> = {
  '/': 'Главная | GymTrack',
  '/program': 'Программа | GymTrack',
  '/progress': 'Прогресс | GymTrack',
  '/history': 'История | GymTrack',
  '/settings': 'Настройки | GymTrack',
  '/workout': 'Активная тренировка | GymTrack'
};

export function applyThemePreference(pref: ThemePreference): void {
  if (typeof document === 'undefined') return;
  try {
    localStorage.setItem('gymtrack-theme', pref);
  } catch {
    // Ignore storage block
  }
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const resolved = pref === 'system' ? (prefersDark ? 'dark' : 'light') : pref;

  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', pref === 'system' ? 'light dark' : resolved);
  }
  document.documentElement.dataset.theme = resolved;
  document.documentElement.dataset.themePref = pref;

  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.setAttribute('content', resolved === 'dark' ? '#09090B' : '#F4F4F5');
  }
}

export function applyMotionPreference(pref: MotionPreference): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.motion = pref;
}

interface AppState {
  initialized: boolean;
  dbError: string | null;
  storagePersistence: StoragePersistenceResult;
  settings: AppSettings | null;
  activeSession: WorkoutSession | null;
  aiConfig: AiConfig;
  hasAiEnabled: boolean;
  route: AppRoute;
  toasts: ToastMessage[];
  swNeedRefresh: boolean;
  swUpdateFn: ((reloadPage?: boolean) => Promise<void>) | null;
  swRegistration: ServiceWorkerRegistration | null;
  swCheckingUpdate: boolean;
  swLastCheckedAt: string | null;
  swLastCheckMs: number;

  initialize: () => Promise<void>;
  refreshSettingsAndActive: () => Promise<void>;
  navigate: (to: AppRoute, options?: { replace?: boolean }) => void;
  syncFromLocation: () => void;
  setActiveSession: (session: WorkoutSession | null) => void;
  setSettings: (settings: AppSettings) => void;
  setAiConfig: (next: AiConfig) => AiConfig;
  resetAiConfig: () => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  setSwUpdateAvailable: (fn: (reloadPage?: boolean) => Promise<void>) => void;
  setSwRegistration: (reg: ServiceWorkerRegistration | null) => void;
  checkForSwUpdates: (manual?: boolean) => Promise<UpdateCheckResult>;
  triggerSwUpdate: () => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => {
  const initialAi = loadAiConfig();
  return {
    initialized: false,
    dbError: null,
    storagePersistence: { supported: false, persisted: false },
    settings: null,
    activeSession: null,
    aiConfig: initialAi,
    hasAiEnabled: isAiConfigured(initialAi),
    route: typeof window !== 'undefined' ? normalizeRoute(window.location.pathname) : '/',
  toasts: [],
  swNeedRefresh: false,
  swUpdateFn: null,
  swRegistration: null,
  swCheckingUpdate: false,
  swLastCheckedAt: null,
  swLastCheckMs: 0,

  initialize: async () => {
    const availability = await checkIndexedDbAvailability();
    if (!availability.ok) {
      set({
        initialized: true,
        dbError:
          availability.error ??
          'Локальное хранилище IndexedDB недоступно. Проверьте настройки браузера и приватный режим.'
      });
      return;
    }

    try {
      await ensureDatabaseSeeded(db);
      const [settings, activeSession, persistence] = await Promise.all([
        getSettings(db),
        getActiveWorkoutSession(db),
        requestPersistentStorage()
      ]);

      applyThemePreference(settings.theme);
      applyMotionPreference(settings.reducedMotion);

      const currentRoute = normalizeRoute(window.location.pathname);
      document.title = ROUTE_TITLES[currentRoute];

      set({
        initialized: true,
        dbError: null,
        settings,
        activeSession,
        storagePersistence: persistence,
        route: currentRoute
      });
    } catch (err) {
      set({
        initialized: true,
        dbError:
          err instanceof Error
            ? `Ошибка инициализации базы данных: ${err.message}`
            : 'Ошибка инициализации локальной базы данных.'
      });
    }
  },

  refreshSettingsAndActive: async () => {
    try {
      const [settings, activeSession] = await Promise.all([
        getSettings(db),
        getActiveWorkoutSession(db)
      ]);
      applyThemePreference(settings.theme);
      applyMotionPreference(settings.reducedMotion);
      set({ settings, activeSession });
    } catch {
      // Ignore refresh errors
    }
  },

  navigate: (to, options) => {
    if (typeof window !== 'undefined') {
      if (window.location.pathname !== to) {
        if (options?.replace) {
          window.history.replaceState({}, '', to);
        } else {
          window.history.pushState({}, '', to);
        }
      }
      document.title = ROUTE_TITLES[to];
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    set({ route: to });
  },

  syncFromLocation: () => {
    if (typeof window === 'undefined') return;
    const next = normalizeRoute(window.location.pathname);
    document.title = ROUTE_TITLES[next];
    set({ route: next });
  },

  setActiveSession: (session) => set({ activeSession: session }),

  setSettings: (settings) => {
    applyThemePreference(settings.theme);
    applyMotionPreference(settings.reducedMotion);
    set({ settings });
  },

  setAiConfig: (next) => {
    const saved = saveAiConfig(next);
    set({ aiConfig: saved, hasAiEnabled: isAiConfigured(saved) });
    return saved;
  },

  resetAiConfig: () => {
    const cleared = clearAiConfig();
    set({ aiConfig: cleared, hasAiEnabled: false });
  },

  pushToast: (toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-2), { ...toast, id }]
    }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 4500);
  },

  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id)
    })),

  setSwUpdateAvailable: (fn) => set({ swNeedRefresh: true, swUpdateFn: fn }),

  setSwRegistration: (reg) => set({ swRegistration: reg }),

  checkForSwUpdates: async (manual = false) => {
    const { swRegistration, swLastCheckMs, swCheckingUpdate, pushToast } = get();
    if (swCheckingUpdate && !manual) {
      return { status: 'up-to-date', checkedAt: new Date().toISOString(), skippedThrottle: true };
    }

    if (manual) {
      set({ swCheckingUpdate: true });
    }

    const nowMs = Date.now();
    try {
      const result = await inspectAndCheckRegistrationUpdate({
        registration: swRegistration,
        force: manual,
        nowMs,
        lastCheckedMs: swLastCheckMs,
        onWaitingDetected: (reg) => {
          set({ swNeedRefresh: true, swRegistration: reg });
        }
      });

      if (!result.skippedThrottle) {
        set({
          swLastCheckedAt: result.checkedAt,
          swLastCheckMs: nowMs
        });
      }

      if (manual) {
        if (result.status === 'update-available') {
          pushToast({
            title: 'Доступна новая версия',
            description: 'Нажмите «Обновить приложение», чтобы применить обновление.',
            tone: 'info'
          });
        } else if (result.status === 'up-to-date') {
          pushToast({
            title: 'У вас актуальная версия',
            tone: 'success'
          });
        } else if (result.status === 'offline') {
          pushToast({
            title: 'Нет подключения к интернету',
            description: 'Обновление проверится автоматически, когда появится сеть.',
            tone: 'warning'
          });
        } else if (result.status === 'unsupported') {
          pushToast({
            title: 'Сервис обновлений не активен',
            description: 'Перезагрузите страницу в Safari или проверьте подключение.',
            tone: 'info'
          });
        } else {
          pushToast({
            title: 'Не удалось проверить обновления',
            description: 'Повторите попытку чуть позже при стабильной сети.',
            tone: 'warning'
          });
        }
      }

      return result;
    } finally {
      if (manual) {
        set({ swCheckingUpdate: false });
      }
    }
  },

  triggerSwUpdate: async () => {
    const { swUpdateFn, swRegistration, activeSession, pushToast } = get();
    if (activeSession?.status === 'active') {
      pushToast({
        title: 'Идёт активная тренировка',
        description: 'Обновление будет применено сразу после завершения тренировки, чтобы не потерять темп.',
        tone: 'warning'
      });
      return;
    }

    const applied = await applyWaitingServiceWorkerUpdate({
      updateFn: swUpdateFn,
      registration: swRegistration
    });

    if (!applied) {
      window.location.reload();
    }
  }
  };
});
