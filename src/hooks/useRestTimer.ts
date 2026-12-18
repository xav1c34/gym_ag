import * as React from 'react';
import { db } from '@/db/database';
import { saveSessionTimer } from '@/db/repositories';
import { useAppStore } from '@/stores/appStore';
import type { ActiveTimerState, WorkoutSession } from '@/types';
import { playTimerCompleteSignal, primeTimerAudio } from '@/utils/sound';

export function computeTimerRemainingSeconds(timer: ActiveTimerState | null, nowMs = Date.now()): number {
  if (!timer) return 0;
  if (timer.pausedRemainingMs !== null) {
    return Math.max(0, Math.ceil(timer.pausedRemainingMs / 1000));
  }
  if (timer.endsAtMs !== null) {
    return Math.max(0, Math.ceil((timer.endsAtMs - nowMs) / 1000));
  }
  return 0;
}

export function useRestTimer(session: WorkoutSession | null) {
  const settings = useAppStore((s) => s.settings);
  const setActiveSession = useAppStore((s) => s.setActiveSession);
  const pushToast = useAppStore((s) => s.pushToast);

  const timer = session?.activeTimer ?? null;
  const [remainingSeconds, setRemainingSeconds] = React.useState(() =>
    computeTimerRemainingSeconds(timer)
  );
  const notifiedEndMsRef = React.useRef<number | null>(null);

  const persistTimer = React.useCallback(
    async (nextTimer: ActiveTimerState | null) => {
      if (!session) return;
      const updatedSession: WorkoutSession = { ...session, activeTimer: nextTimer };
      setActiveSession(updatedSession);
      await saveSessionTimer(session.id, nextTimer, db);
    },
    [session, setActiveSession]
  );

  React.useEffect(() => {
    const syncRemaining = () => {
      if (!timer) {
        setRemainingSeconds(0);
        return;
      }
      const nowMs = Date.now();
      const secs = computeTimerRemainingSeconds(timer, nowMs);
      setRemainingSeconds(secs);

      if (
        timer.pausedRemainingMs === null &&
        timer.endsAtMs !== null &&
        nowMs >= timer.endsAtMs &&
        notifiedEndMsRef.current !== timer.endsAtMs
      ) {
        notifiedEndMsRef.current = timer.endsAtMs;
        if (settings?.soundEnabled ?? true) {
          playTimerCompleteSignal();
        }
        pushToast({
          title: 'Отдых завершён',
          description: `${timer.exerciseName} — можно переходить к следующему подходу.`,
          tone: 'success'
        });
      }
    };

    syncRemaining();

    const interval = window.setInterval(syncRemaining, 250);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncRemaining();
      }
    };
    window.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', syncRemaining);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', syncRemaining);
    };
  }, [timer, settings?.soundEnabled, pushToast]);

  const startTimer = React.useCallback(
    async (sessionExerciseId: string, exerciseName: string, seconds: number) => {
      primeTimerAudio();
      const nowMs = Date.now();
      const safeSec = Math.max(5, Math.round(seconds));
      const nextTimer: ActiveTimerState = {
        sessionExerciseId,
        exerciseName,
        targetSeconds: safeSec,
        startedAtMs: nowMs,
        endsAtMs: nowMs + safeSec * 1000,
        pausedRemainingMs: null
      };
      notifiedEndMsRef.current = null;
      await persistTimer(nextTimer);
    },
    [persistTimer]
  );

  const addSeconds = React.useCallback(
    async (deltaSeconds: number) => {
      if (!timer) return;
      primeTimerAudio();
      const nowMs = Date.now();
      if (timer.pausedRemainingMs !== null) {
        const nextPaused = Math.max(0, timer.pausedRemainingMs + deltaSeconds * 1000);
        await persistTimer({
          ...timer,
          targetSeconds: Math.max(5, timer.targetSeconds + deltaSeconds),
          pausedRemainingMs: nextPaused
        });
        return;
      }
      const baseEnd = Math.max(nowMs, timer.endsAtMs ?? nowMs);
      const nextEndsAt = baseEnd + deltaSeconds * 1000;
      notifiedEndMsRef.current = null;
      await persistTimer({
        ...timer,
        targetSeconds: Math.max(5, timer.targetSeconds + deltaSeconds),
        endsAtMs: nextEndsAt
      });
    },
    [timer, persistTimer]
  );

  const togglePause = React.useCallback(async () => {
    if (!timer) return;
    primeTimerAudio();
    const nowMs = Date.now();
    if (timer.pausedRemainingMs !== null) {
      const nextEndsAt = nowMs + timer.pausedRemainingMs;
      notifiedEndMsRef.current = null;
      await persistTimer({
        ...timer,
        endsAtMs: nextEndsAt,
        pausedRemainingMs: null
      });
    } else {
      const remMs = Math.max(0, (timer.endsAtMs ?? nowMs) - nowMs);
      await persistTimer({
        ...timer,
        endsAtMs: null,
        pausedRemainingMs: remMs
      });
    }
  }, [timer, persistTimer]);

  const skipTimer = React.useCallback(async () => {
    notifiedEndMsRef.current = null;
    await persistTimer(null);
  }, [persistTimer]);

  return {
    timer,
    remainingSeconds,
    isPaused: timer !== null && timer.pausedRemainingMs !== null,
    isFinished: Boolean(timer && remainingSeconds === 0 && timer.pausedRemainingMs === null),
    startTimer,
    addSeconds,
    togglePause,
    skipTimer
  };
}
