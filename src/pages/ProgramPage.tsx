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
import { ExercisePickerContent } from '@/components/ExercisePickerContent';
import { Input, Select } from '@/components/ui/Input';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { NumericInput } from '@/components/ui/NumericInput';
import {
  EQUIPMENT_LABELS,
  MUSCLE_LABELS,
  WEEKDAY_SHORT_LABELS,
  WEEKLY_TARGET_MUSCLE_GROUPS
} from '@/data/labels';
import { createId, db } from '@/db/database';
import {
  createTemplate,
  deleteExerciseFromLibrary,
  deleteTemplate,
  duplicateTemplate,
  saveTemplate,
  updateExercise
} from '@/db/repositories';
import { AiProgramGeneratorModal } from '@/features/ai/AiProgramGeneratorModal';
import { ExerciseFormModal } from '@/features/program/ExerciseFormModal';
import { ProgramPresetsModal } from '@/features/program/ProgramPresetsModal';
import { useAppStore } from '@/stores/appStore';
import type {
  EquipmentType,
  Exercise,
  TemplateExerciseItem,
  WorkoutTemplate
} from '@/types';
import { filterAndRankExercises, type MuscleFilterOption } from '@/utils/exerciseSearch';
import { countTemplateWorkingSets } from '@/utils/metrics';
import { computePlannedProgramMuscleVolume } from '@/utils/muscleVolume';
import { useMass } from '@/hooks/useMass';

export function ProgramPage() {
  const mass = useMass();
  const increments = useAppStore(s => s.settings?.defaultWeightIncrements);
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
  const [customExerciseInitialName, setCustomExerciseInitialName] = React.useState('');
  const [pendingPickerTargetForNewEx, setPendingPickerTargetForNewEx] = React.useState<{
    templateId: string;
    replaceItemId?: string;
  } | null>(null);

  const exerciseMap = React.useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const plannedVolume = React.useMemo(
    () => computePlannedProgramMuscleVolume(templates, exercises),
    [templates, exercises]
  );

  const openNewExerciseForm = (initialName = '') => {
    setEditingExercise(null);
    setCustomExerciseInitialName(initialName);
    setPendingPickerTargetForNewEx(null);
    setShowExerciseForm(true);
  };

  const openEditExerciseForm = (ex: Exercise) => {
    setEditingExercise(ex);
    setCustomExerciseInitialName('');
    setPendingPickerTargetForNewEx(null);
    setShowExerciseForm(true);
  };

  const handlePickExerciseForTemplate = async (
    exercise: Exercise,
    targetOverride?: { templateId: string; replaceItemId?: string } | null
  ) => {
    const target = targetOverride ?? exercisePickerTarget;
    if (!target) return;
    const isEditingThisTemplate = editingTemplate?.id === target.templateId;
    const tpl = isEditingThisTemplate
      ? editingTemplate
      : templates.find((t) => t.id === target.templateId);
    if (!tpl) return;

    let nextExercises: TemplateExerciseItem[];
    if (target.replaceItemId) {
      nextExercises = tpl.exercises.map((item) =>
        item.id === target.replaceItemId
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
    setExercisePickerTarget(null);
    setPickerSearch('');
    if (isEditingThisTemplate) {
      setEditingTemplate(updated);
    } else {
      await saveTemplate(updated, db);
    }
  };

  const filteredLibraryMatches = React.useMemo(
    () =>
      filterAndRankExercises(exercises, {
        query: libSearch,
        muscle: libMuscleFilter as MuscleFilterOption,
        equipment: libEquipmentFilter as EquipmentType | 'all',
        includeArchived: showArchived
      }),
    [exercises, libSearch, libMuscleFilter, libEquipmentFilter, showArchived]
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
          <Button variant="primary" size="sm" onClick={() => openNewExerciseForm('')}>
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
                Найдено: {filteredLibraryMatches.length}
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
            {filteredLibraryMatches.map(({ exercise: ex, matchedViaAlias }) => (
              <Card key={ex.id} className={ex.archived ? 'opacity-65' : ''}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="text-sm font-bold text-[var(--text-primary)]">{ex.name}</h2>
                      {ex.isCustom && <Badge variant="accent">Своё</Badge>}
                      {ex.unilateral && <Badge variant="muted">Одностороннее</Badge>}
                      {ex.archived && <Badge variant="warning">В архиве</Badge>}
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {ex.primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')} ·{' '}
                      {EQUIPMENT_LABELS[ex.equipment]} · {ex.recommendedRepRange.min}–
                      {ex.recommendedRepRange.max} повт. · шаг {mass.label(ex.isCustom ? ex.weightIncrement : increments?.[ex.equipment] ?? ex.weightIncrement)}
                      {matchedViaAlias ? ` · тег: «${matchedViaAlias}»` : ''}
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
                          <NumericInput
                            aria-label={`Подходы, ${ex?.name ?? 'упражнение'}`}
                            value={item.targetSets}
                            min={1}
                            max={20}
                            integer
                            fallbackValue={3}
                            onCommit={(val) => updateItem({ targetSets: val })}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[var(--text-secondary)]">Мин</label>
                          <NumericInput
                            aria-label={`Минимум повторений, ${ex?.name ?? 'упражнение'}`}
                            value={item.minReps}
                            min={1}
                            max={100}
                            integer
                            fallbackValue={8}
                            onCommit={(val) => updateItem({ minReps: val })}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[var(--text-secondary)]">Макс</label>
                          <NumericInput
                            aria-label={`Максимум повторений, ${ex?.name ?? 'упражнение'}`}
                            value={item.maxReps}
                            min={1}
                            max={100}
                            integer
                            fallbackValue={12}
                            onCommit={(val) => updateItem({ maxReps: val })}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[var(--text-secondary)]">Отд (с)</label>
                          <NumericInput
                            aria-label={`Отдых в секундах, ${ex?.name ?? 'упражнение'}`}
                            value={item.restSeconds}
                            min={15}
                            max={600}
                            integer
                            fallbackValue={120}
                            onCommit={(val) => updateItem({ restSeconds: val })}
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
                    const normalized: WorkoutTemplate = {
                      ...editingTemplate,
                      exercises: editingTemplate.exercises.map((item) => ({
                        ...item,
                        maxReps: Math.max(item.minReps, item.maxReps)
                      }))
                    };
                    await saveTemplate(normalized, db);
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
        onClose={() => {
          setExercisePickerTarget(null);
          setPickerSearch('');
        }}
        title="Выбрать упражнение"
        description="Поиск работает по названию, сленгу зала, мышцам и оборудованию."
      >
        <ExercisePickerContent
          exercises={exercises}
          search={pickerSearch}
          onSearchChange={setPickerSearch}
          onSelect={(ex) => void handlePickExerciseForTemplate(ex)}
          onRequestCreateCustom={(suggestedName) => {
            setPendingPickerTargetForNewEx(exercisePickerTarget);
            setExercisePickerTarget(null);
            setPickerSearch('');
            setEditingExercise(null);
            setCustomExerciseInitialName(suggestedName);
            setShowExerciseForm(true);
          }}
        />
      </ModalDialog>

      <ExerciseFormModal
        open={showExerciseForm}
        onClose={() => {
          setShowExerciseForm(false);
          setPendingPickerTargetForNewEx(null);
        }}
        editingExercise={editingExercise}
        initialName={customExerciseInitialName}
        onSaved={async (saved) => {
          if (pendingPickerTargetForNewEx) {
            await handlePickExerciseForTemplate(saved, pendingPickerTargetForNewEx);
            setPendingPickerTargetForNewEx(null);
          }
        }}
      />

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
