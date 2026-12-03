import { useLiveQuery } from 'dexie-react-hooks';
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  Copy,
  Edit3,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Wand2
} from 'lucide-react';
import * as React from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { ModalDialog } from '@/components/ui/ModalDialog';
import {
  EQUIPMENT_LABELS,
  MUSCLE_LABELS,
  WEEKDAY_SHORT_LABELS,
  WEEKLY_TARGET_MUSCLE_GROUPS
} from '@/data/labels';
import { createId, db } from '@/db/database';
import {
  createExercise,
  createTemplate,
  deleteExerciseFromLibrary,
  deleteTemplate,
  duplicateTemplate,
  saveTemplate,
  updateExercise
} from '@/db/repositories';
import { AiProgramGeneratorModal } from '@/features/ai/AiProgramGeneratorModal';
import { ProgramPresetsModal } from '@/features/program/ProgramPresetsModal';
import { useAppStore } from '@/stores/appStore';
import type {
  EquipmentType,
  Exercise,
  MovementType,
  MuscleGroup,
  TemplateExerciseItem,
  WeightMode,
  WorkoutTemplate
} from '@/types';
import { countTemplateWorkingSets } from '@/utils/metrics';
import { computePlannedProgramMuscleVolume } from '@/utils/muscleVolume';
import { formatNumber, parseLocalizedNumber } from '@/utils/validation';

