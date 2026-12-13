export const AUTO_UPDATE_CHECK_THROTTLE_MS = 60_000;
export const PERIODIC_UPDATE_CHECK_MS = 30 * 60_000;
const INSTALL_WAIT_TIMEOUT_MS = 12_000;

export type UpdateCheckStatus =
  | 'update-available'
  | 'up-to-date'
  | 'offline'
  | 'unsupported'
  | 'error';

export interface UpdateCheckResult {
  status: UpdateCheckStatus;
  checkedAt: string;
  skippedThrottle?: boolean;
}

export function getAppBuildTime(): string | null {
  try {
    return typeof __APP_BUILD_TIME__ === 'string' && __APP_BUILD_TIME__.length > 0
      ? __APP_BUILD_TIME__
      : null;
  } catch {
    return null;
  }
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  const displayModeStandalone = window.matchMedia?.('(display-mode: standalone)')?.matches ?? false;
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return displayModeStandalone || iosStandalone;
}

async function resolveRegistration(
  cachedReg: ServiceWorkerRegistration | null
): Promise<ServiceWorkerRegistration | null> {
  if (cachedReg) return cachedReg;
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  return (await navigator.serviceWorker.getRegistration()) ?? null;
}

function waitForInstallingWorker(
  worker: ServiceWorker,
  timeoutMs = INSTALL_WAIT_TIMEOUT_MS
): Promise<'installed' | 'redundant' | 'timeout'> {
  if (worker.state === 'installed' || worker.state === 'activated') {
    return Promise.resolve('installed');
  }
  if (worker.state === 'redundant') {
    return Promise.resolve('redundant');
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (outcome: 'installed' | 'redundant' | 'timeout') => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timerId);
      worker.removeEventListener('statechange', onStateChange);
      resolve(outcome);
    };

    const onStateChange = () => {
      if (worker.state === 'installed' || worker.state === 'activated') {
        finish('installed');
      } else if (worker.state === 'redundant') {
        finish('redundant');
      }
    };

    const timerId = window.setTimeout(() => finish('timeout'), timeoutMs);
    worker.addEventListener('statechange', onStateChange);
  });
}

function hasWaitingWorker(reg: ServiceWorkerRegistration | null): boolean {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return false;
  return Boolean(reg?.waiting && navigator.serviceWorker.controller);
}

/**
 * Checks for an updated Service Worker, including already-waiting workers left over
 * when iOS suspends and later wakes a standalone Home Screen PWA.
 */
export async function inspectAndCheckRegistrationUpdate(params: {
  registration: ServiceWorkerRegistration | null;
  force?: boolean;
  nowMs?: number;
  lastCheckedMs?: number;
  onWaitingDetected?: (reg: ServiceWorkerRegistration) => void;
}): Promise<UpdateCheckResult> {
  const nowMs = params.nowMs ?? Date.now();
  const checkedAt = new Date(nowMs).toISOString();

  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return { status: 'unsupported', checkedAt };
  }

  try {
    const reg = await resolveRegistration(params.registration);
    if (!reg) {
      return { status: 'unsupported', checkedAt };
    }

    // Immediate zero-network check for an already waiting worker
    if (hasWaitingWorker(reg)) {
      params.onWaitingDetected?.(reg);
      return { status: 'update-available', checkedAt };
    }

    const elapsed = nowMs - (params.lastCheckedMs ?? 0);
    if (!params.force && elapsed >= 0 && elapsed < AUTO_UPDATE_CHECK_THROTTLE_MS) {
      return { status: 'up-to-date', checkedAt, skippedThrottle: true };
    }

    if (navigator.onLine === false) {
      return { status: 'offline', checkedAt };
    }

    await reg.update();

    if (hasWaitingWorker(reg)) {
      params.onWaitingDetected?.(reg);
      return { status: 'update-available', checkedAt };
    }

    if (reg.installing) {
      const outcome = await waitForInstallingWorker(reg.installing);
      if (outcome === 'installed' && hasWaitingWorker(reg)) {
        params.onWaitingDetected?.(reg);
        return { status: 'update-available', checkedAt };
      }
    }

    if (hasWaitingWorker(reg)) {
      params.onWaitingDetected?.(reg);
      return { status: 'update-available', checkedAt };
    }

    return { status: 'up-to-date', checkedAt };
  } catch {
    return { status: 'error', checkedAt };
  }
}

/**
 * Activates a waiting Service Worker and reloads cleanly.
 * Uses vite-plugin-pwa's updateSW callback when present, and falls back directly
 * to SKIP_WAITING + controllerchange reload if the callback is absent.
 */
export async function applyWaitingServiceWorkerUpdate(params: {
  updateFn: ((reloadPage?: boolean) => Promise<void>) | null;
  registration: ServiceWorkerRegistration | null;
}): Promise<boolean> {
  if (params.updateFn) {
    await params.updateFn(true);
    return true;
  }

  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return false;
  }

  const reg = await resolveRegistration(params.registration);
  if (!reg?.waiting) return false;

  let reloaded = false;
  const triggerReload = () => {
    if (reloaded) return;
    reloaded = true;
    window.location.reload();
  };

  navigator.serviceWorker.addEventListener('controllerchange', triggerReload, { once: true });
  reg.waiting.postMessage({ type: 'SKIP_WAITING' });
  window.setTimeout(triggerReload, 2500);
  return true;
}

/**
 * Attaches wake/visibility/network/periodic update triggers essential for iOS Safari
 * standalone PWAs that remain suspended in memory across app switches.
 */
export function attachPwaLifecycleListeners(callbacks: {
  onWakeCheck: () => void;
}): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const handleVisibility = () => {
    if (document.visibilityState === 'visible') {
      callbacks.onWakeCheck();
    }
  };

  const handlePageShow = () => {
    callbacks.onWakeCheck();
  };

  const handleOnline = () => {
    callbacks.onWakeCheck();
  };

  const handleFocus = () => {
    if (document.visibilityState === 'visible') {
      callbacks.onWakeCheck();
    }
  };

  document.addEventListener('visibilitychange', handleVisibility);
  window.addEventListener('pageshow', handlePageShow);
  window.addEventListener('online', handleOnline);
  window.addEventListener('focus', handleFocus);

  const intervalId = window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      callbacks.onWakeCheck();
    }
  }, PERIODIC_UPDATE_CHECK_MS);

  return () => {
    document.removeEventListener('visibilitychange', handleVisibility);
    window.removeEventListener('pageshow', handlePageShow);
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('focus', handleFocus);
    window.clearInterval(intervalId);
  };
}
