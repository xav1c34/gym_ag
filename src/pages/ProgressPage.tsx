import { useMass } from '@/hooks/useMass';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertTriangle,
  BarChart3,
  Plus,
  Scale,
  Trash2,
  Trophy
} from 'lucide-react';
import * as React from 'react';
import { MuscleMapSvg } from '@/components/MuscleMapSvg';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Select } from '@/components/ui/Input';
import { MUSCLE_LABELS, WEEKLY_TARGET_MUSCLE_GROUPS, WEIGHT_MODE_LABELS } from '@/data/labels';
import { db } from '@/db/database';
import { deleteBodyMeasurement } from '@/db/repositories';
import { AiProgressReviewCard } from '@/features/ai/AiProgressReviewCard';
import { BodyMeasurementModal } from '@/features/settings/BodyMeasurementModal';
import { useAppStore } from '@/stores/appStore';
import type { MuscleGroup } from '@/types';
import {
  buildExerciseProgressSeries,
  computeGeneralAnalytics,
  getAvailableComparabilityVariants,
  type AnalyticsPeriod,
  type ExerciseProgressPoint
} from '@/utils/analytics';
import { computeBodyWeightSeries, formatRussianDate } from '@/utils/date';
import { computeActualMuscleVolume, computePlannedProgramMuscleVolume } from '@/utils/muscleVolume';
import { detectExercisePlateau } from '@/utils/plateau';
import { computePersonalRecords } from '@/utils/records';
import { formatNumber } from '@/utils/validation';

const LazyTrendChart = React.lazy(
  () => import('@/features/progress/AnalyticsCharts')
);

type ProgressTab = 'overview' | 'exercise' | 'muscles' | 'body';
type ExerciseMetric = 'maxWeight' | 'repsAtSelectedWeight' | 'tonnage' | 'bestE1rm' | 'workingSetsCount';

const PERIOD_LABELS: Array<{ key: AnalyticsPeriod; label: string }> = [
  { key: '1m', label: '1 мес' },
  { key: '3m', label: '3 мес' },
  { key: '6m', label: '6 мес' },
  { key: '1y', label: '1 год' },
  { key: 'all', label: 'Всё время' }
];

const METRIC_LABELS: Array<{ key: ExerciseMetric; label: string; unit: string }> = [
  { key: 'maxWeight', label: 'Макс. рабочий вес', unit: 'кг' },
  { key: 'repsAtSelectedWeight', label: 'Повторения на весе', unit: 'повт.' },
  { key: 'tonnage', label: 'Тоннаж за тренировку', unit: 'кг' },
  { key: 'bestE1rm', label: 'Расчётный 1ПМ (Эпли)', unit: 'кг' },
  { key: 'workingSetsCount', label: 'Рабочие подходы', unit: 'подх.' }
];

