import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Info,
  Loader2,
  MessageSquare,
  MoreHorizontal,
  Plus,
  RefreshCw,
  SkipForward,
  Sparkles,
  Trash2,
  Trophy,
  Undo2
} from 'lucide-react';
import * as React from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { EQUIPMENT_LABELS, SET_TYPE_LABELS, TECHNIQUE_LABELS } from '@/data/labels';
import { suggestSmartExerciseSwap, type AiSwapSuggestion } from '@/services/aiFeatures';
import { useAppStore } from '@/stores/appStore';
import type {
  EquipmentVariant,
  Exercise,
  ExerciseSet,
  LegPressSetupMeta,
  SessionExerciseSnapshot,
  SetType,
  TechniqueRating,
  WeightMode
} from '@/types';
import type { PlateauAnalysisResult } from '@/utils/plateau';
import type { ProgressionRecommendation } from '@/utils/progression';
import type { ExerciseRecordSummary } from '@/utils/records';
import { formatNumber, parseLocalizedNumber } from '@/utils/validation';
import { getLegPressBreakdown } from '@/utils/weight';

interface SetRowDraftProps {
  exerciseName: string;
  setItem: ExerciseSet;
  previousMatch?: ExerciseSet;
  step: number;
  unilateral: boolean;
  onUpdate: (setId: string, patch: Partial<ExerciseSet>) => void;
  onToggleComplete: (setItem: ExerciseSet) => void;
  onRemove: (setId: string) => void;
  canRemove: boolean;
}

