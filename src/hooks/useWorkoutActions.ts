import * as React from 'react';
import { db } from '@/db/database';
import { recordAction, undoAction, type UndoEntry } from '@/db/workoutSafety';
import { useAppStore } from '@/stores/appStore';
import type { WorkoutSession, ExerciseSet } from '@/types';

export function useWorkoutActions(id?: string) {
  const [writing, setWriting] = React.useState(0);
  React.useEffect(() => {
    if (!writing) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = true; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [writing]);
  const [stack, setStack] = React.useState<UndoEntry[]>([]);
  React.useEffect(() => setStack([]), [id]);
  const showError = (error: unknown) => useAppStore.getState().pushToast({
    title: 'Не удалось сохранить изменение', tone: 'error',
    description: error instanceof Error ? error.message : 'Повторите попытку'
  });
  async function change(label: string, operation: Parameters<typeof recordAction>[2]) {
    if (!id) return;
    setWriting(n => n + 1);
    try {
      const entry = await recordAction(id, label, operation);
      if (JSON.stringify(entry.before) !== JSON.stringify(entry.after)) {
        setStack(prev => [...prev.slice(-11), entry]);
        const store = useAppStore.getState();
        if (store.activeSession?.id === id && JSON.stringify(entry.before.session) !== JSON.stringify(entry.after.session)) {
          store.setActiveSession(entry.after.session);
        }
      }
      return entry;
    } catch (e) { showError(e); } finally { setWriting(n => n - 1); }
  }
  async function undo() {
    const last = stack.at(-1);
    if (!last || last.before.session.id !== id) return;
    try {
      const restored = await undoAction(last);
      useAppStore.getState().setActiveSession(restored);
      setStack(prev => prev.slice(0, -1));
      return restored;
    } catch (e) { setStack([]); showError(e); }
  }
  const mutate = (label: string, fn: (s: WorkoutSession, sets: ExerciseSet[]) => void) =>
    change(label, async (session, sets) => {
      fn(session, sets);
      await db.workoutSessions.put(session);
    });
  return {writing, change, mutate, undo, last: stack.at(-1)};
}