export function ProgressPage() {
  const mass = useMass();
  const hasAiEnabled = useAppStore((s) => s.hasAiEnabled);
  const [tab, setTab] = React.useState<ProgressTab>('overview');
  const [selectedExerciseId, setSelectedExerciseId] = React.useState<string>('');
  const [selectedVariantKey, setSelectedVariantKey] = React.useState<string>('');
  const [selectedMetric, setSelectedMetric] = React.useState<ExerciseMetric>('maxWeight');
  const [selectedPeriod, setSelectedPeriod] = React.useState<AnalyticsPeriod>('3m');
  const [selectedWeightFilter, setSelectedWeightFilter] = React.useState<number | null>(null);
  const [inspectedPoint, setInspectedPoint] = React.useState<ExerciseProgressPoint | null>(null);

  const [musclePeriod, setMusclePeriod] = React.useState<'plan' | '7' | '30' | '90' | 'all'>('plan');
  const [selectedMuscle, setSelectedMuscle] = React.useState<MuscleGroup | null>(null);
  const [showBodyModal, setShowBodyModal] = React.useState(false);

  const exercises = useLiveQuery(
    async () => (await db.exercises.toArray()).toSorted((a, b) => a.name.localeCompare(b.name, 'ru')),
    [],
    []
  );
  const templates = useLiveQuery(() => db.workoutTemplates.toArray(), [], []);
  const allSessions = useLiveQuery(
    () => db.workoutSessions.where('status').equals('completed').toArray(),
    [],
    []
  );
  const allSets = useLiveQuery(() => allSessions.length
    ? db.exerciseSets.where('workoutSessionId').anyOf(allSessions.map(session => session.id)).toArray()
    : [], [allSessions], []);
  const measurements = useLiveQuery(
    async () => (await db.bodyMeasurements.toArray()).toSorted((a, b) => b.date.localeCompare(a.date)),
    [],
    []
  );

  React.useEffect(() => {
    if (!selectedExerciseId && exercises.length > 0) {
      setSelectedExerciseId(exercises[0]!.id);
    }
  }, [exercises, selectedExerciseId]);

  const general = React.useMemo(
    () => computeGeneralAnalytics(allSessions, allSets),
    [allSessions, allSets]
  );

  const recordsMap = React.useMemo(
    () => computePersonalRecords(allSessions, allSets, exercises),
    [allSessions, allSets, exercises]
  );

  const availableVariants = React.useMemo(
    () =>
      selectedExerciseId
        ? getAvailableComparabilityVariants(selectedExerciseId, allSessions, allSets)
        : [],
    [selectedExerciseId, allSessions, allSets]
  );

  React.useEffect(() => {
    if (availableVariants.length > 0) {
      if (!availableVariants.some((v) => v.key === selectedVariantKey)) {
        setSelectedVariantKey(availableVariants[0]!.key);
      }
    } else {
      setSelectedVariantKey('');
    }
  }, [availableVariants, selectedVariantKey]);

  const activeVariant = availableVariants.find((v) => v.key === selectedVariantKey);

  const availableWeightsForExercise = React.useMemo(() => {
    const weights = new Set<number>();
    for (const s of allSets) {
      if (
        s.exerciseId === selectedExerciseId &&
        s.completed &&
        s.setType === 'working' &&
        (!activeVariant ||
          (s.equipmentVariantId === activeVariant.equipmentVariantId &&
            s.weightMode === activeVariant.weightMode))
      ) {
        weights.add(s.weight);
      }
    }
    return Array.from(weights).toSorted((a, b) => b - a);
  }, [allSets, selectedExerciseId, activeVariant]);

  const exerciseSeries = React.useMemo(() => {
    if (!selectedExerciseId) return [];
    return buildExerciseProgressSeries({
      exerciseId: selectedExerciseId,
      equipmentVariantId: activeVariant?.equipmentVariantId,
      weightMode: activeVariant?.weightMode,
      selectedWeightFilter,
      period: selectedPeriod,
      sessions: allSessions,
      sets: allSets
    });
  }, [
    selectedExerciseId,
    activeVariant,
    selectedWeightFilter,
    selectedPeriod,
    allSessions,
    allSets
  ]);

  const plateauResult = React.useMemo(() => {
    if (!selectedExerciseId || !activeVariant) return null;
    return detectExercisePlateau({
      exerciseId: selectedExerciseId,
      equipmentVariantId: activeVariant.equipmentVariantId,
      weightMode: activeVariant.weightMode,
      sessions: allSessions,
      sets: allSets
    });
  }, [selectedExerciseId, activeVariant, allSessions, allSets]);

  const muscleVolume = React.useMemo(() => {
    if (musclePeriod === 'plan') {
      return computePlannedProgramMuscleVolume(templates, exercises);
    }
    const now = new Date();
    const filteredSessions =
      musclePeriod === 'all'
        ? allSessions
        : allSessions.filter((s) => {
            const days = Number(musclePeriod);
            const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
            return new Date(s.completedAt ?? s.startedAt) >= cutoff;
          });
    return computeActualMuscleVolume(filteredSessions, allSets);
  }, [musclePeriod, templates, exercises, allSessions, allSets]);

  const selectedMuscleEntry = muscleVolume.find((m) => m.muscle === selectedMuscle) ?? null;

  const weightSeries = React.useMemo(
    () => computeBodyWeightSeries(measurements),
    [measurements]
  );

  const metricMeta = METRIC_LABELS.find((m) => m.key === selectedMetric) ?? METRIC_LABELS[0]!;

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Прогресс и аналитика</h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Расчёты строятся только по реальным сохранённым тренировкам.
        </p>
      </header>

      {/* Sub-navigation tabs */}
      <div className="grid grid-cols-4 gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1">
        {(
          [
            ['overview', 'Сводка'],
            ['exercise', 'Упражнения'],
            ['muscles', 'Мышцы'],
            ['body', 'Вес тела']
          ] as Array<[ProgressTab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={tab === key}
            onClick={() => setTab(key)}
            className={`min-h-[44px] rounded-xl px-1 text-xs font-semibold cursor-pointer ${
              tab === key
                ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <Card className="p-3">
              <span className="text-xs text-[var(--text-secondary)]">За неделю</span>
              <strong className="mt-0.5 block text-xl font-bold tabular-nums">
                {general.weekWorkouts}
              </strong>
            </Card>
            <Card className="p-3">
              <span className="text-xs text-[var(--text-secondary)]">За месяц</span>
              <strong className="mt-0.5 block text-xl font-bold tabular-nums">
                {general.monthWorkouts}
              </strong>
            </Card>
            <Card className="p-3">
              <span className="text-xs text-[var(--text-secondary)]">За всё время</span>
              <strong className="mt-0.5 block text-xl font-bold tabular-nums">
                {general.allTimeWorkouts}
              </strong>
            </Card>
            <Card className="p-3">
              <span className="text-xs text-[var(--text-secondary)]">Ср. длительность</span>
              <strong className="mt-0.5 block text-xl font-bold tabular-nums">
                {general.avgDurationMinutes > 0 ? `${general.avgDurationMinutes} мин` : '—'}
              </strong>
            </Card>
            <Card className="p-3">
              <span className="text-xs text-[var(--text-secondary)]">Рабочих подходов</span>
              <strong className="mt-0.5 block text-xl font-bold tabular-nums">
                {general.totalWorkingSets}
              </strong>
            </Card>
            <Card className="p-3">
              <span className="text-xs text-[var(--text-secondary)]">Личных рекордов</span>
              <strong className="mt-0.5 block text-xl font-bold tabular-nums text-[var(--accent-text)]">
                {recordsMap.size}
              </strong>
            </Card>
          </div>

          <Card>
            <CardHeader className="mb-2">
              <CardTitle>Динамика тренировочного объёма</CardTitle>
              <Badge variant="muted">Частота: {general.avgWorkoutsPerWeek}/нед</Badge>
            </CardHeader>

            {general.volumeTrend.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-8 text-center text-xs text-[var(--text-secondary)]">
                <BarChart3 className="h-8 w-8 opacity-60" aria-hidden="true" />
                <p>Завершите первую тренировку, чтобы увидеть график объёма.</p>
              </div>
            ) : (
              <React.Suspense
                fallback={
                  <div className="flex h-56 items-center justify-center text-xs text-[var(--text-secondary)]">
                    Загрузка графика...
                  </div>
                }
              >
                <LazyTrendChart
                  data={general.volumeTrend.map((v) => ({
                    label: v.label,
                    value: mass.display(v.tonnageKg)
                  }))}
                  unit={mass.unit}
                  primaryLabel="Суммарный тоннаж"
                />
              </React.Suspense>
            )}
          </Card>

          {hasAiEnabled && (
            <AiProgressReviewCard
              sessions={allSessions}
              sets={allSets}
              exercises={exercises}
              measurements={measurements}
            />
          )}
        </div>
      )}

      {tab === 'exercise' && (
        <div className="space-y-3">
          <Card className="space-y-3">
            <div>
              <label htmlFor="ex-select" className="mb-1 block text-xs text-[var(--text-secondary)]">
                Упражнение
              </label>
              <Select
                id="ex-select"
                value={selectedExerciseId}
                onChange={(e) => {
                  setSelectedExerciseId(e.target.value);
                  setInspectedPoint(null);
                  setSelectedWeightFilter(null);
                }}
              >
                {exercises.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name}
                  </option>
                ))}
              </Select>
            </div>

            {availableVariants.length > 0 && (
              <div>
                <label htmlFor="var-select" className="mb-1 block text-xs text-[var(--text-secondary)]">
                  Вариант тренажёра и учёт веса (не смешиваются)
                </label>
                <Select
                  id="var-select"
                  value={selectedVariantKey}
                  onChange={(e) => {
                    setSelectedVariantKey(e.target.value);
                    setInspectedPoint(null);
                  }}
                >
                  {availableVariants.map((v) => (
                    <option key={v.key} value={v.key}>
                      {v.equipmentVariantName} ({WEIGHT_MODE_LABELS[v.weightMode]})
                    </option>
                  ))}
                </Select>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <label htmlFor="metric-select" className="mb-1 block text-xs text-[var(--text-secondary)]">
                  Показатель
                </label>
                <Select
                  id="metric-select"
                  value={selectedMetric}
                  onChange={(e) => {
                    setSelectedMetric(e.target.value as ExerciseMetric);
                    setInspectedPoint(null);
                  }}
                >
                  {METRIC_LABELS.map((m) => (
                    <option key={m.key} value={m.key}>
                      {m.label}
                    </option>
                  ))}
                </Select>
              </div>

              {selectedMetric === 'repsAtSelectedWeight' && availableWeightsForExercise.length > 0 && (
                <div>
                  <label htmlFor="weight-filter" className="mb-1 block text-xs text-[var(--text-secondary)]">
                    Выбранный вес
                  </label>
                  <Select
                    id="weight-filter"
                    value={selectedWeightFilter === null ? '' : String(selectedWeightFilter)}
                    onChange={(e) =>
                      setSelectedWeightFilter(e.target.value ? Number(e.target.value) : null)
                    }
                  >
                    <option value="">Максимальный вес дня</option>
                    {availableWeightsForExercise.map((w) => (
                      <option key={w} value={String(w)}>
                        {mass.label(w)}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {PERIOD_LABELS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  aria-pressed={selectedPeriod === p.key}
                  onClick={() => setSelectedPeriod(p.key)}
                  className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold cursor-pointer ${
                    selectedPeriod === p.key
                      ? 'border-[var(--accent)] bg-[var(--accent-muted)] text-[var(--accent-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader className="mb-2">
              <CardTitle>{metricMeta.label}</CardTitle>
              {selectedMetric === 'bestE1rm' && (
                <Badge variant="muted">Ориентир динамики</Badge>
              )}
            </CardHeader>

            {exerciseSeries.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--text-secondary)]">
                За выбранный период нет выполненных рабочих подходов по этому упражнению.
              </p>
            ) : (
              <>
                <React.Suspense
                  fallback={
                    <div className="flex h-56 items-center justify-center text-xs text-[var(--text-secondary)]">
                      Загрузка графика...
                    </div>
                  }
                >
                  <LazyTrendChart
                    data={exerciseSeries.map((pt) => ({
                      label: pt.label,
                      value: metricMeta.unit === 'кг' ? mass.display(pt[selectedMetric]) : pt[selectedMetric],
                      meta: pt
                    }))}
                    unit={metricMeta.unit === 'кг' ? mass.unit : metricMeta.unit}
                    primaryLabel={metricMeta.label}
                    onPointSelect={(point) => setInspectedPoint(point.meta as ExerciseProgressPoint)}
                  />
                </React.Suspense>

                {inspectedPoint ? (
                  <div className="mt-3 rounded-xl bg-[var(--bg-secondary)] p-3 text-xs">
                    <p className="font-semibold text-[var(--text-primary)]">
                      {inspectedPoint.fullDate}
                    </p>
                    <p className="mt-1 text-[var(--text-secondary)] tabular-nums">
                      Вес: <strong className="text-[var(--text-primary)]">{mass.label(inspectedPoint.maxWeight)}</strong> · Повторения:{' '}
                      <strong className="text-[var(--text-primary)]">{inspectedPoint.topSetReps}</strong> · RIR:{' '}
                      <strong className="text-[var(--text-primary)]">
                        {inspectedPoint.topSetRir ?? 'не указан'}
                      </strong>
                    </p>
                  </div>
                ) : (
                  <p className="mt-2 text-center text-[11px] text-[var(--text-secondary)]">
                    Нажмите на точку графика, чтобы посмотреть дату, вес, повторения и RIR.
                  </p>
                )}

                {/* Accessible tabular backup of points */}
                <details className="mt-3 text-xs">
                  <summary className="cursor-pointer font-medium text-[var(--text-secondary)]">
                    Таблица значений ({exerciseSeries.length})
                  </summary>
                  <div className="mt-2 overflow-x-auto">
                    <table className="w-full text-left text-xs tabular-nums">
                      <thead>
                        <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                          <th scope="col" className="py-1.5 pr-2">Дата</th>
                          <th scope="col" className="py-1.5 pr-2">Вес</th>
                          <th scope="col" className="py-1.5 pr-2">Повт.</th>
                          <th scope="col" className="py-1.5 pr-2">RIR</th>
                          <th scope="col" className="py-1.5">1ПМ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {exerciseSeries.toReversed().map((pt) => (
                          <tr key={pt.sessionId} className="border-b border-[var(--border-subtle)]/40">
                            <td className="py-1.5 pr-2">{pt.label}</td>
                            <td className="py-1.5 pr-2">{mass.label(pt.maxWeight)}</td>
                            <td className="py-1.5 pr-2">{pt.topSetReps}</td>
                            <td className="py-1.5 pr-2">{pt.topSetRir ?? '—'}</td>
                            <td className="py-1.5">{mass.label(pt.bestE1rm)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              </>
            )}
          </Card>

          {activeVariant && recordsMap.get(activeVariant.key) && (
            <Card>
              <CardHeader className="mb-2">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
                  <CardTitle>Рекорды варианта</CardTitle>
                </div>
              </CardHeader>
              {(() => {
                const rec = recordsMap.get(activeVariant.key)!;
                return (
                  <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                    <div className="rounded-xl bg-[var(--bg-secondary)] p-2.5">
                      <span className="block text-[11px] text-[var(--text-secondary)]">Макс. вес</span>
                      <strong>
                        {rec.maxWeight ? `${mass.label(rec.maxWeight.weight)} × ${rec.maxWeight.reps}` : '—'}
                      </strong>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-secondary)] p-2.5">
                      <span className="block text-[11px] text-[var(--text-secondary)]">Лучший 1ПМ</span>
                      <strong>
                        {rec.bestE1rm ? `${mass.label(rec.bestE1rm.e1rm)}` : '—'}
                      </strong>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-secondary)] p-2.5">
                      <span className="block text-[11px] text-[var(--text-secondary)]">Макс. тоннаж</span>
                      <strong>
                        {rec.maxSessionTonnage ? `${mass.label(rec.maxSessionTonnage.tonnage, 0)}` : '—'}
                      </strong>
                    </div>
                  </div>
                );
              })()}
            </Card>
          )}

          {plateauResult?.plateauDetected && (
            <Card className="border-[var(--warning)]/40 bg-[var(--warning-muted)]">
              <div className="flex items-start gap-2.5 text-xs">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" aria-hidden="true" />
                <div>
                  <h2 className="font-bold text-[var(--text-primary)]">Обнаружено возможное плато</h2>
                  <p className="mt-1 text-[var(--text-secondary)]">{plateauResult.message}</p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-[var(--text-secondary)]">
                    {plateauResult.suggestions.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      {tab === 'muscles' && (
        <div className="space-y-3">
          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Нагрузка по мышечным группам</CardTitle>
              <Select
                aria-label="Период анализа мышц"
                value={musclePeriod}
                onChange={(e) =>
                  setMusclePeriod(e.target.value as 'plan' | '7' | '30' | '90' | 'all')
                }
                className="w-auto min-w-[160px]"
              >
                <option value="plan">План программы (неделя)</option>
                <option value="7">Факт: за 7 дней</option>
                <option value="30">Факт: за 30 дней</option>
                <option value="90">Факт: за 90 дней</option>
                <option value="all">Факт: всё время</option>
              </Select>
            </div>

            <p className="text-xs text-[var(--text-secondary)]">
              Нажмите на мышечную группу на схеме или в списке. Косвенная нагрузка учитывается отдельно и не приравнивается к прямым рабочим подходам.
            </p>

            <MuscleMapSvg
              volumeEntries={muscleVolume}
              selectedMuscle={selectedMuscle}
              onSelectMuscle={setSelectedMuscle}
            />

            {selectedMuscleEntry ? (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[var(--text-primary)]">
                    {selectedMuscleEntry.label}
                  </h2>
                  <div className="flex items-center gap-1.5 tabular-nums">
                    <Badge variant="accent">Прямых: {selectedMuscleEntry.directSets}</Badge>
                    <Badge variant="muted">Косвенных: {selectedMuscleEntry.indirectSets}</Badge>
                  </div>
                </div>
                {selectedMuscleEntry.exercises.length === 0 ? (
                  <p className="mt-2 text-[var(--text-secondary)]">
                    Нет упражнений для этой группы за выбранный период.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1">
                    {selectedMuscleEntry.exercises.map((ex) => (
                      <li key={ex.exerciseId} className="flex items-center justify-between gap-2">
                        <span className="truncate text-[var(--text-primary)]">{ex.exerciseName}</span>
                        <span className="shrink-0 text-[var(--text-secondary)] tabular-nums">
                          {ex.directSets > 0 ? `${ex.directSets} прям.` : ''}
                          {ex.directSets > 0 && ex.indirectSets > 0 ? ' · ' : ''}
                          {ex.indirectSets > 0 ? `${ex.indirectSets} косв.` : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <p className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3 text-xs text-[var(--text-secondary)]">
                Выберите мышечную группу на схеме или в таблице ниже, чтобы увидеть подробную разбивку.
              </p>
            )}
          </Card>

          <Card>
            <CardTitle className="mb-2.5">Сводная таблица подходов</CardTitle>
            <div className="space-y-1.5">
              {muscleVolume
                .filter((m) => WEEKLY_TARGET_MUSCLE_GROUPS.includes(m.muscle) || m.directSets > 0 || m.indirectSets > 0)
                .map((m) => (
                  <button
                    key={m.muscle}
                    type="button"
                    onClick={() => setSelectedMuscle(m.muscle)}
                    className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3 py-2 text-xs cursor-pointer ${
                      selectedMuscle === m.muscle
                        ? 'bg-[var(--accent-muted)] text-[var(--text-primary)] border border-[var(--accent)]/50'
                        : 'bg-[var(--bg-secondary)] text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="font-medium">{MUSCLE_LABELS[m.muscle]}</span>
                    <span className="tabular-nums text-[var(--text-secondary)]">
                      Прямых: <strong className="text-[var(--text-primary)]">{m.directSets}</strong> · Косв.: {m.indirectSets}
                    </span>
                  </button>
                ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'body' && (
        <div className="space-y-3">
          <Card>
            <CardHeader className="mb-2">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
                <CardTitle>Динамика массы тела</CardTitle>
              </div>
              <Button variant="primary" size="sm" onClick={() => setShowBodyModal(true)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Добавить замер
              </Button>
            </CardHeader>

            {weightSeries.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-secondary)]">
                Зарегистрируйте хотя бы один замер массы тела для построения графика и 7-дневного среднего.
              </p>
            ) : (
              <React.Suspense
                fallback={
                  <div className="flex h-56 items-center justify-center text-xs text-[var(--text-secondary)]">
                    Загрузка графика...
                  </div>
                }
              >
                <LazyTrendChart
                  data={weightSeries.map((pt) => ({
                    label: pt.label,
                    value: mass.display(pt.weightKg),
                    secondaryValue: pt.rolling7Avg == null ? null : mass.display(pt.rolling7Avg)
                  }))}
                  unit={mass.unit}
                  primaryLabel="Масса тела"
                  secondaryLabel={
                    weightSeries.some((p) => p.rolling7Avg !== null)
                      ? 'Среднее за 7 дней'
                      : undefined
                  }
                />
              </React.Suspense>
            )}
          </Card>

          <Card>
            <CardTitle className="mb-2.5">Журнал замеров и восстановления</CardTitle>
            {measurements.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">
                Записей пока нет. Журнал используется для наблюдения за сном, усталостью и массой тела.
              </p>
            ) : (
              <ul className="space-y-2">
                {measurements.map((m) => (
                  <li
                    key={m.id}
                    className="flex items-start justify-between gap-2 rounded-xl bg-[var(--bg-secondary)] p-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[var(--text-primary)]">
                        {formatRussianDate(m.date, 'd MMM yyyy')}
                        {m.bodyWeight !== null && ` · ${mass.label(m.bodyWeight)}`}
                      </p>
                      <p className="mt-0.5 text-[var(--text-secondary)] tabular-nums">
                        {m.sleepHours !== null && `Сон: ${formatNumber(m.sleepHours)} ч · `}
                        {m.wellbeing !== null && `Самочувствие: ${m.wellbeing}/5 · `}
                        {m.fatigue !== null && `Усталость: ${m.fatigue}/5`}
                      </p>
                      {m.notes && (
                        <p className="mt-1 text-[var(--text-secondary)]">{m.notes}</p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Удалить запись замера"
                      onClick={() => void deleteBodyMeasurement(m.id, db)}
                    >
                      <Trash2 className="h-4 w-4 text-[var(--error)]" aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      <BodyMeasurementModal open={showBodyModal} onClose={() => setShowBodyModal(false)} />
    </div>
  );
}
