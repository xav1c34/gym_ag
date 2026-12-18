import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Dumbbell, ListOrdered, Plus, Trash2 } from 'lucide-react';
import * as React from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { ExercisePickerContent } from '@/components/ExercisePickerContent';
import { ExerciseFormModal } from '@/features/program/ExerciseFormModal';
import { useMass } from '@/hooks/useMass';
import { elapsedSeconds as getElapsed, rememberFinish, toggleWorkoutPause } from '@/db/workoutSafety';
import { useWorkoutActions } from '@/hooks/useWorkoutActions';
import { primeTimerAudio } from '@/utils/sound';
import { orderSets, reorder, restAfterSet } from '@/utils/workout';
import { db } from '@/db/database';
import {
  addExerciseToActiveSession,
  addSetToSessionExercise,
  cancelWorkoutSession,
  completeWorkoutSession,
  getSessionSets,
  removeSetById,
  replaceExerciseInSession,
  updateExerciseSet,
  updateSessionLegPressOrVariantSetup
} from '@/db/repositories';
import { ExerciseOrderMenu } from '@/features/workout/ExerciseOrderMenu';
import { RestTimerBar } from '@/features/timer/RestTimerBar';
import { ActiveExerciseCard } from '@/features/workout/ActiveExerciseCard';
import { WorkoutSummaryModal } from '@/features/workout/WorkoutSummaryModal';
import { useRestTimer } from '@/hooks/useRestTimer';
import { useAppStore } from '@/stores/appStore';
import type { Exercise, ExerciseSet, SessionExerciseSnapshot, SetType } from '@/types';
import { formatDurationCompact } from '@/utils/date';
import { computeActiveSessionProgress } from '@/utils/metrics';
import { detectExercisePlateau } from '@/utils/plateau';
import { evaluateDoubleProgression } from '@/utils/progression';
import { computePersonalRecords, detectNewSetPersonalRecords } from '@/utils/records';
import { buildComparabilityKey } from '@/utils/weight';

function readPreference(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function savePreference(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* The workout itself lives in IndexedDB. */ }
}

