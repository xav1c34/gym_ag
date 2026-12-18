import { useMass } from '@/hooks/useMass';
import { orderSets } from '@/utils/workout';
import {
  AlertTriangle,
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
import { NumericInput } from '@/components/ui/NumericInput';
import { ExercisePickerContent } from '@/components/ExercisePickerContent';
import { ExerciseFormModal } from '@/features/program/ExerciseFormModal';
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
import { convertLegPressWeightOnModeSwitch, getLegPressBreakdown } from '@/utils/weight';

// During a long press, preview the repeated steps and commit once on release.
function StepButton({ label, delta, preview, commit }: {
  label: string;
  delta: number;
  preview: (delta: number) => void;
  commit: (delta: number) => void;
}) {
  const count = React.useRef(0);
  const timer = React.useRef<number | undefined>(undefined);
  const cancel = () => window.clearTimeout(timer.current);
  React.useEffect(() => cancel, []);
  return <Button size="icon" variant="secondary" className="w-11 shrink-0 touch-none text-lg"
    aria-label={label}
    onContextMenu={e => e.preventDefault()}
    onPointerDown={e => {
      if (!e.isPrimary || e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      count.current = 0;
      const repeat = () => {
        preview(++count.current * delta);
        timer.current = window.setTimeout(repeat, 140);
      };
      timer.current = window.setTimeout(repeat, 420);
    }}
    onPointerCancel={() => {cancel(); count.current = 0; preview(0);}}
    onLostPointerCapture={cancel}
    onPointerUp={() => {
      cancel();
      if (count.current) commit(delta * count.current);
    }}
    onClick={e => {
      if (e.detail === 0 || !count.current) commit(delta);
      count.current = 0;
    }}>{delta < 0 ? '−' : '+'}</Button>;
}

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
  focus: boolean;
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
  canRemove, focus
}: SetRowDraftProps) {
  const mass = useMass();
  const [weightInput, setWeightInput] = React.useState(String(mass.display(setItem.weight)));
  const [repsInput, setRepsInput] = React.useState(String(setItem.reps));
  const [showMeta, setShowMeta] = React.useState(false);

  React.useEffect(() => {
    setWeightInput(String(mass.display(setItem.weight)));
  }, [setItem.weight, mass]);

  React.useEffect(() => {
    setRepsInput(String(setItem.reps));
  }, [setItem.reps]);

  const commitWeight = (raw: string) => {
    const n = mass.parse(raw, setItem.weight);
    const reference = setItem.weight || previousMatch?.weight || 0;
    if (n === null || n < 0 || n > 2000 ||
        (n !== setItem.weight && ((reference > 0 && n > reference * 2.5) || n >= 400) &&
        !window.confirm('Проверьте вес · ' + mass.label(n) + '. Сохранить?'))) {
      setWeightInput(String(mass.display(setItem.weight)));
      return;
    }
    setWeightInput(String(mass.display(n)));
    if (n !== setItem.weight) onUpdate(setItem.id, {weight:n});
  };

  const adjusted = (delta: number) => Math.min(2000, Math.max(0, Number((setItem.weight + delta).toFixed(8))));
  const adjustWeight = (delta: number) => {
    const next = adjusted(delta);
    setWeightInput(String(mass.display(next)));
    if (next !== setItem.weight) onUpdate(setItem.id, { weight: next });
  };
  const previewWeight = (delta: number) => setWeightInput(String(mass.display(adjusted(delta))));
  const previewReps = (delta: number) => setRepsInput(String(Math.max(1,Math.min(500, setItem.reps + delta))));
  const commitReps = (raw: string) => {
    const n = parseLocalizedNumber(raw);
    if (!n || !Number.isInteger(n) || n < 1 || n > 500 ||
      (n > Math.max(50, setItem.reps * 3) && !window.confirm('Проверьте количество повторений · ' + n + '. Сохранить?'))) {
      setRepsInput(String(setItem.reps));
      return;
    }
    setRepsInput(String(n));
    if (n !== setItem.reps) onUpdate(setItem.id, {reps:n});
  };

  const baseLabel = setItem.setType === 'warmup' ? 'Р' + setItem.setNumber : String(setItem.setNumber);
  const setLabel = unilateral
    ? `${baseLabel}${setItem.side === 'left' ? 'Л' : setItem.side === 'right' ? 'П' : ''}`
    : baseLabel;

  const prevLabel = previousMatch
    ? `${formatNumber(mass.display(previousMatch.weight), 2)}×${previousMatch.reps}`
    : '—';

  const typeBadge =
    setItem.setType === 'warmup' ? 'Р' : setItem.setType === 'dropset' ? 'Д' : null;

  return (
    <div
      className={`set-editor rounded-2xl border p-2.5 transition-colors ${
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

          {!focus && <button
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
          </button>}
        </div>
      </div>

      {/* Inputs row: Weight (+/-) | Reps | RIR */}
      <div className="grid grid-cols-[minmax(0,1fr)_65px] gap-1.5">
        <div className="col-span-2 min-w-0">
          <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
            Вес ({mass.unit})
          </label>
          <div className="flex items-center gap-1">
            <StepButton label={`Уменьшить вес подхода ${setLabel} на ${mass.label(step)}, ${exerciseName}`} delta={-step} preview={previewWeight} commit={adjustWeight} />
            <input
              type="text"
              inputMode="decimal"
              aria-label={`Вес (${mass.unit}), подход ${setLabel}, ${exerciseName}`}
              value={weightInput}
              onFocus={e => e.currentTarget.select()}
              onChange={(e) => setWeightInput(e.target.value)}
              onBlur={() => commitWeight(weightInput)}
              className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 text-center font-semibold tabular-nums"
            />
            <StepButton label={`Увеличить вес подхода ${setLabel} на ${mass.label(step)}, ${exerciseName}`} delta={step} preview={previewWeight} commit={adjustWeight} />
          </div>
        </div>

        <div className="min-w-0">
          <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
            Повт.
          </label>
          <div className="flex items-center gap-1">
            <StepButton label="Уменьшить повторы" delta={-1} preview={previewReps}
              commit={delta => commitReps(String(Math.max(1,setItem.reps + delta)))} />
            <input type="text" inputMode="numeric"
              aria-label={`Повторения, подход ${setLabel}, ${exerciseName}`}
              onFocus={e => e.currentTarget.select()}
              value={repsInput} onChange={(e) => setRepsInput(e.target.value)}
              onBlur={() => commitReps(repsInput)}
              className="min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-center font-semibold tabular-nums" />
            <StepButton label="Добавить повтор" delta={1} preview={previewReps}
              commit={delta => commitReps(String(setItem.reps + delta))} />
          </div>
        </div>

        <div className="min-w-0">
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

      <div className="mt-2 grid grid-cols-5 gap-1" role="group" aria-label="Быстрый выбор RIR">
        {[0,1,2,3,4].map(n => <Button key={n} size="sm" className="min-w-0 px-0"
          aria-pressed={setItem.rir === n} variant={setItem.rir === n ? 'primary' : 'secondary'}
          onClick={() => onUpdate(setItem.id, {rir: setItem.rir === n ? null : n})}>
          {n}
        </Button>)}
      </div>
      {focus && <Button className="mt-3 w-full" size="lg" variant={setItem.completed ? 'secondary' : 'primary'}
        onClick={() => onToggleComplete(setItem)}>
        {setItem.completed ? 'Снять отметку' : 'Записать ' + mass.label(setItem.weight) + ' × ' + setItem.reps}
      </Button>}

      {setItem.weightMode === 'plates_only' && (
        <p className="mt-1.5 text-[11px] text-[var(--text-secondary)] tabular-nums">
          Суммарно с платформой ({mass.label(setItem.equipmentBaseWeight)}):{' '}
          <strong className="text-[var(--text-primary)]">
            {mass.label(setItem.weight + setItem.equipmentBaseWeight)}
          </strong>
        </p>
      )}
      {setItem.weightMode === 'total_with_platform' && (
        <p className="mt-1.5 text-[11px] text-[var(--text-secondary)] tabular-nums">
          Вес блинов (без платформы {mass.label(setItem.equipmentBaseWeight)}):{' '}
          <strong className="text-[var(--text-primary)]">
            {mass.label(Math.max(0, setItem.weight - setItem.equipmentBaseWeight))}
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
  focusedId?: string;
  onBusy: () => void;
  exerciseSnapshot: SessionExerciseSnapshot;
  libraryExercise?: Exercise;
  allExercises: Exercise[];
  sets: ExerciseSet[];
  previousSets: ExerciseSet[];
  loadCompletedSets: () => Promise<ExerciseSet[]>;
  activeExerciseIds?: string[];
  anthropometryNotes?: string;
  progression: ProgressionRecommendation;
  plateau: PlateauAnalysisResult;
  recordSummary?: ExerciseRecordSummary;
  equipmentVariants: EquipmentVariant[];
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
  focusedId, onBusy,
  exerciseSnapshot,
  libraryExercise,
  allExercises,
  sets,
  previousSets,
  loadCompletedSets,
  activeExerciseIds = [],
  anthropometryNotes = '',
  progression,
  plateau,
  recordSummary,
  equipmentVariants,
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
  const mass = useMass();
  const aiConfig = useAppStore((s) => s.aiConfig);
  const hasAiEnabled = useAppStore((s) => s.hasAiEnabled);

  const [showInfo, setShowInfo] = React.useState(false);
  const [showReplaceModal, setShowReplaceModal] = React.useState(false);
  const [showCustomReplaceModal, setShowCustomReplaceModal] = React.useState(false);
  const [customReplaceInitialName, setCustomReplaceInitialName] = React.useState('');
  const [showLegPressSettings, setShowLegPressSettings] = React.useState(false);
  const [noteDraft, setNoteDraft] = React.useState<string | null>(null);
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
    String(mass.display(exerciseSnapshot.equipmentBaseWeight))
  );
  const [lpMode, setLpMode] = React.useState<WeightMode>(exerciseSnapshot.weightMode);
  const [lpVariantId, setLpVariantId] = React.useState(exerciseSnapshot.equipmentVariantId);
  const [lpVariantName, setLpVariantName] = React.useState(
    exerciseSnapshot.equipmentVariantName
  );

  React.useEffect(() => {
    setLpMeta(exerciseSnapshot.legPressMeta ?? {});
    setLpPlatformStr(String(mass.display(exerciseSnapshot.equipmentBaseWeight)));
    setLpMode(exerciseSnapshot.weightMode);
    setLpVariantId(exerciseSnapshot.equipmentVariantId);
    setLpVariantName(exerciseSnapshot.equipmentVariantName);
  }, [exerciseSnapshot, mass]);

  const orderedSets = orderSets(sets);
  const visibleSets = focusedId ? orderedSets.filter(s => s.id === focusedId) : orderedSets;

  const lastWorkingWeight = previousSets
    .filter((s) => s.setType === 'working' && s.completed)
    .reduce((acc, s) => Math.max(acc, s.weight), 0);

  const isLegPress =
    exerciseSnapshot.equipment === 'leg_press' ||
    exerciseSnapshot.weightMode === 'plates_only' ||
    exerciseSnapshot.weightMode === 'total_with_platform';

  const latestWorkingSet = visibleSets.find(s => !s.completed && s.setType === 'working') ?? visibleSets[0];
  const lpBreakdown =
    isLegPress && latestWorkingSet
      ? getLegPressBreakdown(
          latestWorkingSet.weight,
          latestWorkingSet.weightMode,
          latestWorkingSet.equipmentBaseWeight
        )
      : null;

  const altIds = React.useMemo(
    () => new Set(libraryExercise?.alternativeExerciseIds ?? []),
    [libraryExercise]
  );
  const replaceExcludeIds = React.useMemo(
    () => new Set([exerciseSnapshot.exerciseId]),
    [exerciseSnapshot.exerciseId]
  );

  return (
    <Card className={exerciseSnapshot.skipped ? 'opacity-65' : focusedId ? 'focus-card p-2.5' : ''}>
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
            {exerciseSnapshot.targetRir != null && <>· RIR {exerciseSnapshot.targetRir} </>}· Отдых {exerciseSnapshot.restSeconds}с · {EQUIPMENT_LABELS[exerciseSnapshot.equipment]}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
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

      {focusedId && <div className="focus-hint mt-1 flex items-center justify-between gap-1">
        <p className="text-xs text-[var(--accent-text)]">{progression.status === 'insufficient_data' ? 'Первое выполнение' : progression.headline}</p>
        <Button size="sm" variant="secondary" onClick={onBusy}>{exerciseSnapshot.deferred ? 'Вернуть' : 'Занято'}</Button>
      </div>}
      {/* Reference metrics: Last weight | Recommended weight | PR */}
      {!focusedId && !exerciseSnapshot.skipped && (
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="rounded-xl bg-[var(--bg-secondary)] px-3 py-2 text-xs">
            <span className="block text-[11px] text-[var(--text-secondary)]">Прошлый вес</span>
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">
              {lastWorkingWeight > 0 ? `${mass.label(lastWorkingWeight)}` : 'Нет данных'}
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
                ? `${mass.label(recordSummary.maxWeight.weight)} × ${recordSummary.maxWeight.reps}`
                : 'Пока не установлен'}
            </span>
          </div>
        </div>
      )}

      {/* Progression rationale & plateau alert */}
      {!focusedId && !exerciseSnapshot.skipped && progression.status !== 'insufficient_data' && (
        <p className="mt-2 text-xs text-[var(--text-secondary)]">{progression.reason}</p>
      )}

      {!focusedId && !exerciseSnapshot.skipped && plateau.plateauDetected && (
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
        <div className="platform-setup mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-semibold text-[var(--text-primary)]">
                {exerciseSnapshot.equipmentVariantName}
              </span>
              {lpBreakdown && (
                <p className="mt-0.5 text-[var(--text-secondary)] tabular-nums">
                  Блины: <strong>{mass.label(lpBreakdown.platesKg)}</strong> · Платформа:{' '}
                  <strong>{mass.label(lpBreakdown.platformKg)}</strong> · Итого:{' '}
                  <strong className="text-[var(--accent-text)]">{mass.label(lpBreakdown.totalKg)}</strong>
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
                    Вес пустой платформы ({mass.unit})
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
                        setLpPlatformStr(String(mass.display(chosen.baseWeight)));
                        setLpMode(chosen.defaultWeightMode);
                        setLpMeta(chosen.legPressMeta ?? {});
                      }
                    }}
                  >
                    {equipmentVariants.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({mass.label(v.baseWeight)})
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
                    const parsedBase = mass.parse(lpPlatformStr, exerciseSnapshot.equipmentBaseWeight);
                    if (parsedBase === null || parsedBase < 0 || parsedBase > 500) {
                      window.alert('Проверьте массу платформы');
                      return;
                    }
                    const preview = sets.filter(row => !row.completed).map(row => {
                      const next = convertLegPressWeightOnModeSwitch(row.weight, row.weightMode, lpMode,
                        row.weightMode === 'plates_only' ? row.equipmentBaseWeight : parsedBase);
                      return mass.label(row.weight) + ' → ' + mass.label(next);
                    });
                    if (!window.confirm('Изменятся только незавершённые подходы. Выполненные сохранят исходный вес и тренажёр. ' + preview.join(' · '))) return;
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
        <div className="set-list mt-1 space-y-2">
          {visibleSets.map((setItem) => {
            const prevMatch =
              previousSets.find(
                (p) => p.setNumber === setItem.setNumber && p.side === setItem.side
              ) ?? previousSets.find((p) => p.setNumber === setItem.setNumber);

            return (
              <SetRow
                key={setItem.id}
                focus={!!focusedId}
                exerciseName={exerciseSnapshot.exerciseName}
                setItem={setItem}
                previousMatch={setItem.setType === 'working' ? prevMatch : undefined}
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
              <NumericInput
                min={15}
                max={600}
                integer
                fallbackValue={90}
                value={exerciseSnapshot.restSeconds}
                onCommit={(val) => onUpdateRestSeconds(val)}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">
              Заметка к упражнению
            </label>
            <Textarea
              value={noteDraft ?? exerciseSnapshot.notes}
              onChange={event => {
                const text = event.target.value;
                setNoteDraft(text);
                onUpdateNotes(text);
              }}
              onBlur={() => setNoteDraft(null)}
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

        {!focusedId && !exerciseSnapshot.skipped && <Button size="sm" variant="secondary" onClick={onBusy}>
          {exerciseSnapshot.deferred ? 'Вернуть в очередь' : 'Занято'}
        </Button>}
        <Button id={'replace-' + exerciseSnapshot.id} variant="ghost" size="sm" onClick={() => setShowReplaceModal(true)}>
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
        description={`${EQUIPMENT_LABELS[exerciseSnapshot.equipment]} · шаг ${mass.label(exerciseSnapshot.weightIncrement)}`}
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
                        completedSets: await loadCompletedSets(),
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
                          ~{mass.label(sug.suggestedWeightKg)}
                        </Badge>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <ExercisePickerContent
            exercises={allExercises}
            search={replaceSearch}
            onSearchChange={setReplaceSearch}
            prioritizeIds={altIds}
            excludeIds={replaceExcludeIds}
            onSelect={(cand) => {
              onReplaceExercise(cand);
              setShowReplaceModal(false);
            }}
            onRequestCreateCustom={(suggested) => {
              setCustomReplaceInitialName(suggested);
              setShowReplaceModal(false);
              setShowCustomReplaceModal(true);
            }}
          />
        </div>
      </ModalDialog>

      <ExerciseFormModal
        open={showCustomReplaceModal}
        onClose={() => setShowCustomReplaceModal(false)}
        editingExercise={null}
        initialName={customReplaceInitialName}
        onSaved={(savedExercise) => {
          onReplaceExercise(savedExercise);
          setShowCustomReplaceModal(false);
        }}
      />
    </Card>
  );
}
