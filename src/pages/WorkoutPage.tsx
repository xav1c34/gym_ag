import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Dumbbell, Plus, Search, Trash2 } from 'lucide-react';
import * as React from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { EQUIPMENT_LABELS } from '@/data/labels';
import { db } from '@/db/database';
import {
  addExerciseToActiveSession,
  addSetToSessionExercise,
  cancelWorkoutSession,
  completeWorkoutSession,
  removeSetById,
  replaceExerciseInSession,
  updateExerciseSet,
  updateSessionLegPressOrVariantSetup,
  updateSessionSnapshotExercises
} from '@/db/repositories';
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
  const [showSummary, setShowSummary] = React.useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = React.useState(false);
  const [showAddExerciseModal, setShowAddExerciseModal] = React.useState(false);
  const [addExerciseSearch, setAddExerciseSearch] = React.useState('');

  const exercises = useLiveQuery(() => db.exercises.toArray(), [], []);
  const allCompletedSessions = useLiveQuery(
    () => db.workoutSessions.where('status').equals('completed').toArray(),
    [],
    []
  );
  const allSets = useLiveQuery(() => db.exerciseSets.toArray(), [], []);

  const sessionSets = React.useMemo(
    () =>
      activeSession
        ? allSets.filter((s) => s.workoutSessionId === activeSession.id)
        : [],
    [allSets, activeSession]
  );

  const completedHistoricalSets = React.useMemo(() => {
    const completedIds = new Set(allCompletedSessions.map((s) => s.id));
    return allSets.filter((s) => completedIds.has(s.workoutSessionId));
  }, [allSets, allCompletedSessions]);

  const recordsMap = React.useMemo(
    () => computePersonalRecords(allCompletedSessions, completedHistoricalSets, exercises),
    [allCompletedSessions, completedHistoricalSets, exercises]
  );

  React.useEffect(() => {
    if (!activeSession) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeSession]);

  const restTimer = useRestTimer(activeSession);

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

  const getComparableHistorySetsForExercise = (snap: SessionExerciseSnapshot): ExerciseSet[][] => {
    const key = buildComparabilityKey(
      snap.exerciseId,
      snap.equipmentVariantId,
      snap.weightMode
    );
    const orderedSessions = allCompletedSessions
      .filter((s) => s.id !== activeSession.id)
      .toSorted((a, b) => (b.completedAt ?? b.startedAt).localeCompare(a.completedAt ?? a.startedAt));

    const result: ExerciseSet[][] = [];
    for (const s of orderedSessions) {
      const match = completedHistoricalSets
        .filter(
          (setItem) =>
            setItem.workoutSessionId === s.id &&
            setItem.completed &&
            setItem.setType === 'working' &&
            buildComparabilityKey(
              setItem.exerciseId,
              setItem.equipmentVariantId,
              setItem.weightMode
            ) === key
        )
        .toSorted((a, b) => a.setNumber - b.setNumber);
      if (match.length > 0) {
        result.push(match);
      }
    }
    return result;
  };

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

  const handleMoveExercise = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= orderedExercises.length) return;
    const copy = [...orderedExercises];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved!);
    const reindexed = copy.map((ex, i) => ({ ...ex, order: i }));
    await updateSessionSnapshotExercises(activeSession.id, reindexed, db);
    await refreshSettingsAndActive();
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
    <div className="space-y-4">
      {/* Sticky session header */}
      <header className="sticky top-0 z-20 -mx-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/95 px-3.5 pb-3 pt-2 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold text-[var(--text-primary)]">
              {activeSession.templateSnapshot.name}
            </h1>
            <p className="text-xs text-[var(--text-secondary)] tabular-nums">
              {formatDurationCompact(elapsedSeconds)} · Упр. {progress.completedExercises}/{progress.totalExercises} · Подх. {progress.completedWorkingSlots}/{progress.totalWorkingSlots}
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
              onClick={() => setShowSummary(true)}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Завершить
            </Button>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-2">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bg-secondary)]">
            <div
              className="h-full rounded-full bg-[var(--accent)]"
              style={{ width: `${progress.percentage}%` }}
            />
          </div>
          <span className="text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
            {progress.percentage}%
          </span>
        </div>
      </header>

      {/* Persistent rest timer bar */}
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

      {/* Exercise cards */}
      <div className="space-y-3">
        {orderedExercises.map((snap, idx) => {
          const exSets = sessionSets.filter((s) => s.sessionExerciseId === snap.id);
          const historySessionsSets = getComparableHistorySetsForExercise(snap);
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

          const compKey = buildComparabilityKey(
            snap.exerciseId,
            snap.equipmentVariantId,
            snap.weightMode
          );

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
              completedSets={completedHistoricalSets}
              activeExerciseIds={orderedExercises.map((e) => e.exerciseId)}
              anthropometryNotes={settings?.userProfile.anthropometryNotes}
              progression={progression}
              plateau={plateau}
              recordSummary={recordsMap.get(compKey)}
              equipmentVariants={matchingVariants}
              canMoveUp={idx > 0}
              canMoveDown={idx < orderedExercises.length - 1}
              onMove={(dir) => void handleMoveExercise(idx, dir)}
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
        <div className="space-y-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
              aria-hidden="true"
            />
            <Input
              type="search"
              placeholder="Поиск упражнения..."
              value={addExerciseSearch}
              onChange={(e) => setAddExerciseSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="max-h-80 space-y-1.5 overflow-y-auto overscroll-contain touch-pan-y">
            {exercises
              .filter((e) => {
                if (e.archived) return false;
                const q = addExerciseSearch.trim().toLowerCase();
                if (!q) return true;
                return (
                  e.name.toLowerCase().includes(q) ||
                  EQUIPMENT_LABELS[e.equipment].toLowerCase().includes(q)
                );
              })
              .toSorted((a, b) => a.name.localeCompare(b.name, 'ru'))
              .map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={async () => {
                    await addExerciseToActiveSession(activeSession.id, ex, db);
                    await refreshSettingsAndActive();
                    setShowAddExerciseModal(false);
                    pushToast({ title: `Добавлено: ${ex.name}`, tone: 'success' });
                  }}
                  className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-left hover:border-[var(--accent)] cursor-pointer"
                >
                  <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                    {ex.name}
                  </span>
                  <span className="shrink-0 text-xs text-[var(--text-secondary)]">
                    {EQUIPMENT_LABELS[ex.equipment]}
                  </span>
                </button>
              ))}
          </div>
        </div>
      </ModalDialog>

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
