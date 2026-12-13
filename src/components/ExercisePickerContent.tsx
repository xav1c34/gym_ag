import { Plus, RotateCcw, Search, X } from 'lucide-react';
import * as React from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '@/data/labels';
import type { EquipmentType, Exercise } from '@/types';
import {
  filterAndRankExercises,
  type MuscleFilterOption
} from '@/utils/exerciseSearch';

const PICKER_MUSCLE_CHIPS: Array<{ value: MuscleFilterOption; label: string }> = [
  { value: 'all', label: 'Все' },
  { value: 'chest', label: 'Грудь' },
  { value: 'back', label: 'Спина' },
  { value: 'shoulders_all', label: 'Плечи' },
  { value: 'quads', label: 'Квадрицепс' },
  { value: 'hamstrings', label: 'Задн. бедра' },
  { value: 'glutes', label: 'Ягодицы' },
  { value: 'biceps', label: 'Бицепс' },
  { value: 'triceps', label: 'Трицепс' },
  { value: 'abs', label: 'Пресс' },
  { value: 'calves', label: 'Икры' }
];

interface ExercisePickerContentProps {
  exercises: Exercise[];
  search: string;
  onSearchChange: (value: string) => void;
  onSelect: (exercise: Exercise) => void;
  prioritizeIds?: Set<string>;
  excludeIds?: Set<string>;
  onRequestCreateCustom?: (suggestedName: string) => void;
}

export function ExercisePickerContent({
  exercises,
  search,
  onSearchChange,
  onSelect,
  prioritizeIds,
  excludeIds,
  onRequestCreateCustom
}: ExercisePickerContentProps) {
  const [muscleFilter, setMuscleFilter] = React.useState<MuscleFilterOption>('all');
  const [equipmentFilter, setEquipmentFilter] = React.useState<EquipmentType | 'all'>('all');
  const [onlyCustom, setOnlyCustom] = React.useState(false);

  const hasCustomExercises = React.useMemo(
    () => exercises.some((e) => !e.archived && e.isCustom),
    [exercises]
  );

  const availableExercises = React.useMemo(
    () => (excludeIds ? exercises.filter((e) => !excludeIds.has(e.id)) : exercises),
    [exercises, excludeIds]
  );

  const matches = React.useMemo(
    () =>
      filterAndRankExercises(availableExercises, {
        query: search,
        muscle: muscleFilter,
        equipment: equipmentFilter,
        onlyCustom,
        includeArchived: false,
        prioritizeIds
      }),
    [availableExercises, search, muscleFilter, equipmentFilter, onlyCustom, prioritizeIds]
  );

  const hasActiveFilters =
    search.trim().length > 0 ||
    muscleFilter !== 'all' ||
    equipmentFilter !== 'all' ||
    onlyCustom;

  const resetFilters = () => {
    onSearchChange('');
    setMuscleFilter('all');
    setEquipmentFilter('all');
    setOnlyCustom(false);
  };

  return (
    <div className="space-y-3">
      {/* Search bar */}
      <search className="space-y-2.5">
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--text-secondary)]"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Поиск упражнения по названию, синониму или мышце"
            placeholder="Поиск: название, сленг («рдл», «бабочка», «молотки»)..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 pr-10"
          />
          {search.length > 0 && (
            <button
              type="button"
              aria-label="Очистить строку поиска"
              onClick={() => onSearchChange('')}
              className="absolute right-0 inline-flex h-[44px] w-[44px] items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Quick muscle chips */}
        <div
          role="group"
          aria-label="Быстрый фильтр по группе мышц"
          className="flex gap-1.5 overflow-x-auto pb-1 overscroll-x-contain"
        >
          {PICKER_MUSCLE_CHIPS.map((chip) => {
            const active = muscleFilter === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                aria-pressed={active}
                onClick={() => setMuscleFilter(chip.value)}
                className={`min-h-[44px] shrink-0 rounded-xl border px-3 text-xs font-medium cursor-pointer transition-colors ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)] font-semibold'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* Equipment select + Custom filter + Reset + Quick create */}
        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Фильтр по оборудованию"
            value={equipmentFilter}
            onChange={(e) => setEquipmentFilter(e.target.value as EquipmentType | 'all')}
            className="min-w-[155px] flex-1"
          >
            <option value="all">Любое оборудование</option>
            {Object.entries(EQUIPMENT_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </Select>

          {hasCustomExercises && (
            <button
              type="button"
              aria-pressed={onlyCustom}
              onClick={() => setOnlyCustom((v) => !v)}
              className={`min-h-[44px] shrink-0 rounded-xl border px-3 text-xs font-medium cursor-pointer ${
                onlyCustom
                  ? 'border-[var(--accent)] bg-[var(--accent-muted)] text-[var(--accent-text)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
              }`}
            >
              Мои
            </button>
          )}

          {onRequestCreateCustom && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onRequestCreateCustom(search.trim())}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Своё
            </Button>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
          <span className="tabular-nums">Найдено: {matches.length}</span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-[44px] items-center gap-1 px-2 text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Сбросить
            </button>
          )}
        </div>
      </search>

      {/* Results list */}
      {matches.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 text-center space-y-2.5">
          <p className="text-xs text-[var(--text-secondary)]">
            Подходящих упражнений не найдено.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {onRequestCreateCustom && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => onRequestCreateCustom(search.trim())}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {search.trim() ? `Создать «${search.trim()}»` : 'Создать своё упражнение'}
              </Button>
            )}
            {hasActiveFilters && (
              <Button type="button" variant="secondary" size="sm" onClick={resetFilters}>
                Сбросить фильтры
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="max-h-80 space-y-1.5 overflow-y-auto overscroll-contain touch-pan-y">
          {matches.map(({ exercise: ex, matchedViaAlias }) => {
            const isAlt = prioritizeIds?.has(ex.id) ?? false;
            const primaryText = ex.primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ');
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => onSelect(ex)}
                className="flex min-h-[52px] w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-left hover:border-[var(--accent)] cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {ex.name}
                    </span>
                    {ex.isCustom && <Badge variant="muted">Своё</Badge>}
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                    {primaryText} · {EQUIPMENT_LABELS[ex.equipment]}
                    {matchedViaAlias ? ` · тег: «${matchedViaAlias}»` : ''}
                  </p>
                </div>
                {isAlt && (
                  <Badge variant="accent" className="shrink-0">
                    Альтернатива
                  </Badge>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
