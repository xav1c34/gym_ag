import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Dumbbell, ListOrdered, Plus, Trash2 } from 'lucide-react';
import * as React from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { ExercisePickerContent } from '@/components/ExercisePickerContent';
import { ExerciseFormModal } from '@/features/program/ExerciseFormModal';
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
  updateSessionLegPressOrVariantSetup,
  updateSessionSnapshotExercises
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

      const progression = evaluateDoubleProgression({
        targetRepRange: { min: snap.minReps, max: snap.maxReps },
        weightIncrement: snap.weightIncrement || 2.5,
        equipment: snap.equipment,
        weightMode: snap.weightMode,
        lastSessionWorkingSets: lastSessionSets,
        previousComparableSessions: olderSessionsSets,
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
  }, [snapshots, historyByKey, allCompletedSessions, completedHistoricalSets]);

  const restTimer = useRestTimer(activeSession);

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

  const elapsedSeconds = Math.max(
    0,
    Math.floor((nowMs - Date.parse(activeSession.startedAt)) / 1000)
  );
  const orderedExercises = activeSession.templateSnapshot.exercises.toSorted(
    (a, b) => a.order - b.order
  );
  const progress = computeActiveSessionProgress(orderedExercises, sessionSets);
  const exerciseMap = new Map(exercises.map((e) => [e.id, e]));

  const handleToggleSetComplete = async (setItem: ExerciseSet, snap: SessionExerciseSnapshot) => {
    const nextCompleted = !setItem.completed;
    const completedAt = nextCompleted ? new Date().toISOString() : null;
    await updateExerciseSet(
      setItem.id,
      { completed: nextCompleted, completedAt },
      db
    );

    if (nextCompleted) {
      if (settings?.autoStartTimer ?? true) {
        await restTimer.startTimer(snap.id, snap.exerciseName, snap.restSeconds);
      }

      const candidate: ExerciseSet = { ...setItem, completed: true, completedAt };
      const prHits = detectNewSetPersonalRecords({
        candidateSet: candidate,
        priorComparableSets: completedHistoricalSets
      });
      if (prHits.length > 0) {
        pushToast({
          title: `Личный рекорд: ${snap.exerciseName}`,
          description: prHits[0]!.message,
          tone: 'success'
        });
      }
    }
  };

  const saveOrder = async (ids: string[]) => {
    const updated = await db.transaction('rw', db.workoutSessions, async () => {
      const session = await db.workoutSessions.get(activeSession.id);
      if (!session || session.status !== 'active') throw new Error('Тренировка недоступна');
      const snapshot = session.templateSnapshot;
      const byId = new Map(snapshot.exercises.map(ex => [ex.id, ex]));
      if (ids.length !== byId.size || new Set(ids).size !== ids.length) {
        throw new Error('Список упражнений изменился');
      }
      const exercises = ids.map((id, order) => {
        const exercise = byId.get(id);
        if (!exercise) throw new Error('Упражнение не найдено');
        return { ...exercise, order };
      });
      const templateSnapshot = { ...snapshot, exercises };
      await db.workoutSessions.update(session.id, { templateSnapshot });
      return { ...session, templateSnapshot };
    });
    setActiveSession(updated);
  };

  const handleUpdateSnapshotField = async (
    sessionExerciseId: string,
    updater: (ex: SessionExerciseSnapshot) => SessionExerciseSnapshot
  ) => {
    const nextExercises = activeSession.templateSnapshot.exercises.map((ex) =>
      ex.id === sessionExerciseId ? updater(ex) : ex
    );
    await updateSessionSnapshotExercises(activeSession.id, nextExercises, db);
    await refreshSettingsAndActive();
  };

  const handleApplyRecommendedWeight = async (
    sessionExerciseId: string,
    recommendedWeight: number
  ) => {
    const targetSets = sessionSets.filter(
      (s) =>
        s.sessionExerciseId === sessionExerciseId &&
        s.setType === 'working' &&
        !s.completed
    );
    for (const s of targetSets) {
      await updateExerciseSet(s.id, { weight: recommendedWeight }, db);
    }
    pushToast({
      title: 'Вес применён',
      description: `Незавершённые рабочие подходы обновлены на ${recommendedWeight} кг.`,
      tone: 'info'
    });
  };

  return (
    <div className="workout-screen space-y-4">
      {/* Sticky session header */}
      <header className="sticky top-0 z-30 -mx-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/95 px-3.5 pb-1 pt-[max(0.25rem,env(safe-area-inset-top,0px))] backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <Button size="icon" variant="secondary" aria-label="Порядок упражнений"
            disabled={orderedExercises.length < 2} onClick={() => setShowOrder(true)}>
            <ListOrdered className="size-5" aria-hidden="true" />
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-bold text-[var(--text-primary)]">
              {activeSession.templateSnapshot.name}
            </h1>
            <p className="whitespace-nowrap text-[11px] text-[var(--text-secondary)] tabular-nums">
              {formatDurationCompact(elapsedSeconds)} · Подх. {progress.completedWorkingSlots}/{progress.totalWorkingSlots}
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
              aria-label="Завершить"
              className="max-[400px]:px-0"
              onClick={() => setShowSummary(true)}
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
        <RestTimerBar
          timer={restTimer.timer}
          remainingSeconds={restTimer.remainingSeconds}
          isPaused={restTimer.isPaused}
          isFinished={restTimer.isFinished}
          onAddSeconds={(delta) => void restTimer.addSeconds(delta)}
          onTogglePause={() => void restTimer.togglePause()}
          onSkip={() => void restTimer.skipTimer()}
          defaultRestSeconds={settings?.defaultRestTime ?? 120}
          onManualStart={(sec) => {
            const firstUnfinished = orderedExercises.find((e) => !e.skipped) ?? orderedExercises[0];
            void restTimer.startTimer(
              firstUnfinished?.id ?? 'manual',
              firstUnfinished?.exerciseName ?? 'Отдых',
              sec
            );
          }}
        />
      </header>

      {showOrder && (
        <ExerciseOrderMenu exercises={orderedExercises} onSave={saveOrder} onClose={() => setShowOrder(false)} />
      )}

      {/* Exercise cards */}
      <div className="space-y-3">
        {orderedExercises.map((snap) => {
          const exSets = sessionSets.filter((s) => s.sessionExerciseId === snap.id);
          const { lastSessionSets, progression, plateau, compKey } = recommendations.get(snap.id)!;

          const matchingVariants = (settings?.equipmentVariants ?? []).filter(
            (v) => v.exerciseKey === 'leg-press' || snap.equipment === 'leg_press'
          );

          return (
            <ActiveExerciseCard
              key={snap.id}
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
                  skipped: !cur.skipped
                }))
              }
              onUpdateNotes={(notes) =>
                void handleUpdateSnapshotField(snap.id, (cur) => ({ ...cur, notes }))
              }
              onUpdateRestSeconds={(restSeconds) =>
                void handleUpdateSnapshotField(snap.id, (cur) => ({ ...cur, restSeconds }))
              }
              onUpdateSet={(setId, patch) => void updateExerciseSet(setId, patch, db)}
              onToggleSetComplete={(setItem) => void handleToggleSetComplete(setItem, snap)}
              onAddSet={(setType: SetType, copyLast?: boolean) => {
                const lastSet = exSets
                  .toSorted((a, b) => a.setNumber - b.setNumber)
                  .at(-1);
                void addSetToSessionExercise(
                  {
                    workoutSessionId: activeSession.id,
                    sessionExercise: snap,
                    setType,
                    copyPreviousFrom: copyLast ? lastSet : undefined
                  },
                  db
                );
              }}
              onRemoveSet={(setId) => void removeSetById(setId, db)}
              onApplyRecommendedWeight={(w) => void handleApplyRecommendedWeight(snap.id, w)}
              onReplaceExercise={(newEx: Exercise, suggestedWeight?: number) => {
                void replaceExerciseInSession(
                  {
                    sessionId: activeSession.id,
                    sessionExerciseId: snap.id,
                    newExercise: newEx,
                    suggestedWeight
                  },
                  db
                ).then(() => refreshSettingsAndActive());
              }}
              onUpdateLegPressSetup={(params) => {
                void updateSessionLegPressOrVariantSetup(
                  {
                    sessionId: activeSession.id,
                    sessionExerciseId: snap.id,
                    ...params
                  },
                  db
                ).then(() => refreshSettingsAndActive());
              }}
            />
          );
        })}
      </div>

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
          onClick={() => setShowSummary(true)}
        >
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          Завершить тренировку
        </Button>
      </div>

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
          await completeWorkoutSession(
            activeSession.id,
            { ...params, durationSeconds: elapsedSeconds },
            db
          );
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
            await addExerciseToActiveSession(activeSession.id, ex, db);
            await refreshSettingsAndActive();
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
          await addExerciseToActiveSession(activeSession.id, savedExercise, db);
          await refreshSettingsAndActive();
          setShowCustomExerciseForm(false);
          pushToast({ title: `Добавлено: ${savedExercise.name}`, tone: 'success' });
        }}
      />

      <ModalDialog
        open={showCancelConfirm}
        onClose={() => setShowCancelConfirm(false)}
        title="Отменить тренировку?"
        description="Все введённые подходы текущей незавершённой тренировки будут удалены."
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