export function ProgramPage() {
  const pushToast = useAppStore((s) => s.pushToast);
  const refreshSettingsAndActive = useAppStore((s) => s.refreshSettingsAndActive);
  const hasAiEnabled = useAppStore((s) => s.hasAiEnabled);

  const [tab, setTab] = React.useState<'program' | 'library'>('program');

  const templates = useLiveQuery(
    async () => (await db.workoutTemplates.toArray()).toSorted((a, b) => a.cycleOrder - b.cycleOrder),
    [],
    []
  );
  const exercises = useLiveQuery(
    async () => (await db.exercises.toArray()).toSorted((a, b) => a.name.localeCompare(b.name, 'ru')),
    [],
    []
  );

  // Program state
  const [editingTemplate, setEditingTemplate] = React.useState<WorkoutTemplate | null>(null);
  const [showCreateDayModal, setShowCreateDayModal] = React.useState(false);
  const [showPresetsModal, setShowPresetsModal] = React.useState(false);
  const [showAiGenerator, setShowAiGenerator] = React.useState(false);
  const [newDayName, setNewDayName] = React.useState('');
  const [newDayDesc, setNewDayDesc] = React.useState('');
  const [exercisePickerTarget, setExercisePickerTarget] = React.useState<{
    templateId: string;
    replaceItemId?: string;
  } | null>(null);
  const [pickerSearch, setPickerSearch] = React.useState('');

  // Library state
  const [libSearch, setLibSearch] = React.useState('');
  const [libMuscleFilter, setLibMuscleFilter] = React.useState<string>('all');
  const [libEquipmentFilter, setLibEquipmentFilter] = React.useState<string>('all');
  const [showArchived, setShowArchived] = React.useState(false);
  const [editingExercise, setEditingExercise] = React.useState<Exercise | null>(null);
  const [showExerciseForm, setShowExerciseForm] = React.useState(false);
  const [exFormState, setExFormState] = React.useState<{
    name: string;
    primaryMuscle: MuscleGroup;
    secondaryMuscle: string;
    equipment: EquipmentType;
    movementType: MovementType;
    unilateral: boolean;
    weightMode: WeightMode;
    baseWeight: string;
    step: string;
    minReps: string;
    maxReps: string;
    restSeconds: string;
    instructions: string;
    commonMistakes: string;
  }>({
    name: '',
    primaryMuscle: 'chest',
    secondaryMuscle: '',
    equipment: 'machine',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    baseWeight: '0',
    step: '2.5',
    minReps: '8',
    maxReps: '12',
    restSeconds: '120',
    instructions: '',
    commonMistakes: ''
  });

  const exerciseMap = React.useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const plannedVolume = React.useMemo(
    () => computePlannedProgramMuscleVolume(templates, exercises),
    [templates, exercises]
  );

  const openNewExerciseForm = () => {
    setEditingExercise(null);
    setExFormState({
      name: '',
      primaryMuscle: 'chest',
      secondaryMuscle: '',
      equipment: 'machine',
      movementType: 'compound',
      unilateral: false,
      weightMode: 'standard',
      baseWeight: '0',
      step: '2.5',
      minReps: '8',
      maxReps: '12',
      restSeconds: '120',
      instructions: '',
      commonMistakes: ''
    });
    setShowExerciseForm(true);
  };

  const openEditExerciseForm = (ex: Exercise) => {
    setEditingExercise(ex);
    setExFormState({
      name: ex.name,
      primaryMuscle: ex.primaryMuscles[0] ?? 'chest',
      secondaryMuscle: ex.secondaryMuscles[0] ?? '',
      equipment: ex.equipment,
      movementType: ex.movementType,
      unilateral: ex.unilateral,
      weightMode: ex.weightMode,
      baseWeight: String(ex.equipmentBaseWeight),
      step: String(ex.weightIncrement),
      minReps: String(ex.recommendedRepRange.min),
      maxReps: String(ex.recommendedRepRange.max),
      restSeconds: String(ex.defaultRestSeconds),
      instructions: ex.instructions,
      commonMistakes: ex.commonMistakes
    });
    setShowExerciseForm(true);
  };

  const handleSaveExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exFormState.name.trim()) return;

    const payload = {
      name: exFormState.name.trim(),
      primaryMuscles: [exFormState.primaryMuscle],
      secondaryMuscles: exFormState.secondaryMuscle
        ? [exFormState.secondaryMuscle as MuscleGroup]
        : [],
      equipment: exFormState.equipment,
      movementType: exFormState.movementType,
      unilateral: exFormState.unilateral,
      weightMode: exFormState.weightMode,
      equipmentBaseWeight: Math.max(0, parseLocalizedNumber(exFormState.baseWeight) ?? 0),
      weightIncrement: Math.max(0.25, parseLocalizedNumber(exFormState.step) ?? 2.5),
      recommendedRepRange: {
        min: Math.max(1, Math.round(parseLocalizedNumber(exFormState.minReps) ?? 8)),
        max: Math.max(1, Math.round(parseLocalizedNumber(exFormState.maxReps) ?? 12))
      },
      instructions: exFormState.instructions.trim() || 'Выполняйте подконтрольно с полной амплитудой.',
      commonMistakes: exFormState.commonMistakes.trim() || 'Следите за нейтральной спиной и отсутствием рывков.',
      defaultRestSeconds: Math.max(15, Math.round(parseLocalizedNumber(exFormState.restSeconds) ?? 120)),
      alternativeExerciseIds: editingExercise?.alternativeExerciseIds ?? [],
      archived: editingExercise?.archived ?? false
    };

    if (editingExercise) {
      await updateExercise(editingExercise.id, payload, db);
      pushToast({ title: 'Упражнение обновлено', tone: 'success' });
    } else {
      await createExercise(payload, db);
      pushToast({ title: 'Упражнение добавлено в библиотеку', tone: 'success' });
    }
    setShowExerciseForm(false);
  };

  const handlePickExerciseForTemplate = async (exercise: Exercise) => {
    if (!exercisePickerTarget) return;
    const tpl = templates.find((t) => t.id === exercisePickerTarget.templateId);
    if (!tpl) return;

    let nextExercises: TemplateExerciseItem[];
    if (exercisePickerTarget.replaceItemId) {
      nextExercises = tpl.exercises.map((item) =>
        item.id === exercisePickerTarget.replaceItemId
          ? {
              ...item,
              exerciseId: exercise.id,
              minReps: exercise.recommendedRepRange.min,
              maxReps: exercise.recommendedRepRange.max,
              restSeconds: exercise.defaultRestSeconds
            }
          : item
      );
    } else {
      nextExercises = [
        ...tpl.exercises,
        {
          id: createId(),
          exerciseId: exercise.id,
          order: tpl.exercises.length,
          targetSets: 3,
          minReps: exercise.recommendedRepRange.min,
          maxReps: exercise.recommendedRepRange.max,
          restSeconds: exercise.defaultRestSeconds,
          targetRir: 2
        }
      ];
    }

    const updated: WorkoutTemplate = { ...tpl, exercises: nextExercises };
    await saveTemplate(updated, db);
    if (editingTemplate?.id === updated.id) {
      setEditingTemplate(updated);
    }
    setExercisePickerTarget(null);
    setPickerSearch('');
  };

  const filteredLibrary = exercises.filter((ex) => {
    if (!showArchived && ex.archived) return false;
    if (
      libMuscleFilter !== 'all' &&
      !ex.primaryMuscles.includes(libMuscleFilter as MuscleGroup) &&
      !ex.secondaryMuscles.includes(libMuscleFilter as MuscleGroup)
    ) {
      return false;
    }
    if (libEquipmentFilter !== 'all' && ex.equipment !== libEquipmentFilter) {
      return false;
    }
    if (libSearch.trim()) {
      const q = libSearch.trim().toLowerCase();
      return (
        ex.name.toLowerCase().includes(q) ||
        EQUIPMENT_LABELS[ex.equipment].toLowerCase().includes(q) ||
        ex.primaryMuscles.some((m) => MUSCLE_LABELS[m].toLowerCase().includes(q))
      );
    }
    return true;
  });

  const filteredPickerExercises = exercises.filter(
    (e) =>
      !e.archived &&
      e.name.toLowerCase().includes(pickerSearch.trim().toLowerCase())
  );

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Программа и база</h1>
        {tab === 'program' ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {hasAiEnabled && (
              <Button variant="secondary" size="sm" onClick={() => setShowAiGenerator(true)}>
                <Wand2 className="h-4 w-4" aria-hidden="true" />
                ИИ-подбор
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={() => setShowPresetsModal(true)}>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Пресеты
            </Button>
            <Button variant="primary" size="sm" onClick={() => setShowCreateDayModal(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Новый день
            </Button>
          </div>
        ) : (
          <Button variant="primary" size="sm" onClick={openNewExerciseForm}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Своё упражнение
          </Button>
        )}
      </header>

      {/* Top segmented switcher */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1">
        <button
          type="button"
          aria-pressed={tab === 'program'}
          onClick={() => setTab('program')}
          className={`min-h-[44px] rounded-xl text-sm font-semibold cursor-pointer ${
            tab === 'program'
              ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          Тренировочные дни
        </button>
        <button
          type="button"
          aria-pressed={tab === 'library'}
          onClick={() => setTab('library')}
          className={`min-h-[44px] rounded-xl text-sm font-semibold cursor-pointer ${
            tab === 'library'
              ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          Упражнения ({exercises.filter((e) => !e.archived).length})
        </button>
      </div>

      {tab === 'program' ? (
        <div className="space-y-3">
          {templates.length === 0 ? (
            <Card className="space-y-3 py-6 text-center">
              <CardTitle>Программа ещё не создана</CardTitle>
              <p className="text-xs text-[var(--text-secondary)]">
                Выберите готовую программу (Full Body A/B/C, Верх/Низ, PPL и др.) или соберите свои тренировочные дни с нуля.
              </p>
              <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-center">
                <Button variant="primary" onClick={() => setShowPresetsModal(true)}>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Выбрать готовый пресет
                </Button>
                {hasAiEnabled && (
                  <Button variant="secondary" onClick={() => setShowAiGenerator(true)}>
                    <Wand2 className="h-4 w-4" aria-hidden="true" />
                    Собрать с ИИ
                  </Button>
                )}
                <Button variant="secondary" onClick={() => setShowCreateDayModal(true)}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Создать тренировочный день
                </Button>
              </div>
            </Card>
          ) : (
            <>
              {templates.map((tpl) => (
                <Card key={tpl.id}>
                  <CardHeader className="mb-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle>{tpl.name}</CardTitle>
                        <Badge variant="accent" className="tabular-nums">
                          {countTemplateWorkingSets(tpl)} подх.
                        </Badge>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {tpl.description || 'Без описания'} ·{' '}
                        {tpl.scheduledDays.length > 0
                          ? tpl.scheduledDays.map((d) => WEEKDAY_SHORT_LABELS[d]).join(', ')
                          : 'Без привязки к дням'}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Редактировать ${tpl.name}`}
                        onClick={() => setEditingTemplate(structuredClone(tpl))}
                      >
                        <Edit3 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Копировать ${tpl.name}`}
                        onClick={async () => {
                          await duplicateTemplate(tpl.id, db);
                          pushToast({ title: 'Шаблон скопирован', tone: 'success' });
                        }}
                      >
                        <Copy className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </CardHeader>

                  <ul className="space-y-1.5 text-xs">
                    {tpl.exercises
                      .toSorted((a, b) => a.order - b.order)
                      .map((item, idx) => {
                        const ex = exerciseMap.get(item.exerciseId);
                        return (
                          <li
                            key={item.id}
                            className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-secondary)] px-3 py-2"
                          >
                            <span className="min-w-0 truncate font-medium text-[var(--text-primary)]">
                              {idx + 1}. {ex?.name ?? 'Удалённое упражнение'}
                            </span>
                            <span className="shrink-0 text-[var(--text-secondary)] tabular-nums">
                              {item.targetSets}×{item.minReps}–{item.maxReps} · {item.restSeconds}с
                            </span>
                          </li>
                        );
                      })}
                  </ul>
                </Card>
              ))}

              {/* Planned Weekly Muscle Volume Summary */}
              <Card>
                <CardHeader className="mb-2">
                  <CardTitle>Плановый недельный объём</CardTitle>
                  <Badge variant="muted">Прямые подходы</Badge>
                </CardHeader>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {plannedVolume
                    .filter((m) => WEEKLY_TARGET_MUSCLE_GROUPS.includes(m.muscle))
                    .map((m) => (
                      <div
                        key={m.muscle}
                        className="flex items-center justify-between rounded-xl bg-[var(--bg-secondary)] px-3 py-2 text-xs"
                      >
                        <span className="truncate text-[var(--text-secondary)]">{m.label}</span>
                        <strong className="ml-2 shrink-0 text-[var(--text-primary)] tabular-nums">
                          {m.directSets}
                        </strong>
                      </div>
                    ))}
                </div>
              </Card>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <search className="space-y-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
                aria-hidden="true"
              />
              <Input
                type="search"
                aria-label="Поиск по библиотеке упражнений"
                placeholder="Поиск упражнения или тренажёра..."
                value={libSearch}
                onChange={(e) => setLibSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Select
                aria-label="Фильтр по мышечной группе"
                value={libMuscleFilter}
                onChange={(e) => setLibMuscleFilter(e.target.value)}
              >
                <option value="all">Все мышечные группы</option>
                {Object.entries(MUSCLE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </Select>
              <Select
                aria-label="Фильтр по оборудованию"
                value={libEquipmentFilter}
                onChange={(e) => setLibEquipmentFilter(e.target.value)}
              >
                <option value="all">Любое оборудование</option>
                {Object.entries(EQUIPMENT_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                Найдено: {filteredLibrary.length}
              </span>
              <label className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs">
                <input
                  type="checkbox"
                  checked={showArchived}
                  onChange={(e) => setShowArchived(e.target.checked)}
                />
                <span>Показать архив</span>
              </label>
            </div>
          </search>

          <div className="space-y-2">
            {filteredLibrary.map((ex) => (
              <Card key={ex.id} className={ex.archived ? 'opacity-65' : ''}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="text-sm font-bold text-[var(--text-primary)]">{ex.name}</h2>
                      {ex.unilateral && <Badge variant="muted">Одностороннее</Badge>}
                      {ex.archived && <Badge variant="warning">В архиве</Badge>}
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {ex.primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')} ·{' '}
                      {EQUIPMENT_LABELS[ex.equipment]} · {ex.recommendedRepRange.min}–
                      {ex.recommendedRepRange.max} повт. · шаг {formatNumber(ex.weightIncrement)} кг
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Редактировать ${ex.name}`}
                      onClick={() => openEditExerciseForm(ex)}
                    >
                      <Edit3 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={ex.archived ? `Вернуть из архива ${ex.name}` : `Архивировать ${ex.name}`}
                      onClick={async () => {
                        await updateExercise(ex.id, { archived: !ex.archived }, db);
                      }}
                    >
                      {ex.archived ? (
                        <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Archive className="h-4 w-4" aria-hidden="true" />
                      )}
                    </Button>
                    {ex.isCustom && (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Удалить ${ex.name}`}
                        onClick={async () => {
                          await deleteExerciseFromLibrary(ex.id, db);
                          pushToast({
                            title: 'Упражнение удалено из библиотеки',
                            description: 'История выполненных тренировок сохранена.',
                            tone: 'info'
                          });
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-[var(--error)]" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </div>
                <details className="mt-2.5 text-xs">
                  <summary className="cursor-pointer font-medium text-[var(--accent-text)]">
                    Техника, ошибки и альтернативы
                  </summary>
                  <div className="mt-2 space-y-2 border-t border-[var(--border-subtle)] pt-2 text-[var(--text-secondary)]">
                    <p>
                      <strong className="text-[var(--text-primary)]">Техника:</strong> {ex.instructions}
                    </p>
                    <p>
                      <strong className="text-[var(--text-primary)]">Ошибки:</strong> {ex.commonMistakes}
                    </p>
                    {ex.secondaryMuscles.length > 0 && (
                      <p>
                        <strong className="text-[var(--text-primary)]">Второстепенные:</strong>{' '}
                        {ex.secondaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}
                      </p>
                    )}
                    {ex.alternativeExerciseIds.length > 0 && (
                      <p>
                        <strong className="text-[var(--text-primary)]">Альтернативы:</strong>{' '}
                        {ex.alternativeExerciseIds
                          .map((altId) => exerciseMap.get(altId)?.name)
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    )}
                  </div>
                </details>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Template Editor Modal */}
      <ModalDialog
        open={Boolean(editingTemplate)}
        onClose={() => setEditingTemplate(null)}
        title={editingTemplate ? `Редактор: ${editingTemplate.name}` : 'Редактор'}
        description="Изменения не затрагивают уже завершённые тренировки."
      >
        {editingTemplate && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-2">
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                  Название дня
                </label>
                <Input
                  value={editingTemplate.name}
                  onChange={(e) =>
                    setEditingTemplate({ ...editingTemplate, name: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                  Акцент / описание
                </label>
                <Input
                  value={editingTemplate.description}
                  onChange={(e) =>
                    setEditingTemplate({ ...editingTemplate, description: e.target.value })
                  }
                />
              </div>
              <div>
                <span className="mb-1 block text-xs text-[var(--text-secondary)]">
                  Дни недели
                </span>
                <div className="grid grid-cols-7 gap-1">
                  {[1, 2, 3, 4, 5, 6, 7].map((wd) => {
                    const active = editingTemplate.scheduledDays.includes(wd);
                    return (
                      <button
                        key={wd}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          const next = active
                            ? editingTemplate.scheduledDays.filter((d) => d !== wd)
                            : [...editingTemplate.scheduledDays, wd].toSorted((a, b) => a - b);
                          setEditingTemplate({ ...editingTemplate, scheduledDays: next });
                        }}
                        className={`min-h-[44px] rounded-xl border text-xs font-semibold cursor-pointer ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-muted)] text-[var(--accent-text)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {WEEKDAY_SHORT_LABELS[wd]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Упражнения в шаблоне</h2>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setExercisePickerTarget({ templateId: editingTemplate.id })
                  }
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Добавить
                </Button>
              </div>

              {editingTemplate.exercises
                .toSorted((a, b) => a.order - b.order)
                .map((item, idx, arr) => {
                  const ex = exerciseMap.get(item.exerciseId);
                  const updateItem = (patch: Partial<TemplateExerciseItem>) => {
                    setEditingTemplate({
                      ...editingTemplate,
                      exercises: editingTemplate.exercises.map((it) =>
                        it.id === item.id ? { ...it, ...patch } : it
                      )
                    });
                  };
                  const moveItem = (dir: -1 | 1) => {
                    const nextIdx = idx + dir;
                    if (nextIdx < 0 || nextIdx >= arr.length) return;
                    const copy = [...arr];
                    const [moved] = copy.splice(idx, 1);
                    copy.splice(nextIdx, 0, moved!);
                    setEditingTemplate({
                      ...editingTemplate,
                      exercises: copy.map((it, i) => ({ ...it, order: i }))
                    });
                  };

                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="min-w-0 truncate text-xs font-bold text-[var(--text-primary)]">
                          {idx + 1}. {ex?.name ?? 'Упражнение'}
                        </span>
                        <div className="flex shrink-0 items-center gap-0.5">
                          {idx > 0 && (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Вверх"
                              onClick={() => moveItem(-1)}
                            >
                              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                          )}
                          {idx < arr.length - 1 && (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Вниз"
                              onClick={() => moveItem(1)}
                            >
                              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setExercisePickerTarget({
                                templateId: editingTemplate.id,
                                replaceItemId: item.id
                              })
                            }
                          >
                            Заменить
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Удалить из шаблона"
                            onClick={() => {
                              setEditingTemplate({
                                ...editingTemplate,
                                exercises: editingTemplate.exercises
                                  .filter((it) => it.id !== item.id)
                                  .map((it, i) => ({ ...it, order: i }))
                              });
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-[var(--error)]" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>

                      <div className="grid grid-cols-5 gap-1.5">
                        <div>
                          <label className="block text-[10px] text-[var(--text-secondary)]">Подх.</label>
                          <Input
                            type="text"
                            inputMode="numeric"
                            value={String(item.targetSets)}
                            onChange={(e) => {
                              const v = parseLocalizedNumber(e.target.value);
                              if (v !== null && v >= 1 && v <= 20) {
                                updateItem({ targetSets: Math.round(v) });
                              }
                            }}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[var(--text-secondary)]">Мин</label>
                          <Input
                            type="text"
                            inputMode="numeric"
                            value={String(item.minReps)}
                            onChange={(e) => {
                              const v = parseLocalizedNumber(e.target.value);
                              if (v !== null && v >= 1) {
                                updateItem({ minReps: Math.round(v) });
                              }
                            }}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[var(--text-secondary)]">Макс</label>
                          <Input
                            type="text"
                            inputMode="numeric"
                            value={String(item.maxReps)}
                            onChange={(e) => {
                              const v = parseLocalizedNumber(e.target.value);
                              if (v !== null && v >= 1) {
                                updateItem({ maxReps: Math.round(v) });
                              }
                            }}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[var(--text-secondary)]">Отд (с)</label>
                          <Input
                            type="text"
                            inputMode="numeric"
                            value={String(item.restSeconds)}
                            onChange={(e) => {
                              const v = parseLocalizedNumber(e.target.value);
                              if (v !== null && v >= 15) {
                                updateItem({ restSeconds: Math.round(v) });
                              }
                            }}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[var(--text-secondary)]">RIR</label>
                          <Select
                            value={item.targetRir === null ? '' : String(item.targetRir)}
                            onChange={(e) =>
                              updateItem({
                                targetRir: e.target.value === '' ? null : Number(e.target.value)
                              })
                            }
                          >
                            <option value="">—</option>
                            {[0, 1, 2, 3, 4, 5].map((r) => (
                              <option key={r} value={String(r)}>
                                {r}
                              </option>
                            ))}
                          </Select>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <Button
                variant="destructive"
                size="sm"
                onClick={async () => {
                  await deleteTemplate(editingTemplate.id, db);
                  await refreshSettingsAndActive();
                  setEditingTemplate(null);
                  pushToast({ title: 'Тренировочный день удалён', tone: 'info' });
                }}
              >
                Удалить день
              </Button>
              <div className="ml-auto flex gap-2">
                <Button variant="ghost" onClick={() => setEditingTemplate(null)}>
                  Отмена
                </Button>
                <Button
                  variant="primary"
                  onClick={async () => {
                    await saveTemplate(editingTemplate, db);
                    setEditingTemplate(null);
                    pushToast({ title: 'Шаблон сохранён', tone: 'success' });
                  }}
                >
                  Сохранить
                </Button>
              </div>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Create New Day Modal */}
      <ModalDialog
        open={showCreateDayModal}
        onClose={() => setShowCreateDayModal(false)}
        title="Новый тренировочный день"
      >
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newDayName.trim()) return;
            const created = await createTemplate(
              {
                name: newDayName.trim(),
                description: newDayDesc.trim(),
                cycleOrder: templates.length,
                scheduledDays: [],
                exercises: []
              },
              db
            );
            setNewDayName('');
            setNewDayDesc('');
            setShowCreateDayModal(false);
            setEditingTemplate(created);
          }}
        >
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">Название</label>
            <Input
              required
              placeholder="Напр. День 1"
              value={newDayName}
              onChange={(e) => setNewDayName(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">Описание</label>
            <Input
              placeholder="Напр. Грудь, спина, плечи"
              value={newDayDesc}
              onChange={(e) => setNewDayDesc(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setShowCreateDayModal(false)}>
              Отмена
            </Button>
            <Button type="submit" variant="primary">
              Создать
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* Exercise Picker for Template */}
      <ModalDialog
        open={Boolean(exercisePickerTarget)}
        onClose={() => setExercisePickerTarget(null)}
        title="Выбрать упражнение"
      >
        <div className="space-y-3">
          <Input
            type="search"
            placeholder="Поиск..."
            value={pickerSearch}
            onChange={(e) => setPickerSearch(e.target.value)}
          />
          <div className="max-h-80 space-y-1.5 overflow-y-auto overscroll-contain touch-pan-y">
            {filteredPickerExercises.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => void handlePickExerciseForTemplate(ex)}
                className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-left hover:border-[var(--accent)] cursor-pointer"
              >
                <span className="truncate text-sm font-semibold">{ex.name}</span>
                <span className="shrink-0 text-xs text-[var(--text-secondary)]">
                  {EQUIPMENT_LABELS[ex.equipment]}
                </span>
              </button>
            ))}
          </div>
        </div>
      </ModalDialog>

      {/* Create / Edit Exercise Modal */}
      <ModalDialog
        open={showExerciseForm}
        onClose={() => setShowExerciseForm(false)}
        title={editingExercise ? 'Редактировать упражнение' : 'Новое упражнение'}
      >
        <form onSubmit={handleSaveExercise} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">Название</label>
            <Input
              required
              value={exFormState.name}
              onChange={(e) => setExFormState({ ...exFormState, name: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Основная мышца
              </label>
              <Select
                value={exFormState.primaryMuscle}
                onChange={(e) =>
                  setExFormState({ ...exFormState, primaryMuscle: e.target.value as MuscleGroup })
                }
              >
                {Object.entries(MUSCLE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Второстепенная
              </label>
              <Select
                value={exFormState.secondaryMuscle}
                onChange={(e) =>
                  setExFormState({ ...exFormState, secondaryMuscle: e.target.value })
                }
              >
                <option value="">Нет</option>
                {Object.entries(MUSCLE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Оборудование
              </label>
              <Select
                value={exFormState.equipment}
                onChange={(e) =>
                  setExFormState({ ...exFormState, equipment: e.target.value as EquipmentType })
                }
              >
                {Object.entries(EQUIPMENT_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Способ учёта веса
              </label>
              <Select
                value={exFormState.weightMode}
                onChange={(e) =>
                  setExFormState({ ...exFormState, weightMode: e.target.value as WeightMode })
                }
              >
                <option value="standard">Стандартный вес</option>
                <option value="plates_only">Только блины (+ платформа)</option>
                <option value="total_with_platform">Блины + платформа</option>
                <option value="bodyweight_plus_added">Доп. отягощение к СВ</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <div>
              <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">Шаг (кг)</label>
              <Input
                type="text"
                inputMode="decimal"
                value={exFormState.step}
                onChange={(e) => setExFormState({ ...exFormState, step: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">Мин повт.</label>
              <Input
                type="text"
                inputMode="numeric"
                value={exFormState.minReps}
                onChange={(e) => setExFormState({ ...exFormState, minReps: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">Макс повт.</label>
              <Input
                type="text"
                inputMode="numeric"
                value={exFormState.maxReps}
                onChange={(e) => setExFormState({ ...exFormState, maxReps: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">Отдых (с)</label>
              <Input
                type="text"
                inputMode="numeric"
                value={exFormState.restSeconds}
                onChange={(e) => setExFormState({ ...exFormState, restSeconds: e.target.value })}
              />
            </div>
          </div>

          <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={exFormState.unilateral}
              onChange={(e) => setExFormState({ ...exFormState, unilateral: e.target.checked })}
            />
            <span>Одностороннее упражнение (учёт левой и правой стороны отдельно)</span>
          </label>

          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">Техника</label>
            <Textarea
              value={exFormState.instructions}
              onChange={(e) => setExFormState({ ...exFormState, instructions: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">Типичные ошибки</label>
            <Textarea
              value={exFormState.commonMistakes}
              onChange={(e) => setExFormState({ ...exFormState, commonMistakes: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setShowExerciseForm(false)}>
              Отмена
            </Button>
            <Button type="submit" variant="primary">
              Сохранить
            </Button>
          </div>
        </form>
      </ModalDialog>

      <ProgramPresetsModal
        open={showPresetsModal}
        onClose={() => setShowPresetsModal(false)}
        hasExistingTemplates={templates.length > 0}
        exercises={exercises}
      />

      {hasAiEnabled && (
        <AiProgramGeneratorModal
          open={showAiGenerator}
          onClose={() => setShowAiGenerator(false)}
          exercises={exercises}
          existingTemplates={templates}
        />
      )}
    </div>
  );
}
