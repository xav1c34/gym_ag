import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AUTO_UPDATE_CHECK_THROTTLE_MS,
  applyWaitingServiceWorkerUpdate,
  attachPwaLifecycleListeners,
  inspectAndCheckRegistrationUpdate
} from '@/services/pwaUpdate';

function setNavigatorOnline(online: boolean) {
  Object.defineProperty(navigator, 'onLine', {
    configurable: true,
    value: online
  });
}

describe('iOS standalone PWA update coordinator', () => {
  const originalServiceWorker = navigator.serviceWorker;

  beforeEach(() => {
    setNavigatorOnline(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: originalServiceWorker
    });
    setNavigatorOnline(true);
  });

  it('detects already-waiting Service Worker immediately even when throttled or offline', async () => {
    const waitingWorker = { state: 'installed', postMessage: vi.fn() } as unknown as ServiceWorker;
    const reg = {
      waiting: waitingWorker,
      installing: null,
      update: vi.fn().mockResolvedValue(undefined)
    } as unknown as ServiceWorkerRegistration;

    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        controller: {} as ServiceWorker,
        getRegistration: vi.fn().mockResolvedValue(reg),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn()
      }
    });

    setNavigatorOnline(false);
    const onWaitingDetected = vi.fn();

    const result = await inspectAndCheckRegistrationUpdate({
      registration: reg,
      force: false,
      nowMs: 10_000,
      lastCheckedMs: 5_000,
      onWaitingDetected
    });

    expect(result.status).toBe('update-available');
    expect(onWaitingDetected).toHaveBeenCalledWith(reg);
    expect(reg.update).not.toHaveBeenCalled();
  });

  it('throttles auto checks within throttle interval unless forced manually', async () => {
    const reg = {
      waiting: null,
      installing: null,
      update: vi.fn().mockResolvedValue(undefined)
    } as unknown as ServiceWorkerRegistration;

    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        controller: {} as ServiceWorker,
        getRegistration: vi.fn().mockResolvedValue(reg),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn()
      }
    });

    const throttled = await inspectAndCheckRegistrationUpdate({
      registration: reg,
      force: false,
      nowMs: 100_000,
      lastCheckedMs: 100_000 - AUTO_UPDATE_CHECK_THROTTLE_MS + 1_000
    });
    expect(throttled.skippedThrottle).toBe(true);
    expect(reg.update).not.toHaveBeenCalled();

    const forced = await inspectAndCheckRegistrationUpdate({
      registration: reg,
      force: true,
      nowMs: 100_000,
      lastCheckedMs: 100_000 - AUTO_UPDATE_CHECK_THROTTLE_MS + 1_000
    });
    expect(forced.skippedThrottle).toBeUndefined();
    expect(forced.status).toBe('up-to-date');
    expect(reg.update).toHaveBeenCalledTimes(1);
  });

  it('tracks newly discovered installing worker until installed and waiting', async () => {
    const listeners = new Map<string, () => void>();
    const newWorker = {
      state: 'installing',
      addEventListener: vi.fn((ev: string, cb: () => void) => {
        listeners.set(ev, cb);
      }),
      removeEventListener: vi.fn((ev: string) => {
        listeners.delete(ev);
      })
    } as unknown as ServiceWorker;

    const reg = {
      waiting: null as ServiceWorker | null,
      installing: null as ServiceWorker | null,
      update: vi.fn().mockImplementation(async () => {
        (reg as { installing: ServiceWorker | null }).installing = newWorker;
        setTimeout(() => {
          (newWorker as { state: string }).state = 'installed';
          (reg as { waiting: ServiceWorker | null }).waiting = newWorker;
          listeners.get('statechange')?.();
        }, 5);
      })
    } as unknown as ServiceWorkerRegistration;

    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        controller: {} as ServiceWorker,
        getRegistration: vi.fn().mockResolvedValue(reg),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn()
      }
    });

    const onWaitingDetected = vi.fn();
    const res = await inspectAndCheckRegistrationUpdate({
      registration: reg,
      force: true,
      onWaitingDetected
    });

    expect(res.status).toBe('update-available');
    expect(onWaitingDetected).toHaveBeenCalledWith(reg);
  });

  it('applies waiting SW update via updateFn or direct SKIP_WAITING fallback', async () => {
    const updateFn = vi.fn().mockResolvedValue(undefined);
    const usedFn = await applyWaitingServiceWorkerUpdate({
      updateFn,
      registration: null
    });
    expect(usedFn).toBe(true);
    expect(updateFn).toHaveBeenCalledWith(true);

    const postMessage = vi.fn();
    const addEventListener = vi.fn();
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        controller: {} as ServiceWorker,
        getRegistration: vi.fn(),
        addEventListener,
        removeEventListener: vi.fn()
      }
    });

    const reg = {
      waiting: { postMessage } as unknown as ServiceWorker
    } as unknown as ServiceWorkerRegistration;

    const usedFallback = await applyWaitingServiceWorkerUpdate({
      updateFn: null,
      registration: reg
    });
    expect(usedFallback).toBe(true);
    expect(addEventListener).toHaveBeenCalledWith('controllerchange', expect.any(Function), {
      once: true
    });
    expect(postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
  });

  it('fires wake update checks on visibilitychange, pageshow, and online events', () => {
    const onWakeCheck = vi.fn();
    const cleanup = attachPwaLifecycleListeners({ onWakeCheck });

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'hidden'
    });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(onWakeCheck).toHaveBeenCalledTimes(0);

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible'
    });
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('pageshow'));
    window.dispatchEvent(new Event('online'));

    expect(onWakeCheck).toHaveBeenCalledTimes(3);
    cleanup();

    window.dispatchEvent(new Event('online'));
    expect(onWakeCheck).toHaveBeenCalledTimes(3);
  });
});