function SetRow({
  exerciseName,
  setItem,
  previousMatch,
  step,
  unilateral,
  onUpdate,
  onToggleComplete,
  onRemove,
  canRemove
}: SetRowDraftProps) {
  const [weightInput, setWeightInput] = React.useState(String(setItem.weight));
  const [repsInput, setRepsInput] = React.useState(String(setItem.reps));
  const [showMeta, setShowMeta] = React.useState(false);

  React.useEffect(() => {
    setWeightInput(String(setItem.weight));
  }, [setItem.weight]);

  React.useEffect(() => {
    setRepsInput(String(setItem.reps));
  }, [setItem.reps]);

  const commitWeight = (raw: string) => {
    const parsed = parseLocalizedNumber(raw);
    if (parsed === null || parsed < 0) {
      setWeightInput(String(setItem.weight));
      return;
    }
    const clamped = Math.round(parsed * 100) / 100;
    setWeightInput(String(clamped));
    if (clamped !== setItem.weight) {
      onUpdate(setItem.id, { weight: clamped });
    }
  };

  const adjustWeight = (delta: number) => {
    const next = Math.max(0, Math.round((setItem.weight + delta) * 100) / 100);
    setWeightInput(String(next));
    onUpdate(setItem.id, { weight: next });
  };

  const commitReps = (raw: string) => {
    const parsed = parseLocalizedNumber(raw);
    if (parsed === null || parsed < 0) {
      setRepsInput(String(setItem.reps));
      return;
    }
    const intVal = Math.max(0, Math.round(parsed));
    setRepsInput(String(intVal));
    if (intVal !== setItem.reps) {
      onUpdate(setItem.id, { reps: intVal });
    }
  };

  const setLabel = unilateral
    ? `${setItem.setNumber}${setItem.side === 'left' ? 'Л' : setItem.side === 'right' ? 'П' : ''}`
    : String(setItem.setNumber);

  const prevLabel = previousMatch
    ? `${formatNumber(previousMatch.weight)}×${previousMatch.reps}`
    : '—';

  const typeBadge =
    setItem.setType === 'warmup' ? 'Р' : setItem.setType === 'dropset' ? 'Д' : null;

  return (
    <div
      className={`rounded-2xl border p-2.5 transition-colors ${
        setItem.completed
          ? 'border-[var(--accent)]/45 bg-[var(--accent-muted)]/60'
          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
      }`}
    >
      {/* Top compact row: Set #, Previous result, Type/Meta toggle, Complete checkmark */}
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`inline-flex h-7 min-w-7 items-center justify-center rounded-lg px-1.5 text-xs font-bold tabular-nums ${
              setItem.completed
                ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                : 'bg-[var(--bg-secondary)] text-[var(--text-primary)]'
            }`}
          >
            {setLabel}
          </span>
          {typeBadge && (
            <Badge variant={setItem.setType === 'warmup' ? 'muted' : 'warning'}>
              {SET_TYPE_LABELS[setItem.setType]}
            </Badge>
          )}
          {setItem.painReported && <Badge variant="error">Боль</Badge>}
          {setItem.techniqueRating === 'poor' && <Badge variant="warning">Техника</Badge>}
          <span className="truncate text-xs text-[var(--text-secondary)] tabular-nums">
            Прошлый: <strong className="text-[var(--text-primary)]">{prevLabel}</strong>
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label={`Параметры подхода ${setLabel}, ${exerciseName}`}
            aria-expanded={showMeta}
            onClick={() => setShowMeta((v) => !v)}
            className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-label={`Отметить выполненным подход ${setLabel}, ${exerciseName}`}
            aria-pressed={setItem.completed}
            onClick={() => onToggleComplete(setItem)}
            className={`inline-flex h-[44px] w-[44px] items-center justify-center rounded-xl border font-bold cursor-pointer ${
              setItem.completed
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Check className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Inputs row: Weight (+/-) | Reps | RIR */}
      <div className="grid grid-cols-12 gap-1.5">
        <div className="col-span-6 min-w-0">
          <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
            Вес (кг)
          </label>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label={`Уменьшить вес подхода ${setLabel} на ${step} кг, ${exerciseName}`}
              onClick={() => adjustWeight(-step)}
              className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-base font-bold text-[var(--text-primary)] cursor-pointer"
            >
              −
            </button>
            <input
              type="text"
              inputMode="decimal"
              aria-label={`Вес (кг), подход ${setLabel}, ${exerciseName}`}
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              onBlur={() => commitWeight(weightInput)}
              className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 text-center font-semibold tabular-nums"
            />
            <button
              type="button"
              aria-label={`Увеличить вес подхода ${setLabel} на ${step} кг, ${exerciseName}`}
              onClick={() => adjustWeight(step)}
              className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-base font-bold text-[var(--text-primary)] cursor-pointer"
            >
              +
            </button>
          </div>
        </div>

        <div className="col-span-3 min-w-0">
          <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
            Повт.
          </label>
          <input
            type="text"
            inputMode="numeric"
            aria-label={`Повторения, подход ${setLabel}, ${exerciseName}`}
            value={repsInput}
            onChange={(e) => setRepsInput(e.target.value)}
            onBlur={() => commitReps(repsInput)}
            className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 text-center font-semibold tabular-nums"
          />
        </div>

        <div className="col-span-3 min-w-0">
          <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
            RIR
          </label>
          <select
            aria-label={`RIR, подход ${setLabel}, ${exerciseName}`}
            value={setItem.rir === null ? '' : String(setItem.rir)}
            onChange={(e) =>
              onUpdate(setItem.id, {
                rir: e.target.value === '' ? null : Number(e.target.value)
              })
            }
            className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 text-center font-semibold tabular-nums"
          >
            <option value="">—</option>
            {[0, 1, 2, 3, 4, 5].map((r) => (
              <option key={r} value={String(r)}>
                {r}
              </option>
            ))}
          </select>
        </div>
      </div>

      {setItem.weightMode === 'plates_only' && (
        <p className="mt-1.5 text-[11px] text-[var(--text-secondary)] tabular-nums">
          Суммарно с платформой ({formatNumber(setItem.equipmentBaseWeight)} кг):{' '}
          <strong className="text-[var(--text-primary)]">
            {formatNumber(setItem.weight + setItem.equipmentBaseWeight)} кг
          </strong>
        </p>
      )}
      {setItem.weightMode === 'total_with_platform' && (
        <p className="mt-1.5 text-[11px] text-[var(--text-secondary)] tabular-nums">
          Вес блинов (без платформы {formatNumber(setItem.equipmentBaseWeight)} кг):{' '}
          <strong className="text-[var(--text-primary)]">
            {formatNumber(Math.max(0, setItem.weight - setItem.equipmentBaseWeight))} кг
          </strong>
        </p>
      )}

      {showMeta && (
        <div className="mt-2.5 space-y-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                Тип подхода
              </label>
              <Select
                value={setItem.setType}
                onChange={(e) =>
                  onUpdate(setItem.id, { setType: e.target.value as SetType })
                }
              >
                <option value="working">Рабочий</option>
                <option value="warmup">Разминка</option>
                <option value="dropset">Дроп-сет</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                Техника
              </label>
              <Select
                value={setItem.techniqueRating}
                onChange={(e) =>
                  onUpdate(setItem.id, {
                    techniqueRating: e.target.value as TechniqueRating
                  })
                }
              >
                {Object.entries(TECHNIQUE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-xs text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={setItem.painReported}
                onChange={(e) =>
                  onUpdate(setItem.id, { painReported: e.target.checked })
                }
              />
              <span>Есть боль или дискомфорт</span>
            </label>

            {canRemove && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onRemove(setItem.id)}
                className="text-[var(--error)]"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Удалить подход
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

interface ActiveExerciseCardProps {
  exerciseSnapshot: SessionExerciseSnapshot;
  libraryExercise?: Exercise;
  allExercises: Exercise[];
  sets: ExerciseSet[];
  previousSets: ExerciseSet[];
  completedSets?: ExerciseSet[];
  activeExerciseIds?: string[];
  anthropometryNotes?: string;
  progression: ProgressionRecommendation;
  plateau: PlateauAnalysisResult;
  recordSummary?: ExerciseRecordSummary;
  equipmentVariants: EquipmentVariant[];
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMove: (direction: -1 | 1) => void;
  onToggleSkip: () => void;
  onUpdateNotes: (notes: string) => void;
  onUpdateRestSeconds: (seconds: number) => void;
  onUpdateSet: (setId: string, patch: Partial<ExerciseSet>) => void;
  onToggleSetComplete: (setItem: ExerciseSet) => void;
  onAddSet: (setType: SetType, copyLast?: boolean) => void;
  onRemoveSet: (setId: string) => void;
  onApplyRecommendedWeight: (weight: number) => void;
  onReplaceExercise: (newExercise: Exercise, suggestedWeight?: number) => void;
  onUpdateLegPressSetup: (params: {
    weightMode: WeightMode;
    equipmentBaseWeight: number;
    equipmentVariantId: string;
    equipmentVariantName: string;
    legPressMeta?: LegPressSetupMeta;
  }) => void;
}

export function ActiveExerciseCard({
  exerciseSnapshot,
  libraryExercise,
  allExercises,
  sets,
  previousSets,
  completedSets = [],
  activeExerciseIds = [],
  anthropometryNotes = '',
  progression,
  plateau,
  recordSummary,
  equipmentVariants,
  canMoveUp,
  canMoveDown,
  onMove,
  onToggleSkip,
  onUpdateNotes,
  onUpdateRestSeconds,
  onUpdateSet,
  onToggleSetComplete,
  onAddSet,
  onRemoveSet,
  onApplyRecommendedWeight,
  onReplaceExercise,
  onUpdateLegPressSetup
}: ActiveExerciseCardProps) {
  const aiConfig = useAppStore((s) => s.aiConfig);
  const hasAiEnabled = useAppStore((s) => s.hasAiEnabled);

  const [showInfo, setShowInfo] = React.useState(false);
  const [showReplaceModal, setShowReplaceModal] = React.useState(false);
  const [showLegPressSettings, setShowLegPressSettings] = React.useState(false);
  const [showNotesEditor, setShowNotesEditor] = React.useState(false);
  const [replaceSearch, setReplaceSearch] = React.useState('');
  const [aiSwapReason, setAiSwapReason] = React.useState('');
  const [aiSwapLoading, setAiSwapLoading] = React.useState(false);
  const [aiSwapError, setAiSwapError] = React.useState('');
  const [aiSwapResults, setAiSwapResults] = React.useState<AiSwapSuggestion[] | null>(null);

  const [lpMeta, setLpMeta] = React.useState<LegPressSetupMeta>(
    exerciseSnapshot.legPressMeta ?? {}
  );
  const [lpPlatformStr, setLpPlatformStr] = React.useState(
    String(exerciseSnapshot.equipmentBaseWeight)
  );
  const [lpMode, setLpMode] = React.useState<WeightMode>(exerciseSnapshot.weightMode);
  const [lpVariantId, setLpVariantId] = React.useState(exerciseSnapshot.equipmentVariantId);
  const [lpVariantName, setLpVariantName] = React.useState(
    exerciseSnapshot.equipmentVariantName
  );

  React.useEffect(() => {
    setLpMeta(exerciseSnapshot.legPressMeta ?? {});
    setLpPlatformStr(String(exerciseSnapshot.equipmentBaseWeight));
    setLpMode(exerciseSnapshot.weightMode);
    setLpVariantId(exerciseSnapshot.equipmentVariantId);
    setLpVariantName(exerciseSnapshot.equipmentVariantName);
  }, [exerciseSnapshot]);

  const orderedSets = sets.toSorted((a, b) => {
    if (a.setNumber !== b.setNumber) return a.setNumber - b.setNumber;
    const orderSide = { bilateral: 0, left: 1, right: 2 };
    return orderSide[a.side] - orderSide[b.side];
  });

  const lastWorkingWeight = previousSets
    .filter((s) => s.setType === 'working' && s.completed)
    .reduce((acc, s) => Math.max(acc, s.weight), 0);

  const isLegPress =
    exerciseSnapshot.equipment === 'leg_press' ||
    exerciseSnapshot.weightMode === 'plates_only' ||
    exerciseSnapshot.weightMode === 'total_with_platform';

  const latestWorkingSet = orderedSets.find((s) => s.setType === 'working') ?? orderedSets[0];
  const lpBreakdown =
    isLegPress && latestWorkingSet
      ? getLegPressBreakdown(
          latestWorkingSet.weight,
          exerciseSnapshot.weightMode,
          exerciseSnapshot.equipmentBaseWeight
        )
      : null;

  const altIds = new Set(libraryExercise?.alternativeExerciseIds ?? []);
  const filteredAlternatives = allExercises
    .filter((e) => !e.archived && e.id !== exerciseSnapshot.exerciseId)
    .filter((e) => e.name.toLowerCase().includes(replaceSearch.trim().toLowerCase()))
    .toSorted((a, b) => {
      const aAlt = altIds.has(a.id) ? 0 : 1;
      const bAlt = altIds.has(b.id) ? 0 : 1;
      if (aAlt !== bAlt) return aAlt - bAlt;
      return a.name.localeCompare(b.name, 'ru');
    });

  return (
    <Card className={exerciseSnapshot.skipped ? 'opacity-65' : ''}>
      {/* Exercise header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h2 className="text-base font-bold leading-snug text-[var(--text-primary)]">
              {exerciseSnapshot.exerciseName}
            </h2>
            {exerciseSnapshot.unilateral && (
              <Badge variant="muted">Одностороннее (Л/П)</Badge>
            )}
            {exerciseSnapshot.skipped && <Badge variant="warning">Пропущено</Badge>}
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
            Цель: <strong className="text-[var(--text-primary)]">{exerciseSnapshot.targetSets}</strong> ×{' '}
            <strong className="text-[var(--text-primary)]">
              {exerciseSnapshot.minReps}–{exerciseSnapshot.maxReps}
            </strong>{' '}
            · Отдых {exerciseSnapshot.restSeconds}с · {EQUIPMENT_LABELS[exerciseSnapshot.equipment]}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {canMoveUp && (
            <button
              type="button"
              aria-label={`Переместить ${exerciseSnapshot.exerciseName} вверх`}
              onClick={() => onMove(-1)}
              className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          {canMoveDown && (
            <button
              type="button"
              aria-label={`Переместить ${exerciseSnapshot.exerciseName} вниз`}
              onClick={() => onMove(1)}
              className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
            >
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            aria-label={`Техника и описание ${exerciseSnapshot.exerciseName}`}
            onClick={() => setShowInfo(true)}
            className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Info className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Reference metrics: Last weight | Recommended weight | PR */}
      {!exerciseSnapshot.skipped && (
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="rounded-xl bg-[var(--bg-secondary)] px-3 py-2 text-xs">
            <span className="block text-[11px] text-[var(--text-secondary)]">Прошлый вес</span>
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">
              {lastWorkingWeight > 0 ? `${formatNumber(lastWorkingWeight)} кг` : 'Нет данных'}
            </span>
          </div>

          <div className="rounded-xl bg-[var(--bg-secondary)] px-3 py-2 text-xs">
            <span className="block text-[11px] text-[var(--text-secondary)]">Рекомендация</span>
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                {progression.headline}
              </span>
              {progression.requiresConfirmation && progression.recommendedWeight !== null && (
                <button
                  type="button"
                  onClick={() => onApplyRecommendedWeight(progression.recommendedWeight!)}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-[var(--accent)] px-2 py-1 text-[11px] font-bold text-[var(--accent-contrast)] cursor-pointer"
                >
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Применить
                </button>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-[var(--bg-secondary)] px-3 py-2 text-xs">
            <span className="flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
              <Trophy className="h-3 w-3 text-[var(--accent-text)]" aria-hidden="true" />
              Личный рекорд
            </span>
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">
              {recordSummary?.maxWeight
                ? `${formatNumber(recordSummary.maxWeight.weight)} кг × ${recordSummary.maxWeight.reps}`
                : 'Пока не установлен'}
            </span>
          </div>
        </div>
      )}

      {/* Progression rationale & plateau alert */}
      {!exerciseSnapshot.skipped && progression.status !== 'insufficient_data' && (
        <p className="mt-2 text-xs text-[var(--text-secondary)]">{progression.reason}</p>
      )}

      {!exerciseSnapshot.skipped && plateau.plateauDetected && (
        <div className="mt-2.5 rounded-xl border border-[var(--warning)]/40 bg-[var(--warning-muted)] p-3 text-xs">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[var(--text-primary)]">
                Возможный застой (4 сопоставимые тренировки)
              </p>
              <p className="mt-0.5 text-[var(--text-secondary)]">{plateau.message}</p>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[var(--text-secondary)]">
                {plateau.suggestions.slice(0, 4).map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Special Leg Press mode & setup panel */}
      {!exerciseSnapshot.skipped && isLegPress && (
        <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-semibold text-[var(--text-primary)]">
                {exerciseSnapshot.equipmentVariantName}
              </span>
              {lpBreakdown && (
                <p className="mt-0.5 text-[var(--text-secondary)] tabular-nums">
                  Блины: <strong>{formatNumber(lpBreakdown.platesKg)} кг</strong> · Платформа:{' '}
                  <strong>{formatNumber(lpBreakdown.platformKg)} кг</strong> · Итого:{' '}
                  <strong className="text-[var(--accent-text)]">{formatNumber(lpBreakdown.totalKg)} кг</strong>
                </p>
              )}
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowLegPressSettings((v) => !v)}
            >
              Настройка платформы
            </Button>
          </div>

          {showLegPressSettings && (
            <div className="mt-3 space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    Способ ввода веса
                  </label>
                  <Select
                    value={lpMode}
                    onChange={(e) => setLpMode(e.target.value as WeightMode)}
                  >
                    <option value="plates_only">Вес только блинов</option>
                    <option value="total_with_platform">Блины + платформа</option>
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    Вес пустой платформы (кг)
                  </label>
                  <Input
                    type="text"
                    inputMode="decimal"
                    value={lpPlatformStr}
                    onChange={(e) => setLpPlatformStr(e.target.value)}
                  />
                </div>
              </div>

              {equipmentVariants.length > 0 && (
                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    Вариант тренажёра
                  </label>
                  <Select
                    value={lpVariantId}
                    onChange={(e) => {
                      const chosen = equipmentVariants.find((v) => v.id === e.target.value);
                      if (chosen) {
                        setLpVariantId(chosen.id);
                        setLpVariantName(chosen.name);
                        setLpPlatformStr(String(chosen.baseWeight));
                        setLpMode(chosen.defaultWeightMode);
                        setLpMeta(chosen.legPressMeta ?? {});
                      }
                    }}
                  >
                    {equipmentVariants.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({formatNumber(v.baseWeight)} кг)
                      </option>
                    ))}
                  </Select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    Модель тренажёра
                  </label>
                  <Input
                    value={lpMeta.machineModel ?? ''}
                    placeholder="Напр. Hammer / Matrix"
                    onChange={(e) => setLpMeta({ ...lpMeta, machineModel: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    Угол наклона
                  </label>
                  <Input
                    value={lpMeta.tiltAngle ?? ''}
                    placeholder="Напр. 45°"
                    onChange={(e) => setLpMeta({ ...lpMeta, tiltAngle: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    Положение спинки
                  </label>
                  <Input
                    value={lpMeta.backrestPosition ?? ''}
                    placeholder="Напр. деление 3"
                    onChange={(e) => setLpMeta({ ...lpMeta, backrestPosition: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    Постановка ног
                  </label>
                  <Input
                    value={lpMeta.footStance ?? ''}
                    placeholder="Напр. низко, на ширине плеч"
                    onChange={(e) => setLpMeta({ ...lpMeta, footStance: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                  Комментарий об амплитуде
                </label>
                <Input
                  value={lpMeta.romComment ?? ''}
                  placeholder="До параллели / без отрыва таза"
                  onChange={(e) => setLpMeta({ ...lpMeta, romComment: e.target.value })}
                />
              </div>
              <div className="flex justify-end">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    const parsedBase = Math.max(0, parseLocalizedNumber(lpPlatformStr) ?? 0);
                    onUpdateLegPressSetup({
                      weightMode: lpMode,
                      equipmentBaseWeight: parsedBase,
                      equipmentVariantId: lpVariantId,
                      equipmentVariantName: lpVariantName,
                      legPressMeta: lpMeta
                    });
                    setShowLegPressSettings(false);
                  }}
                >
                  Применить параметры
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sets list */}
      {!exerciseSnapshot.skipped && (
        <div className="mt-3 space-y-2">
          {orderedSets.map((setItem) => {
            const prevMatch =
              previousSets.find(
                (p) => p.setNumber === setItem.setNumber && p.side === setItem.side
              ) ?? previousSets.find((p) => p.setNumber === setItem.setNumber);

            return (
              <SetRow
                key={setItem.id}
                exerciseName={exerciseSnapshot.exerciseName}
                setItem={setItem}
                previousMatch={prevMatch}
                step={exerciseSnapshot.weightIncrement || 2.5}
                unilateral={exerciseSnapshot.unilateral}
                onUpdate={onUpdateSet}
                onToggleComplete={onToggleSetComplete}
                onRemove={onRemoveSet}
                canRemove={orderedSets.length > 1}
              />
            );
          })}
        </div>
      )}

      {/* Exercise note preview */}
      {exerciseSnapshot.notes && !showNotesEditor && (
        <p className="mt-2.5 rounded-xl bg-[var(--bg-secondary)] px-3 py-2 text-xs text-[var(--text-secondary)]">
          Заметка: {exerciseSnapshot.notes}
        </p>
      )}

      {showNotesEditor && (
        <div className="mt-3 space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Отдых (сек)
              </label>
              <Input
                type="text"
                inputMode="numeric"
                value={String(exerciseSnapshot.restSeconds)}
                onChange={(e) => {
                  const val = parseLocalizedNumber(e.target.value);
                  if (val !== null && val >= 15 && val <= 600) {
                    onUpdateRestSeconds(Math.round(val));
                  }
                }}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">
              Заметка к упражнению
            </label>
            <Textarea
              value={exerciseSnapshot.notes}
              onChange={(e) => onUpdateNotes(e.target.value)}
              placeholder="Настройки скамьи, ощущения, техника..."
            />
          </div>
        </div>
      )}

      {/* Bottom exercise action toolbar */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-3">
        {!exerciseSnapshot.skipped && (
          <>
            <Button variant="secondary" size="sm" onClick={() => onAddSet('working', false)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Подход
            </Button>
            <Button variant="secondary" size="sm" onClick={() => onAddSet('working', true)}>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Копировать
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onAddSet('warmup', false)}>
              + Разминка
            </Button>
          </>
        )}

        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowNotesEditor((v) => !v)}
        >
          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
          Заметка / отдых
        </Button>

        <Button variant="ghost" size="sm" onClick={() => setShowReplaceModal(true)}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Заменить
        </Button>

        <Button variant="ghost" size="sm" onClick={onToggleSkip}>
          {exerciseSnapshot.skipped ? (
            <>
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              Вернуть
            </>
          ) : (
            <>
              <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
              Пропустить
            </>
          )}
        </Button>
      </div>

      {/* Technique & mistakes modal */}
      <ModalDialog
        open={showInfo}
        onClose={() => setShowInfo(false)}
        title={exerciseSnapshot.exerciseName}
        description={`${EQUIPMENT_LABELS[exerciseSnapshot.equipment]} · шаг ${formatNumber(exerciseSnapshot.weightIncrement)} кг`}
      >
        <div className="space-y-4 text-sm">
          <div>
            <h2 className="font-semibold text-[var(--text-primary)]">Техника выполнения</h2>
            <p className="mt-1 text-[var(--text-secondary)]">
              {libraryExercise?.instructions ?? 'Описание техники не найдено в текущей библиотеке.'}
            </p>
          </div>
          <div>
            <h2 className="font-semibold text-[var(--text-primary)]">Типичные ошибки</h2>
            <p className="mt-1 text-[var(--text-secondary)]">
              {libraryExercise?.commonMistakes ?? 'Следите за подконтрольной негативной фазой и нейтральным положением корпуса.'}
            </p>
          </div>
        </div>
      </ModalDialog>

      {/* Replace exercise mid-workout modal */}
      <ModalDialog
        open={showReplaceModal}
        onClose={() => {
          setShowReplaceModal(false);
          setAiSwapResults(null);
          setAiSwapError('');
        }}
        title="Заменить упражнение"
        description="Вверху показаны подходящие альтернативы из библиотеки."
      >
        <div className="space-y-3">
          {hasAiEnabled && (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent-text)]" aria-hidden="true" />
                  Подобрать замену на лету (ИИ)
                </span>
              </div>
              <div className="flex gap-2">
                <Input
                  type="text"
                  placeholder="Напр. занято / тянет плечо"
                  value={aiSwapReason}
                  onChange={(e) => setAiSwapReason(e.target.value)}
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={aiSwapLoading}
                  onClick={async () => {
                    setAiSwapLoading(true);
                    setAiSwapError('');
                    try {
                      const suggestions = await suggestSmartExerciseSwap({
                        config: aiConfig,
                        currentExercise: exerciseSnapshot,
                        allExercises,
                        previousSetsForCurrent: previousSets,
                        completedSets,
                        activeExerciseIds,
                        userReason: aiSwapReason,
                        anthropometryNotes
                      });
                      setAiSwapResults(suggestions);
                    } catch (err) {
                      setAiSwapError(err instanceof Error ? err.message : 'Не удалось подобрать замену');
                    } finally {
                      setAiSwapLoading(false);
                    }
                  }}
                >
                  {aiSwapLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    'Подобрать'
                  )}
                </Button>
              </div>
              {aiSwapError && (
                <p role="alert" className="text-[11px] text-[var(--error)]">
                  {aiSwapError}
                </p>
              )}
              {aiSwapResults && aiSwapResults.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {aiSwapResults.map((sug) => (
                    <button
                      key={sug.exercise.id}
                      type="button"
                      onClick={() => {
                        onReplaceExercise(sug.exercise, sug.suggestedWeightKg ?? undefined);
                        setShowReplaceModal(false);
                        setAiSwapResults(null);
                      }}
                      className="flex min-h-[48px] w-full items-start justify-between gap-2 rounded-xl border border-[var(--accent)]/50 bg-[var(--accent-muted)] px-3 py-2 text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                          {sug.exercise.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{sug.reason}</p>
                      </div>
                      {sug.suggestedWeightKg !== null && sug.suggestedWeightKg > 0 && (
                        <Badge variant="accent" className="shrink-0 tabular-nums">
                          ~{formatNumber(sug.suggestedWeightKg)} кг
                        </Badge>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <search>
            <Input
              type="search"
              placeholder="Поиск упражнения..."
              value={replaceSearch}
              onChange={(e) => setReplaceSearch(e.target.value)}
            />
          </search>
          <div className="max-h-80 space-y-1.5 overflow-y-auto overscroll-contain touch-pan-y">
            {filteredAlternatives.map((cand) => {
              const isAlt = altIds.has(cand.id);
              return (
                <button
                  key={cand.id}
                  type="button"
                  onClick={() => {
                    onReplaceExercise(cand);
                    setShowReplaceModal(false);
                  }}
                  className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-left hover:border-[var(--accent)] cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {cand.name}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {EQUIPMENT_LABELS[cand.equipment]}
                    </p>
                  </div>
                  {isAlt && <Badge variant="accent">Альтернатива</Badge>}
                </button>
              );
            })}
          </div>
        </div>
      </ModalDialog>
    </Card>
  );
}