export function WorkoutPage() {
  const activeSession = useAppStore((s) => s.activeSession);
  const settings = useAppStore((s) => s.settings);
  const setActiveSession = useAppStore((s) => s.setActiveSession);
  const refreshSettingsAndActive = useAppStore((s) => s.refreshSettingsAndActive);
  const navigate = useAppStore((s) => s.navigate);
  const pushToast = useAppStore((s) => s.pushToast);

  const [nowMs, setNowMs] = React.useState(() => Date.now());
  const [showOrder, setShowOrder] = React.useState(false);
  const [showSummary, setShowSummary] = React.useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = React.useState(false);
  const [showAddExerciseModal, setShowAddExerciseModal] = React.useState(false);
  const [addExerciseSearch, setAddExerciseSearch] = React.useState('');
  const [showCustomExerciseForm, setShowCustomExerciseForm] = React.useState(false);
  const [customExerciseInitialName, setCustomExerciseInitialName] = React.useState('');

  const exercises = useLiveQuery(() => db.exercises.toArray(), [], []);
  const allCompletedSessions = useLiveQuery(
    () => db.workoutSessions.where('status').equals('completed').toArray(),
    [],
    []
  );
  const sessionId = activeSession?.id;
  const mass = useMass();
  const { writing, change, mutate, undo, last } = useWorkoutActions(sessionId);
  const [focus, setFocus] = React.useState(() => readPreference('gymtrack.focus') === '1');
  const [cursor, setCursor] = React.useState(() => readPreference('gymtrack.cursor.' + sessionId) ?? '');
  React.useEffect(() => {
    if (sessionId) setCursor(readPreference('gymtrack.cursor.' + sessionId) ?? '');
  }, [sessionId]);
  const [expanded, setExpanded] = React.useState<string[]>([]);
  const touch = React.useRef<{x:number;y:number} | null>(null);
  const [busyEx, setBusyEx] = React.useState<string>();
  const [replacement, setReplacement] = React.useState<{ id: string; exercise: Exercise; weight?: number }>();
  const notified = React.useRef(new Set<number>());
  React.useEffect(() => {
    if (!activeSession || activeSession.pausedAtMs) return;
    for (const ex of activeSession.templateSnapshot.exercises) {
      if (ex.deferred && ex.remindAtMs && nowMs >= ex.remindAtMs && !notified.current.has(ex.remindAtMs)) {
        notified.current.add(ex.remindAtMs);
        pushToast({ title: ex.exerciseName, description: 'Проверь, освободился ли тренажёр', tone: 'info' });
      }
    }
  }, [activeSession, nowMs, pushToast]);
  const sessionSets = useLiveQuery(
    () => sessionId ? getSessionSets(sessionId) : [],
    [sessionId],
    []
  );
  const snapshots = activeSession?.templateSnapshot.exercises;
  const exerciseIds = React.useMemo(
    () => [...new Set(snapshots?.map(s => s.exerciseId))],
    [snapshots]
  );
  const completedHistoricalSets = useLiveQuery(async () => {
    if (!exerciseIds.length || !allCompletedSessions.length) return [];
    const completedIds = new Set(allCompletedSessions.map(s => s.id));
    return db.exerciseSets.where('exerciseId').anyOf(exerciseIds)
      .filter(s => completedIds.has(s.workoutSessionId)).toArray();
  }, [exerciseIds, allCompletedSessions], []);

  // Group once per history change, independently of the rest timer.
  const historyByKey = React.useMemo(() => {
    const grouped = new Map<string, Map<string, ExerciseSet[]>>();
    for (const set of completedHistoricalSets) {
      if (!set.completed || set.setType !== 'working') continue;
      const key = buildComparabilityKey(set.exerciseId, set.equipmentVariantId, set.weightMode);
      const bySession = grouped.get(key) ?? new Map<string, ExerciseSet[]>();
      const sets = bySession.get(set.workoutSessionId) ?? [];
      sets.push(set);
      bySession.set(set.workoutSessionId, sets);
      grouped.set(key, bySession);
    }
    const ordered = allCompletedSessions.toSorted((a, b) =>
      (b.completedAt ?? b.startedAt).localeCompare(a.completedAt ?? a.startedAt));
    const history = new Map<string, ExerciseSet[][]>();
    for (const [key, bySession] of grouped) {
      const entries: ExerciseSet[][] = [];
      for (const session of ordered) {
        const sets = bySession.get(session.id);
        if (sets) entries.push(sets.sort((a, b) => a.setNumber - b.setNumber));
      }
      history.set(key, entries);
    }
    return history;
  }, [allCompletedSessions, completedHistoricalSets]);

  const recordsMap = React.useMemo(
    () => computePersonalRecords(allCompletedSessions, completedHistoricalSets, exercises),
    [allCompletedSessions, completedHistoricalSets, exercises]
  );

  React.useEffect(() => {
    if (!activeSession) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeSession]);

  const recommendations = React.useMemo(() => {
    return new Map((snapshots ?? []).map(snap => {
      const compKey = buildComparabilityKey(
        snap.exerciseId,
        snap.equipmentVariantId,
        snap.weightMode
      );

      const historySessionsSets = historyByKey.get(compKey) ?? [];
      const lastSessionSets = historySessionsSets[0] ?? [];
      const olderSessionsSets = historySessionsSets.slice(1);

      const previous = allCompletedSessions.find(s => s.id === lastSessionSets[0]?.workoutSessionId);
      const priorPlan = previous?.templateSnapshot.exercises.find(ex => ex.id === lastSessionSets[0]?.sessionExerciseId);
      const progression = evaluateDoubleProgression({
        targetRepRange: { min: snap.minReps, max: snap.maxReps },
        weightIncrement: snap.weightIncrement || 2.5,
        equipment: snap.equipment,
        weightMode: snap.weightMode,
        lastSessionWorkingSets: lastSessionSets,
        previousComparableSessions: olderSessionsSets,
        label: mass.label,
        plannedSets: Math.max(snap.targetSets, priorPlan?.targetSets ?? 0),
        targetRir: snap.targetRir,
        unilateral: snap.unilateral
      });

      const plateau = detectExercisePlateau({
        exerciseId: snap.exerciseId,
        equipmentVariantId: snap.equipmentVariantId,
        weightMode: snap.weightMode,
        sessions: allCompletedSessions,
        sets: completedHistoricalSets
      });
      return [snap.id, { compKey, lastSessionSets, progression, plateau }] as const;
    }));
  }, [snapshots, historyByKey, allCompletedSessions, completedHistoricalSets, mass]);

  const restTimer = useRestTimer(activeSession, next =>
    mutate('Таймер отдыха', s => { if (!s.pausedAtMs) s.activeTimer = next; }));

  // Restore only an empty field's unintended scroll, never a keyboard resize or focus change.
  React.useEffect(() => {
    const preservePosition = (event: InputEvent) => {
      const field = event.target;
      if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) ||
          !field.closest('.workout-screen') || field.closest('dialog') ||
          !event.inputType?.startsWith('delete')) return;
      const top = window.scrollY;
      const height = window.visualViewport?.height;
      requestAnimationFrame(() => {
        if (field === document.activeElement && !field.value &&
            height === window.visualViewport?.height && Math.abs(window.scrollY - top) > 1) {
          window.scrollTo({ top, behavior: 'instant' });
        }
      });
    };
    document.addEventListener('beforeinput', preservePosition);
    return () => document.removeEventListener('beforeinput', preservePosition);
  }, []);

  if (!activeSession) {
    return (
      <div className="space-y-4 py-6">
        <h1 className="text-xl font-bold">Активная тренировка</h1>
        <Card className="text-center py-8 space-y-3">
          <Dumbbell className="mx-auto h-10 w-10 text-[var(--text-secondary)]" aria-hidden="true" />
          <p className="text-sm text-[var(--text-secondary)]">
            Сейчас нет запущенной тренировки. Выберите день программы или запустите свободную тренировку на главном экране.
          </p>
          <Button variant="primary" onClick={() => navigate('/')}>
            Перейти на главную
          </Button>
        </Card>
      </div>
    );
  }

  const elapsedSeconds = getElapsed(activeSession, nowMs);
  const orderedExercises = activeSession.templateSnapshot.exercises.toSorted(
    (a, b) => a.order - b.order
  );
  const progress = computeActiveSessionProgress(orderedExercises, sessionSets);
  const exerciseMap = new Map(exercises.map((e) => [e.id, e]));

  const paused = !!activeSession.pausedAtMs;
  const groups = new Map(orderedExercises.map(ex => [ex.id, orderSets(sessionSets.filter(s => s.sessionExerciseId === ex.id))]));
  const counts = new Map(orderedExercises.map(ex => {
    const rows = groups.get(ex.id)!.filter(s => s.setType === 'working');
    return [ex.id, rows.filter(s => s.completed).length + '/' + rows.length];
  }));
  const queue = orderedExercises.filter(ex => !ex.skipped).toSorted((a,b) => Number(!!a.deferred) - Number(!!b.deferred));
  const rows = queue.flatMap(ex => groups.get(ex.id)!);
  const current = rows.find(s => s.id === cursor) ?? rows.find(s => !s.completed) ?? rows.at(-1);
  const index = rows.findIndex(s => s.id === current?.id);
  const deferred = queue.filter(ex => ex.deferred && groups.get(ex.id)!.some(s => !s.completed));
  const point = (id = '') => {
    setCursor(id);
    savePreference('gymtrack.cursor.' + sessionId, id);
  };
  const jump = (id: string) => {
    const sets = groups.get(id) ?? [];
    point((sets.find(s => !s.completed) ?? sets[0])?.id);
    setExpanded(prev => [...prev, id]);
    requestAnimationFrame(() => {
      if (focus) window.scrollTo(0,0);
      else document.getElementById('exercise-' + id)?.scrollIntoView({block:'start'});
    });
  };
  const handleToggleSetComplete = async (item: ExerciseSet, snap: SessionExerciseSnapshot) => {
    if (paused) return;
    primeTimerAudio();
    const entry = await change('Отметка подхода', async (s, sets) => {
      const row = sets.find(r => r.id === item.id);
      if (!row || row.completed !== item.completed || s.pausedAtMs) return;
      if (!row.completed && row.reps < 1) throw new Error('Укажите число повторений');
      const now = Date.now();
      await updateExerciseSet(row.id, { completed: !row.completed, completedAt: row.completed ? null : new Date(now).toISOString() });
      const ex = s.templateSnapshot.exercises.find(e => e.id === snap.id)!;
      ex.deferred = false;
      delete ex.remindAtMs;
      if (!row.completed && (settings?.autoStartTimer ?? true)) {
        const sec = restAfterSet(row, ex, sets, settings?.sideRest);
        s.activeTimer = sec ? {
          sessionExerciseId: ex.id, exerciseName: ex.exerciseName, targetSeconds: sec,
          startedAtMs: now, endsAtMs: now + sec * 1000, pausedRemainingMs: null
        } : null;
      } else if (row.completed && s.activeTimer?.sessionExerciseId === snap.id) s.activeTimer = null;
      await db.workoutSessions.put(s);
    });
    const candidate = entry?.after.sets.find(s => s.id === item.id);
    if (!candidate?.completed) return;
    const pending = rows.filter(r => !r.completed && r.id !== item.id);
    const next = pending.find(r => r.sessionExerciseId === snap.id) ??
      pending.find(r => rows.indexOf(r) > rows.indexOf(item)) ?? pending[0];
    point(next?.id ?? item.id);
    if (focus) window.scrollTo(0,0);
    setExpanded(prev => prev.filter(id => id !== snap.id));
    const pr = detectNewSetPersonalRecords({candidateSet: candidate, label:mass.label,
      priorComparableSets: [...completedHistoricalSets, ...entry!.before.sets]})[0];
    if (pr) pushToast({title: 'Личный рекорд · ' + snap.exerciseName, description: pr.message, tone: 'success'});
  };
  const saveOrder = async (ids: string[]) => {
    if (!await mutate('Порядок упражнений', s => reorder(s, ids))) throw new Error();
    point();
  };
  const handleUpdateSnapshotField = (id: string, updater: (ex: SessionExerciseSnapshot) => SessionExerciseSnapshot) =>
    mutate('Параметры упражнения', s => {
      s.templateSnapshot.exercises = s.templateSnapshot.exercises.map(e => e.id === id ? updater(e) : e);
    });
  const defer = async (id: string, action: 'later' | 'end' | 'remind' | 'return') => {
    await mutate('Очередь упражнений', s => {
      const ex = s.templateSnapshot.exercises.find(e => e.id === id)!;
      ex.deferred = action !== 'return';
      ex.remindAtMs = action === 'remind' ? Date.now() + 600000 : undefined;
      if (action === 'end') reorder(s, [...orderedExercises.map(e => e.id).filter(key => key !== id), id]);
    });
    setBusyEx(undefined);
    const pos = queue.findIndex(e => e.id === id);
    const next = [...queue.slice(pos+1), ...queue.slice(0,pos)].find(e =>
      e.id !== id && !e.deferred && groups.get(e.id)?.some(r => !r.completed));
    if (action === 'return') jump(id);
    else if (next) jump(next.id);
    else point();
  };
  const replace = async (request: NonNullable<typeof replacement>, mode: 'remaining' | 'append' | 'replace') => {
    const result = await change('Замена упражнения', () => replaceExerciseInSession({
      sessionId: activeSession.id, sessionExerciseId: request.id, newExercise: request.exercise,
      suggestedWeight: request.weight, mode
    }));
    if (result) {
      setReplacement(undefined);
      const added = result.after.session.templateSnapshot.exercises.find(e => !groups.has(e.id));
      point(result.after.sets.find(r => r.sessionExerciseId === (added?.id ?? request.id) && r.setNumber === 1 && r.side !== 'right')?.id);
    }
  };
  const finish = () => {
    if (!deferred.length || window.confirm('Остались отложенные упражнения: ' +
      deferred.map(e => e.exerciseName).join(', ') + '. Перейти к итогам?')) setShowSummary(true);
  };
  return (
    <div className={focus ? 'workout-screen workout-focus space-y-1' : 'workout-screen space-y-4'}>
      {/* Sticky session header */}
      <header className="sticky top-0 z-30 -mx-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/95 px-3.5 pb-1 pt-[max(0.25rem,env(safe-area-inset-top,0px))] backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <Button size="icon" variant="secondary" aria-label="Порядок упражнений"
            disabled={!orderedExercises.length || paused} onClick={() => setShowOrder(true)}>
            <ListOrdered className="size-5" aria-hidden="true" />
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-bold text-[var(--text-primary)]">
              {activeSession.templateSnapshot.name}
            </h1>
            <p className="whitespace-nowrap text-[11px] text-[var(--text-secondary)] tabular-nums">
              {writing ? 'Сохранение…' : <>{formatDurationCompact(elapsedSeconds)} · Подх. {progress.completedWorkingSlots}/{progress.totalWorkingSlots}</>}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Отменить тренировку"
              onClick={() => setShowCancelConfirm(true)}
            >
              <Trash2 className="h-4 w-4 text-[var(--error)]" aria-hidden="true" />
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={paused}
              aria-label="Завершить"
              className="max-[400px]:px-0"
              onClick={finish}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span className="max-[400px]:hidden">Завершить</span>
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-[var(--bg-secondary)]">
            <div
              className="h-full rounded-full bg-[var(--accent)]"
              style={{ width: `${progress.percentage}%` }}
            />
          </div>
          <span className="text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
            {progress.percentage}%
          </span>
        </div>
        <div className="flex items-center justify-between gap-1">
          <Button size="sm" variant="secondary" disabled={paused || (!focus && !rows.length)}
            aria-label={focus ? 'Весь список' : 'Фокус'}
            onClick={() => {
              savePreference('gymtrack.focus', focus ? '0' : '1');
              setFocus(!focus);
              if (!focus) window.scrollTo(0,0);
              else if (current) {
                setExpanded(prev => [...prev, current.sessionExerciseId]);
                requestAnimationFrame(() => document.getElementById('exercise-' + current.sessionExerciseId)?.scrollIntoView());
              }
            }}>{focus ? 'Весь список' : 'Фокус'}</Button>
          <Button size="sm" variant="ghost" className="px-1" disabled={!last || paused || !!writing}
            aria-label={'Отменить действие' + (last ? ' · ' + last.label : '')}
            onClick={async () => {
              const restored = await undo();
              if (restored) {
                point();
                pushToast({title: 'Отменено · ' + last?.label, tone: 'info'});
              }
            }}>↶ Отмена</Button>
          <Button size="sm" variant="secondary" className="px-2"
            onClick={() => void mutate('Пауза', s => toggleWorkoutPause(s))}>
            {paused ? 'Продолжить' : 'Пауза'}
          </Button>
        </div>
        {!paused && <RestTimerBar
          timer={restTimer.timer}
          remainingSeconds={restTimer.remainingSeconds}
          isPaused={restTimer.isPaused}
          isFinished={restTimer.isFinished}
          onAddSeconds={(delta) => void restTimer.addSeconds(delta)}
          onTogglePause={() => void restTimer.togglePause()}
          onSkip={() => void restTimer.skipTimer()}
          defaultRestSeconds={settings?.defaultRestTime ?? 120}
          onManualStart={(sec) => {
            const firstUnfinished = queue.find(e => e.id === current?.sessionExerciseId) ?? queue[0];
            void restTimer.startTimer(
              firstUnfinished?.id ?? 'manual',
              firstUnfinished?.exerciseName ?? 'Отдых',
              sec
            );
          }}
        />}
      </header>

      {paused && <Card className="py-8 text-center">
        <h2 className="font-bold">Тренировка на паузе</h2>
        <p className="text-sm">Время тренировки и отдыха остановлено.</p>
      </Card>}
      {!paused && <>
      {showOrder && (
        <ExerciseOrderMenu exercises={orderedExercises} counts={counts}
          onJump={id => {
            if (orderedExercises.find(e => e.id === id)?.skipped) {
              setFocus(false);
              savePreference('gymtrack.focus','0');
            }
            jump(id);
          }} onSave={saveOrder} onClose={() => setShowOrder(false)} />
      )}

      <ModalDialog open={!!busyEx} onClose={() => setBusyEx(undefined)} title="Тренажёр занят">
        {busyEx && <div className="grid gap-2">
          <Button onClick={() => void defer(busyEx,'later')}>Перейти к следующему</Button>
          <Button variant="secondary" onClick={() => void defer(busyEx,'end')}>Перенести в конец</Button>
          <Button variant="secondary" onClick={() => void defer(busyEx,'remind')}>Напомнить через 10 минут</Button>
          <p className="text-xs">Напоминание появится на экране тренировки, когда приложение открыто.</p>
          <Button variant="ghost" onClick={() => {
            setBusyEx(undefined);
            document.getElementById('replace-' + busyEx)?.click();
          }}>Подобрать замену</Button>
        </div>}
      </ModalDialog>
      <ModalDialog open={!!replacement} onClose={() => setReplacement(undefined)} title="Уже есть выполненные подходы">
        {replacement && <div className="grid gap-2">
          <p>Замена · {replacement.exercise.name}</p>
          <Button disabled={!groups.get(replacement.id)?.some(r => !r.completed && r.setType === 'working')}
            onClick={() => void replace(replacement,'remaining')}>Заменить оставшиеся подходы</Button>
          <Button variant="secondary" onClick={() => void replace(replacement,'append')}>Добавить следом</Button>
          <Button variant="secondary" onClick={() => {setReplacement(undefined); void defer(replacement.id,'end');}}>Отложить исходное упражнение</Button>
          <Button variant="destructive" onClick={() => {
            if (window.confirm('Удалить все подходы исходного упражнения, включая выполненные?')) void replace(replacement,'replace');
          }}>Заменить с удалением результатов</Button>
        </div>}
      </ModalDialog>
      {focus && current && <div className="focus-nav flex items-center justify-between gap-2">
        <Button size="sm" variant="secondary" disabled={index <= 0} onClick={() => point(rows[index-1]?.id)}>Назад</Button>
        <span className="text-xs">Подход {index+1} из {rows.length}</span>
        <Button size="sm" variant="secondary" disabled={index >= rows.length-1} onClick={() => point(rows[index+1]?.id)}>Дальше</Button>
      </div>}
      {focus && !current && <Button onClick={() => setFocus(false)}>К списку упражнений</Button>}
      {/* Exercise cards */}
      <div className="workout-cards space-y-3">
        {orderedExercises.map((snap) => {
          const exSets = groups.get(snap.id)!;
          if (focus && current?.sessionExerciseId !== snap.id) return null;
          const collapsed = !focus && !expanded.includes(snap.id) && !snap.skipped &&
            (snap.deferred || (exSets.length > 0 && exSets.every(r => r.completed)));
          if (collapsed) return <Button key={snap.id} id={'exercise-' + snap.id} variant="secondary"
            className="w-full justify-between py-3 text-left" onClick={() => snap.deferred ? void defer(snap.id, 'return') : jump(snap.id)}>
            <span>{snap.exerciseName}</span>
            <span className="shrink-0 text-xs">{snap.deferred ? 'Занято · Вернуть' : '✓ ' + counts.get(snap.id)}</span>
          </Button>;
          const { lastSessionSets, progression, plateau, compKey } = recommendations.get(snap.id)!;

          const matchingVariants = (settings?.equipmentVariants ?? []).filter(
            (v) => v.exerciseKey === 'leg-press' || snap.equipment === 'leg_press'
          );

          return (
            <div key={snap.id} id={'exercise-' + snap.id}
              onTouchStart={e => {
                const t = e.touches[0];
                touch.current = focus && t && !(e.target as Element).closest('input,button,select,textarea,dialog')
                  ? {x:t.clientX,y:t.clientY} : null;
              }}
              onTouchEnd={e => {
                const t = e.changedTouches[0];
                if (!touch.current || !t) return;
                const dx = t.clientX - touch.current.x;
                if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(t.clientY - touch.current.y)*2) {
                  const dest = queue[queue.indexOf(snap) + (dx < 0 ? 1 : -1)];
                  if (dest) jump(dest.id);
                }
                touch.current = null;
              }}>
            <ActiveExerciseCard
              focusedId={focus ? current?.id : undefined}
              onBusy={() => snap.deferred ? void defer(snap.id, 'return') : setBusyEx(snap.id)}
              exerciseSnapshot={snap}
              libraryExercise={exerciseMap.get(snap.exerciseId)}
              allExercises={exercises}
              sets={exSets}
              previousSets={lastSessionSets}
              loadCompletedSets={() => db.exerciseSets.where('workoutSessionId')
                .anyOf(allCompletedSessions.map(s => s.id)).toArray()}
              activeExerciseIds={orderedExercises.map((e) => e.exerciseId)}
              anthropometryNotes={settings?.userProfile.anthropometryNotes}
              progression={progression}
              plateau={plateau}
              recordSummary={recordsMap.get(compKey)}
              equipmentVariants={matchingVariants}
              onToggleSkip={() =>
                void handleUpdateSnapshotField(snap.id, (cur) => ({
                  ...cur,
                  deferred: false, remindAtMs: undefined, skipped: !cur.skipped
                }))
              }
              onUpdateNotes={(notes) =>
                void handleUpdateSnapshotField(snap.id, (cur) => ({ ...cur, notes }))
              }
              onUpdateRestSeconds={(restSeconds) =>
                void handleUpdateSnapshotField(snap.id, (cur) => ({ ...cur, restSeconds }))
              }
              onUpdateSet={(setId, patch) => void change('Изменение подхода', (_, sets) => {
                if (!sets.some(row => row.id === setId)) throw new Error('Подход уже изменён');
                return updateExerciseSet(setId, patch, db);
              })}
              onToggleSetComplete={(setItem) => void handleToggleSetComplete(setItem, snap)}
              onAddSet={(setType: SetType, copyLast?: boolean) => {
                const lastSet = exSets
                  .toSorted((a, b) => a.setNumber - b.setNumber)
                  .at(-1);
                void change('Добавление подхода', () => addSetToSessionExercise(
                  {
                    workoutSessionId: activeSession.id,
                    sessionExercise: snap,
                    setType,
                    copyPreviousFrom: copyLast ? lastSet : undefined
                  },
                  db
                )).then(result => {
                  const added = result?.after.sets.find(row => !result.before.sets.some(old => old.id === row.id) && row.side !== 'right');
                  if (added && focus) point(added.id);
                });
              }}
              onRemoveSet={id => {
                if (window.confirm('Удалить этот подход?')) void change('Удаление подхода', () => removeSetById(id));
              }}
              onApplyRecommendedWeight={w => void change('Применение веса', async (_, sets) => {
                for (const row of sets.filter(r => r.sessionExerciseId === snap.id && r.setType === 'working' && !r.completed))
                  await updateExerciseSet(row.id, {weight:w});
              })}
              onReplaceExercise={async (exercise, weight) => {
                const request = {id:snap.id, exercise, weight};
                const saved = await getSessionSets(activeSession.id);
                if (saved.some(r => r.sessionExerciseId === snap.id && r.completed)) setReplacement(request);
                else await replace(request, 'remaining');
              }}
              onUpdateLegPressSetup={params => void change('Настройка тренажёра', () =>
                updateSessionLegPressOrVariantSetup({sessionId:activeSession.id, sessionExerciseId:snap.id, ...params}))}
            />
            </div>
          );
        })}
      </div>

      {focus && deferred.map(ex => <Button key={ex.id} variant="secondary" className="w-full"
        onClick={() => void defer(ex.id, 'return')}>Вернуть · {ex.exerciseName}</Button>)}
      {orderedExercises.length === 0 && (
        <Card className="py-6 text-center text-sm text-[var(--text-secondary)]">
          В тренировке пока нет упражнений. Нажмите «Добавить упражнение» ниже, чтобы начать.
        </Card>
      )}

      <Button
        variant="secondary"
        size="md"
        className="w-full"
        onClick={() => {
          setAddExerciseSearch('');
          setShowAddExerciseModal(true);
        }}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Добавить упражнение
      </Button>

      {/* Bottom Finish button */}
      <div className="pt-2">
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          onClick={finish}
        >
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          Завершить тренировку
        </Button>
      </div>

      </>}
      <WorkoutSummaryModal
        open={showSummary}
        onClose={() => setShowSummary(false)}
        session={activeSession}
        sessionSets={sessionSets}
        allCompletedSessions={allCompletedSessions}
        allCompletedSets={completedHistoricalSets}
        exercises={exercises}
        elapsedSeconds={elapsedSeconds}
        userBodyWeightKg={settings?.userProfile.weightKg}
        onConfirmFinish={async (params) => {
          const saved = await change('Завершение', (_, persisted) => {
            if (!persisted.some(r => r.completed && r.setType === 'working')) throw new Error('Нет выполненных подходов');
            return completeWorkoutSession(
            activeSession.id,
              { ...params, durationSeconds: elapsedSeconds }, db);
          });
          if (!saved) return;
          rememberFinish(saved);
          try { localStorage.removeItem('gymtrack.cursor.' + activeSession.id); } catch { /* optional */ }
          setActiveSession(null);
          await refreshSettingsAndActive();
          setShowSummary(false);
          pushToast({
            title: 'Тренировка сохранена!',
            description: 'История и статистика обновлены.',
            tone: 'success'
          });
          navigate('/history');
        }}
      />

      <ModalDialog
        open={showAddExerciseModal}
        onClose={() => setShowAddExerciseModal(false)}
        title="Добавить упражнение"
        description="Выберите упражнение из базы, чтобы добавить его в текущую тренировку."
      >
        <ExercisePickerContent
          exercises={exercises}
          search={addExerciseSearch}
          onSearchChange={setAddExerciseSearch}
          onSelect={async (ex) => {
            const entry = await change('Добавление упражнения', () => addExerciseToActiveSession(activeSession.id, ex, db));
            if (!entry) return;
            if (focus) point(orderSets(entry.after.sets.filter(r => !groups.has(r.sessionExerciseId)))[0]?.id);
            setShowAddExerciseModal(false);
            pushToast({ title: `Добавлено: ${ex.name}`, tone: 'success' });
          }}
          onRequestCreateCustom={(suggested) => {
            setCustomExerciseInitialName(suggested);
            setShowAddExerciseModal(false);
            setShowCustomExerciseForm(true);
          }}
        />
      </ModalDialog>

      <ExerciseFormModal
        open={showCustomExerciseForm}
        onClose={() => setShowCustomExerciseForm(false)}
        editingExercise={null}
        initialName={customExerciseInitialName}
        onSaved={async (savedExercise) => {
          const entry = await change('Добавление упражнения', () => addExerciseToActiveSession(activeSession.id, savedExercise, db));
          if (!entry) return;
          if (focus) point(orderSets(entry.after.sets.filter(r => !groups.has(r.sessionExerciseId)))[0]?.id);
          setShowCustomExerciseForm(false);
          pushToast({ title: `Добавлено: ${savedExercise.name}`, tone: 'success' });
        }}
      />

      <ModalDialog
        open={showCancelConfirm}
        onClose={() => setShowCancelConfirm(false)}
        title="Отменить тренировку?"
        description="Тренировка с подходами переместится в корзину. Её можно восстановить из истории."
      >
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setShowCancelConfirm(false)}>
            Остаться
          </Button>
          <Button
            variant="destructive"
            onClick={async () => {
              await cancelWorkoutSession(activeSession.id, db);
              setActiveSession(null);
              await refreshSettingsAndActive();
              setShowCancelConfirm(false);
              navigate('/');
            }}
          >
            Удалить тренировку
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
}
