import { useMass } from '@/hooks/useMass';
import * as React from 'react';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { NumericInput } from '@/components/ui/NumericInput';
import { DEFAULT_WEIGHT_INCREMENTS, EQUIPMENT_LABELS, MUSCLE_LABELS } from '@/data/labels';
import { db } from '@/db/database';
import { createExercise, updateExercise } from '@/db/repositories';
import { useAppStore } from '@/stores/appStore';
import type {
  EquipmentType,
  Exercise,
  MovementType,
  MuscleGroup,
  WeightMode
} from '@/types';

interface ExerciseFormModalProps {
  open: boolean;
  onClose: () => void;
  editingExercise: Exercise | null;
  initialName?: string;
  onSaved?: (exercise: Exercise) => void | Promise<void>;
}

const DEFAULT_REST_BY_EQUIPMENT: Record<EquipmentType, number> = {
  barbell: 150,
  smith: 150,
  leg_press: 180,
  hammer: 150,
  machine: 120,
  cable: 90,
  dumbbell: 90,
  bodyweight: 90,
  other: 90
};

export function ExerciseFormModal({
  open,
  onClose,
  editingExercise,
  initialName = '',
  onSaved
}: ExerciseFormModalProps) {
  const mass = useMass();
  const increments = useAppStore(s => s.settings?.defaultWeightIncrements ?? DEFAULT_WEIGHT_INCREMENTS);
  const pushToast = useAppStore((s) => s.pushToast);
  const nameRef = React.useRef<HTMLInputElement>(null);

  const [name, setName] = React.useState('');
  const [aliasesText, setAliasesText] = React.useState('');
  const [primaryMuscle, setPrimaryMuscle] = React.useState<MuscleGroup>('chest');
  const [secondaryMuscles, setSecondaryMuscles] = React.useState<MuscleGroup[]>([]);
  const [equipment, setEquipment] = React.useState<EquipmentType>('machine');
  const [movementType, setMovementType] = React.useState<MovementType>('compound');
  const [unilateral, setUnilateral] = React.useState(false);
  const [weightMode, setWeightMode] = React.useState<WeightMode>('standard');
  const [baseWeight, setBaseWeight] = React.useState(0);
  const [step, setStep] = React.useState(2.5);
  const [minReps, setMinReps] = React.useState(8);
  const [maxReps, setMaxReps] = React.useState(12);
  const [restSeconds, setRestSeconds] = React.useState(120);
  const [instructions, setInstructions] = React.useState('');
  const [commonMistakes, setCommonMistakes] = React.useState('');

  const [touchedName, setTouchedName] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);
  const [stepManuallySet, setStepManuallySet] = React.useState(false);
  const [restManuallySet, setRestManuallySet] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setTouchedName(false);
    setSubmitted(false);

    if (editingExercise) {
      setName(editingExercise.name);
      setAliasesText((editingExercise.aliases ?? []).join(', '));
      setPrimaryMuscle(editingExercise.primaryMuscles[0] ?? 'chest');
      setSecondaryMuscles(
        editingExercise.secondaryMuscles.filter(
          (m) => m !== (editingExercise.primaryMuscles[0] ?? 'chest')
        )
      );
      setEquipment(editingExercise.equipment);
      setMovementType(editingExercise.movementType);
      setUnilateral(editingExercise.unilateral);
      setWeightMode(editingExercise.weightMode);
      setBaseWeight(editingExercise.equipmentBaseWeight);
      setStep(editingExercise.weightIncrement);
      setMinReps(editingExercise.recommendedRepRange.min);
      setMaxReps(editingExercise.recommendedRepRange.max);
      setRestSeconds(editingExercise.defaultRestSeconds);
      setInstructions(editingExercise.instructions);
      setCommonMistakes(editingExercise.commonMistakes);
      setStepManuallySet(true);
      setRestManuallySet(true);
    } else {
      setName(initialName);
      setAliasesText('');
      setPrimaryMuscle('chest');
      setSecondaryMuscles([]);
      setEquipment('machine');
      setMovementType('compound');
      setUnilateral(false);
      setWeightMode('standard');
      setBaseWeight(0);
      setStep(increments.machine);
      setMinReps(8);
      setMaxReps(12);
      setRestSeconds(DEFAULT_REST_BY_EQUIPMENT.machine);
      setInstructions('');
      setCommonMistakes('');
      setStepManuallySet(false);
      setRestManuallySet(false);
    }
  }, [open, editingExercise, initialName]);

  const handleEquipmentChange = (nextEq: EquipmentType) => {
    setEquipment(nextEq);
    if (!editingExercise) {
      if (!stepManuallySet) {
        setStep(increments[nextEq] ?? 2.5);
      }
      if (!restManuallySet) {
        setRestSeconds(DEFAULT_REST_BY_EQUIPMENT[nextEq] ?? 120);
      }
      if (nextEq === 'leg_press') {
        setWeightMode('plates_only');
      } else if (nextEq === 'bodyweight') {
        setWeightMode('bodyweight_plus_added');
      } else {
        setWeightMode('standard');
      }
    }
  };

  const nameError = (touchedName || submitted) && !name.trim() ? 'Укажите название упражнения.' : '';

  const showBaseWeightField =
    weightMode === 'plates_only' || weightMode === 'total_with_platform' || baseWeight > 0;

  const hasExtraDetails = Boolean(
    editingExercise?.aliases?.length ||
      editingExercise?.instructions?.trim() ||
      editingExercise?.commonMistakes?.trim()
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!name.trim()) {
      nameRef.current?.focus();
      return;
    }

    setSaving(true);
    try {
      const parsedAliases = Array.from(
        new Set(
          aliasesText
            .split(/[,;\n]+/)
            .map((s) => s.trim())
            .filter(Boolean)
        )
      );
      const safeMinReps = Math.max(1, Math.min(100, Math.round(minReps)));
      const safeMaxReps = Math.max(safeMinReps, Math.min(100, Math.round(maxReps)));

      const payload = {
        name: name.trim(),
        aliases: parsedAliases,
        primaryMuscles: [primaryMuscle],
        secondaryMuscles: secondaryMuscles.filter((m) => m !== primaryMuscle),
        equipment,
        movementType,
        unilateral,
        weightMode,
        equipmentBaseWeight: Math.max(0, Math.min(500, baseWeight)),
        weightIncrement: Math.max(0.25, Math.min(50, step)),
        recommendedRepRange: {
          min: safeMinReps,
          max: safeMaxReps
        },
        instructions:
          instructions.trim() || 'Выполняйте подконтрольно в рабочей амплитуде без рывков.',
        commonMistakes:
          commonMistakes.trim() || 'Следите за нейтральной спиной и контролем опускания веса.',
        defaultRestSeconds: Math.max(15, Math.min(600, Math.round(restSeconds))),
        alternativeExerciseIds: editingExercise?.alternativeExerciseIds ?? [],
        archived: editingExercise?.archived ?? false
      };

      let saved: Exercise;
      if (editingExercise) {
        await updateExercise(editingExercise.id, payload, db);
        saved = {
          ...editingExercise,
          ...payload,
          updatedAt: new Date().toISOString()
        };
        pushToast({ title: 'Упражнение обновлено', tone: 'success' });
      } else {
        saved = await createExercise(payload, db);
        pushToast({ title: `Добавлено: ${saved.name}`, tone: 'success' });
      }

      onClose();
      await onSaved?.(saved);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={editingExercise ? 'Редактировать упражнение' : 'Новое упражнение'}
      description="Параметры шага, диапазона и синонимы можно изменить позже в любое время."
    >
      <form noValidate onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
        <div>
          <label htmlFor="ex-form-name" className="mb-1 block text-xs text-[var(--text-secondary)]">
            Название <span aria-hidden="true">*</span>
          </label>
          <Input
            ref={nameRef}
            id="ex-form-name"
            name="exerciseName"
            required
            placeholder="Напр. Жим в рычажном тренажёре сидя"
            value={name}
            aria-invalid={nameError ? 'true' : 'false'}
            aria-describedby={nameError ? 'ex-form-name-err' : undefined}
            onBlur={() => setTouchedName(true)}
            onChange={(e) => setName(e.target.value)}
          />
          {nameError && (
            <p id="ex-form-name-err" className="mt-1 text-[11px] text-[var(--error)]">
              {nameError}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label htmlFor="ex-form-primary" className="mb-1 block text-xs text-[var(--text-secondary)]">
              Основная мышца
            </label>
            <Select
              id="ex-form-primary"
              value={primaryMuscle}
              onChange={(e) => {
                const next = e.target.value as MuscleGroup;
                setPrimaryMuscle(next);
                setSecondaryMuscles((prev) => prev.filter((m) => m !== next));
              }}
            >
              {Object.entries(MUSCLE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label htmlFor="ex-form-eq" className="mb-1 block text-xs text-[var(--text-secondary)]">
              Оборудование
            </label>
            <Select
              id="ex-form-eq"
              value={equipment}
              onChange={(e) => handleEquipmentChange(e.target.value as EquipmentType)}
            >
              {Object.entries(EQUIPMENT_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {/* Secondary muscles multi-select chips */}
        <div>
          <span className="mb-1.5 block text-xs text-[var(--text-secondary)]">
            Второстепенные мышцы (необязательно)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(Object.entries(MUSCLE_LABELS) as Array<[MuscleGroup, string]>)
              .filter(([k]) => k !== primaryMuscle)
              .map(([k, label]) => {
                const active = secondaryMuscles.includes(k);
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setSecondaryMuscles((prev) =>
                        active ? prev.filter((m) => m !== k) : [...prev, k]
                      )
                    }
                    className={`min-h-[44px] rounded-xl border px-2.5 text-xs cursor-pointer ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-muted)] text-[var(--accent-text)] font-medium'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
          </div>
        </div>

        {/* Movement type + Weight mode */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <span className="mb-1 block text-xs text-[var(--text-secondary)]">Тип движения</span>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-1">
              {(
                [
                  ['compound', 'Базовое'],
                  ['isolation', 'Изоляция']
                ] as Array<[MovementType, string]>
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  aria-pressed={movementType === val}
                  onClick={() => setMovementType(val)}
                  className={`min-h-[36px] rounded-lg text-xs font-medium cursor-pointer ${
                    movementType === val
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)] font-semibold'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="ex-form-wmode" className="mb-1 block text-xs text-[var(--text-secondary)]">
              Способ учёта веса
            </label>
            <Select
              id="ex-form-wmode"
              value={weightMode}
              onChange={(e) => setWeightMode(e.target.value as WeightMode)}
            >
              <option value="standard">Стандартный вес</option>
              <option value="plates_only">Только блины (+ платформа)</option>
              <option value="total_with_platform">Блины + платформа</option>
              <option value="bodyweight_plus_added">Доп. отягощение к СВ</option>
            </Select>
          </div>
        </div>

        {showBaseWeightField && (
          <div>
            <label htmlFor="ex-form-basew" className="mb-1 block text-xs text-[var(--text-secondary)]">
              Вес пустой платформы / каретки ({mass.unit})
            </label>
            <NumericInput
              id="ex-form-basew"
              value={mass.display(baseWeight)}
              min={0}
              max={mass.display(500)}
              onCommit={v => setBaseWeight(mass.kg(v))}
            />
          </div>
        )}

        {/* Progression & defaults */}
        <div className="grid grid-cols-4 gap-2">
          <div>
            <label htmlFor="ex-form-step" className="mb-1 block text-[11px] text-[var(--text-secondary)]">
              Шаг ({mass.unit})
            </label>
            <NumericInput
              id="ex-form-step"
              value={mass.display(step)}
              min={mass.display(0.25)}
              max={mass.display(50)}
              fallbackValue={mass.display(2.5)}
              onCommit={(val) => {
                setStepManuallySet(true);
                setStep(mass.kg(val));
              }}
            />
          </div>
          <div>
            <label htmlFor="ex-form-minr" className="mb-1 block text-[11px] text-[var(--text-secondary)]">
              Мин повт.
            </label>
            <NumericInput
              id="ex-form-minr"
              value={minReps}
              min={1}
              max={100}
              integer
              fallbackValue={8}
              onCommit={setMinReps}
            />
          </div>
          <div>
            <label htmlFor="ex-form-maxr" className="mb-1 block text-[11px] text-[var(--text-secondary)]">
              Макс повт.
            </label>
            <NumericInput
              id="ex-form-maxr"
              value={maxReps}
              min={1}
              max={100}
              integer
              fallbackValue={12}
              onCommit={setMaxReps}
            />
          </div>
          <div>
            <label htmlFor="ex-form-rest" className="mb-1 block text-[11px] text-[var(--text-secondary)]">
              Отдых (с)
            </label>
            <NumericInput
              id="ex-form-rest"
              value={restSeconds}
              min={15}
              max={600}
              integer
              fallbackValue={120}
              onCommit={(val) => {
                setRestManuallySet(true);
                setRestSeconds(val);
              }}
            />
          </div>
        </div>

        <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={unilateral}
            onChange={(e) => setUnilateral(e.target.checked)}
          />
          <span>Одностороннее упражнение (левая и правая стороны отдельно)</span>
        </label>

        {/* Optional details: search aliases + technique + mistakes */}
        <details
          open={hasExtraDetails}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-xs"
        >
          <summary className="cursor-pointer font-medium text-[var(--accent-text)]">
            Дополнительно: синонимы для поиска, техника и ошибки
          </summary>
          <div className="mt-3 space-y-2.5 border-t border-[var(--border-subtle)] pt-2.5">
            <div>
              <label htmlFor="ex-form-aliases" className="mb-1 block text-xs text-[var(--text-secondary)]">
                Альтернативные названия / теги (через запятую)
              </label>
              <Input
                id="ex-form-aliases"
                placeholder="Напр. бабочка, пек дек, сведение рук"
                value={aliasesText}
                onChange={(e) => setAliasesText(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="ex-form-inst" className="mb-1 block text-xs text-[var(--text-secondary)]">
                Техника выполнения
              </label>
              <Textarea
                id="ex-form-inst"
                placeholder="Краткие ориентиры по посадке и движению..."
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="ex-form-mistakes" className="mb-1 block text-xs text-[var(--text-secondary)]">
                Типичные ошибки
              </label>
              <Textarea
                id="ex-form-mistakes"
                placeholder="Напр. рывки корпусом, неполная амплитуда..."
                value={commonMistakes}
                onChange={(e) => setCommonMistakes(e.target.value)}
              />
            </div>
          </div>
        </details>

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {editingExercise ? 'Сохранить' : 'Создать упражнение'}
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}
