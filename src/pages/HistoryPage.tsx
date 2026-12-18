import { useMass } from '@/hooks/useMass';
import { Recovery } from '@/features/workout/Recovery';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths
} from 'date-fns';
import { ru } from 'date-fns/locale';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Edit3,
  List,
  Plus,
  Search,
  Trash2,
  Trophy
} from 'lucide-react';
import * as React from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { NumericInput } from '@/components/ui/NumericInput';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { db } from '@/db/database';
import {
  createRetroactiveWorkoutSession,
  deleteWorkoutSession,
  repeatWorkoutFromSession,
  saveEditedSessionAndSets
} from '@/db/repositories';
import { useAppStore } from '@/stores/appStore';
import type { ExerciseSet, SetSide, SetType, WorkoutSession } from '@/types';
import { formatDurationCompact, formatRussianDate, getLocalDateKey } from '@/utils/date';
import { computeSessionSummaryMetrics } from '@/utils/metrics';
import { findSessionNewRecords } from '@/utils/records';
import { parseLocalizedNumber } from '@/utils/validation';

export function HistoryPage() {
  const mass = useMass();
  const settings = useAppStore((s) => s.settings);
  const activeSession = useAppStore((s) => s.activeSession);
  const setActiveSession = useAppStore((s) => s.setActiveSession);
  const navigate = useAppStore((s) => s.navigate);
  const pushToast = useAppStore((s) => s.pushToast);

  const [mode, setMode] = React.useState<'feed' | 'calendar'>('feed');
  const [templateFilter, setTemplateFilter] = React.useState<string>('all');
  const [exerciseSearch, setExerciseSearch] = React.useState('');
  const [calendarMonth, setCalendarMonth] = React.useState(() => new Date());
  const [selectedCalendarDate, setSelectedCalendarDate] = React.useState<Date | null>(null);

  // Detail & edit state
  const [inspectSession, setInspectSession] = React.useState<WorkoutSession | null>(null);
  const [editingSession, setEditingSession] = React.useState<WorkoutSession | null>(null);
  const [editingSets, setEditingSets] = React.useState<ExerciseSet[]>([]);
  const [deleteTarget, setDeleteTarget] = React.useState<WorkoutSession | null>(null);

  // Retroactive add state
  const [showRetroModal, setShowRetroModal] = React.useState(false);
  const [retroTemplateId, setRetroTemplateId] = React.useState('');
  const [retroDate, setRetroDate] = React.useState(() => getLocalDateKey(new Date()));
  const [retroDurationMin, setRetroDurationMin] = React.useState('60');
  const [retroRating, setRetroRating] = React.useState<number | null>(4);
  const [retroNotes, setRetroNotes] = React.useState('');
  const [retroRows, setRetroRows] = React.useState<
    Array<{
      exerciseId: string;
      exerciseName: string;
      unilateral: boolean;
      setsCount: number;
      weightStr: string;
      repsStr: string;
      rirStr: string;
    }>
  >([]);

  const exercises = useLiveQuery(() => db.exercises.toArray(), [], []);
  const templates = useLiveQuery(
    async () => (await db.workoutTemplates.toArray()).toSorted((a, b) => a.cycleOrder - b.cycleOrder),
    [],
    []
  );
  const allSessions = useLiveQuery(
    async () =>
      (await db.workoutSessions.where('status').equals('completed').toArray()).toSorted((a, b) =>
        (b.completedAt ?? b.startedAt).localeCompare(a.completedAt ?? a.startedAt)
      ),
    [],
    []
  );
  const allSets = useLiveQuery(() => db.exerciseSets.toArray(), [], []);

  React.useEffect(() => {
    if (templates.length > 0 && !retroTemplateId) {
      setRetroTemplateId(templates[0]!.id);
    }
  }, [templates, retroTemplateId]);

  React.useEffect(() => {
    if (!showRetroModal || !retroTemplateId) return;
    const tpl = templates.find((t) => t.id === retroTemplateId);
    if (!tpl) return;
    const exMap = new Map(exercises.map((e) => [e.id, e]));
    setRetroRows(
      tpl.exercises
        .toSorted((a, b) => a.order - b.order)
        .map((item) => {
          const ex = exMap.get(item.exerciseId);
          return {
            exerciseId: item.exerciseId,
            exerciseName: ex?.name ?? 'Упражнение',
            unilateral: ex?.unilateral ?? false,
            setsCount: item.targetSets,
            weightStr: '0',
            repsStr: String(item.minReps),
            rirStr: item.targetRir !== null ? String(item.targetRir) : ''
          };
        })
    );
  }, [showRetroModal, retroTemplateId, templates, exercises]);

  const templateNames = React.useMemo(() => {
    const names = new Set<string>();
    for (const t of templates) names.add(t.name);
    for (const s of allSessions) names.add(s.templateSnapshot.name);
    return Array.from(names);
  }, [templates, allSessions]);

  const filteredSessions = React.useMemo(() => {
    const q = exerciseSearch.trim().toLowerCase();
    return allSessions.filter((s) => {
      if (templateFilter !== 'all' && s.templateSnapshot.name !== templateFilter) {
        return false;
      }
      if (
        mode === 'calendar' &&
        selectedCalendarDate &&
        !isSameDay(new Date(s.completedAt ?? s.startedAt), selectedCalendarDate)
      ) {
        return false;
      }
      if (q) {
        return s.templateSnapshot.exercises.some((ex) =>
          ex.exerciseName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allSessions, templateFilter, exerciseSearch, mode, selectedCalendarDate]);

  const calendarDays = React.useMemo(() => {
    const start = startOfWeek(startOfMonth(calendarMonth), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(calendarMonth), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [calendarMonth]);

  const originalSets = React.useRef<ExerciseSet[]>([]);
  const openEditor = (session: WorkoutSession) => {
    originalSets.current = allSets.filter(row => row.workoutSessionId === session.id);
    setEditingSession(structuredClone(session));
    setEditingSets(
      structuredClone(
        allSets
          .filter((s) => s.workoutSessionId === session.id)
          .toSorted((a, b) => a.setNumber - b.setNumber)
      )
    );
    setInspectSession(null);
  };

  const handleSaveRetroactive = async (e: React.FormEvent) => {
    e.preventDefault();
    const exMap = new Map(exercises.map((ex) => [ex.id, ex]));
    if (retroRows.some(row => {
      const w = mass.parse(row.weightStr);
      const reps = parseLocalizedNumber(row.repsStr);
      return w == null || w < 0 || w > 2000 || !reps || !Number.isInteger(reps) || reps < 1 || reps > 500;
    })) return window.alert('Проверьте вес и количество повторений');
    if (retroRows.some(row => (mass.parse(row.weightStr) ?? 0) >= 400) &&
        !window.confirm('В записи есть большой вес. Сохранить?')) return;
    const setsByExercise = retroRows
      .map((row) => {
        const ex = exMap.get(row.exerciseId);
        if (!ex) return null;
        const w = Math.max(0, mass.parse(row.weightStr) ?? 0);
        const r = Math.max(0, Math.round(parseLocalizedNumber(row.repsStr) ?? 0));
        const rirParsed = row.rirStr.trim() === '' ? null : parseLocalizedNumber(row.rirStr);
        const rir =
          rirParsed !== null && rirParsed >= 0 && rirParsed <= 5 ? Math.round(rirParsed) : null;
        const sides: SetSide[] = row.unilateral ? ['left', 'right'] : ['bilateral'];
        const sets: Array<{
          weight: number;
          reps: number;
          rir: number | null;
          setType: SetType;
          side: SetSide;
        }> = [];
        for (let i = 0; i < row.setsCount; i++) {
          for (const side of sides) {
            sets.push({ weight: w, reps: r, rir, setType: 'working', side });
          }
        }
        return { exercise: ex, sets };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    await createRetroactiveWorkoutSession(
      {
        templateId: retroTemplateId,
        localDateStr: retroDate,
        durationMinutes: Math.max(5, Math.round(parseLocalizedNumber(retroDurationMin) ?? 60)),
        notes: retroNotes.trim(),
        subjectiveRating: retroRating,
        setsByExercise
      },
      db
    );
    setShowRetroModal(false);
    pushToast({ title: 'Тренировка добавлена в историю', tone: 'success' });
  };

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight">История</h1>
        <Button variant="primary" size="sm" onClick={() => setShowRetroModal(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Задним числом
        </Button>
      </header>

      <Recovery />
      {/* Mode toggle + filters */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1">
        <button
          type="button"
          aria-pressed={mode === 'feed'}
          onClick={() => {
            setMode('feed');
            setSelectedCalendarDate(null);
          }}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-sm font-semibold cursor-pointer ${
            mode === 'feed'
              ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          <List className="h-4 w-4" aria-hidden="true" />
          Лента
        </button>
        <button
          type="button"
          aria-pressed={mode === 'calendar'}
          onClick={() => setMode('calendar')}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-sm font-semibold cursor-pointer ${
            mode === 'calendar'
              ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          <CalendarIcon className="h-4 w-4" aria-hidden="true" />
          Календарь
        </button>
      </div>

      <search className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Поиск тренировки по упражнению"
            placeholder="Поиск по упражнению..."
            value={exerciseSearch}
            onChange={(e) => setExerciseSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          aria-label="Фильтр по дню программы"
          value={templateFilter}
          onChange={(e) => setTemplateFilter(e.target.value)}
        >
          <option value="all">Все тренировочные дни</option>
          {templateNames.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </Select>
      </search>

      {/* Calendar View */}
      {mode === 'calendar' && (
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Предыдущий месяц"
              onClick={() => setCalendarMonth((m) => subMonths(m, 1))}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <h2 className="text-sm font-bold capitalize">
              {format(calendarMonth, 'LLLL yyyy', { locale: ru })}
            </h2>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Следующий месяц"
              onClick={() => setCalendarMonth((m) => addMonths(m, 1))}
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-[var(--text-secondary)]">
            {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((day) => {
              const inMonth = isSameMonth(day, calendarMonth);
              const dayWorkouts = allSessions.filter((s) =>
                isSameDay(new Date(s.completedAt ?? s.startedAt), day)
              );
              const isSelected = Boolean(selectedCalendarDate && isSameDay(day, selectedCalendarDate));

              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  onClick={() =>
                    setSelectedCalendarDate(isSelected ? null : day)
                  }
                  className={`flex min-h-[44px] flex-col items-center justify-center rounded-xl border text-xs tabular-nums cursor-pointer ${
                    isSelected
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)] font-bold'
                      : dayWorkouts.length > 0
                        ? 'border-[var(--accent)]/50 bg-[var(--accent-muted)] text-[var(--text-primary)] font-semibold'
                        : 'border-transparent bg-[var(--bg-secondary)]/50 text-[var(--text-secondary)]'
                  } ${!inMonth ? 'opacity-35' : ''}`}
                >
                  <span>{format(day, 'd')}</span>
                  {dayWorkouts.length > 0 && !isSelected && (
                    <span className="mt-0.5 h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                  )}
                </button>
              );
            })}
          </div>
          {selectedCalendarDate && (
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>Фильтр по дате: {formatRussianDate(selectedCalendarDate, 'd MMM yyyy')}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedCalendarDate(null)}
              >
                Сбросить
              </Button>
            </div>
          )}
        </Card>
      )}

      {/* Sessions list */}
      {filteredSessions.length === 0 ? (
        <Card className="py-10 text-center text-xs text-[var(--text-secondary)]">
          Завершённых тренировок по выбранному фильтру пока нет.
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredSessions.map((session) => {
            const metrics = computeSessionSummaryMetrics(
              session,
              allSets,
              settings?.userProfile.weightKg
            );
            const prs = findSessionNewRecords(session.id, allSessions, allSets, exercises);

            return (
              <Card key={session.id}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs text-[var(--text-secondary)]">
                      {formatRussianDate(session.completedAt ?? session.startedAt, 'EEEE, d MMM yyyy')}
                    </p>
                    <h2 className="mt-0.5 truncate text-base font-bold text-[var(--text-primary)]">
                      {session.templateSnapshot.name}
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {session.templateSnapshot.description}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {prs.length > 0 && (
                      <Badge variant="accent" className="tabular-nums">
                        <Trophy className="h-3 w-3" aria-hidden="true" />
                        {prs.length} ЛР
                      </Badge>
                    )}
                    {session.subjectiveRating && (
                      <Badge variant="muted">{session.subjectiveRating}/5</Badge>
                    )}
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 text-xs tabular-nums">
                  <div className="rounded-xl bg-[var(--bg-secondary)] px-2.5 py-2">
                    <span className="flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      Время
                    </span>
                    <strong>{formatDurationCompact(session.durationSeconds)}</strong>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-secondary)] px-2.5 py-2">
                    <span className="block text-[11px] text-[var(--text-secondary)]">Подходы</span>
                    <strong>
                      {metrics.workingSetsCount} · {metrics.completedExercisesCount} упр.
                    </strong>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-secondary)] px-2.5 py-2">
                    <span className="block text-[11px] text-[var(--text-secondary)]">Тоннаж</span>
                    <strong>{mass.label(metrics.totalTonnageKg, 0)}</strong>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-2.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setInspectSession(session)}
                  >
                    Подробнее
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEditor(session)}
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    Изменить
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={Boolean(activeSession)}
                    onClick={async () => {
                      const repeated = await repeatWorkoutFromSession(session.id, db);
                      setActiveSession(repeated);
                      navigate('/workout');
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Повторить
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Удалить тренировку"
                    className="ml-auto"
                    onClick={() => setDeleteTarget(session)}
                  >
                    <Trash2 className="h-4 w-4 text-[var(--error)]" aria-hidden="true" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Inspect Session Modal */}
      <ModalDialog
        open={Boolean(inspectSession)}
        onClose={() => setInspectSession(null)}
        title={inspectSession ? inspectSession.templateSnapshot.name : 'Детали тренировки'}
        description={
          inspectSession
            ? formatRussianDate(inspectSession.completedAt ?? inspectSession.startedAt, 'd MMM yyyy, HH:mm')
            : undefined
        }
      >
        {inspectSession && (
          <div className="space-y-3 text-xs">
            {inspectSession.notes && (
              <p className="rounded-xl bg-[var(--bg-secondary)] p-3 text-[var(--text-secondary)]">
                Заметка: {inspectSession.notes}
              </p>
            )}
            {inspectSession.templateSnapshot.exercises
              .toSorted((a, b) => a.order - b.order)
              .map((ex) => {
                const exSets = allSets
                  .filter(
                    (s) =>
                      s.workoutSessionId === inspectSession.id &&
                      s.sessionExerciseId === ex.id &&
                      s.completed
                  )
                  .toSorted((a, b) => a.setNumber - b.setNumber);
                if (exSets.length === 0) return null;
                return (
                  <div
                    key={ex.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3"
                  >
                    <p className="font-bold text-[var(--text-primary)]">{ex.exerciseName}</p>
                    <ul className="mt-1.5 space-y-1 tabular-nums text-[var(--text-secondary)]">
                      {exSets.map((s) => (
                        <li key={s.id} className="flex justify-between gap-2">
                          <span>
                            Подход {s.setNumber}
                            {s.side === 'left' ? ' (Л)' : s.side === 'right' ? ' (П)' : ''}
                            {s.setType === 'warmup' ? ' · разминка' : ''}
                          </span>
                          <strong className="text-[var(--text-primary)]">
                            {mass.label(s.weight)} × {s.reps}
                            {s.rir !== null ? ` (RIR ${s.rir})` : ''}
                          </strong>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => openEditor(inspectSession)}>
                Редактировать
              </Button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Edit Session Modal */}
      <ModalDialog
        open={Boolean(editingSession)}
        onClose={() => setEditingSession(null)}
        title="Редактировать тренировку"
        description="При сохранении рекорды и аналитика пересчитаются автоматически."
      >
        {editingSession && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                  Длительность (мин)
                </label>
                <NumericInput
                  min={1}
                  max={600}
                  integer
                  fallbackValue={60}
                  value={Math.round(editingSession.durationSeconds / 60)}
                  onCommit={(m) => {
                    setEditingSession({
                      ...editingSession,
                      durationSeconds: Math.round(m * 60)
                    });
                  }}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                  Оценка (1–5)
                </label>
                <Select
                  value={editingSession.subjectiveRating ? String(editingSession.subjectiveRating) : ''}
                  onChange={(e) =>
                    setEditingSession({
                      ...editingSession,
                      subjectiveRating: e.target.value ? Number(e.target.value) : null
                    })
                  }
                >
                  <option value="">Без оценки</option>
                  {[1, 2, 3, 4, 5].map((r) => (
                    <option key={r} value={String(r)}>
                      {r}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Заметка</label>
              <Textarea
                value={editingSession.notes}
                onChange={(e) =>
                  setEditingSession({ ...editingSession, notes: e.target.value })
                }
              />
            </div>

            <div className="space-y-2">
              <h2 className="text-xs font-bold uppercase text-[var(--text-secondary)]">
                Подходы · {mass.unit}
              </h2>
              {editingSets.map((s) => {
                const snap = editingSession.templateSnapshot.exercises.find(
                  (e) => e.id === s.sessionExerciseId
                );
                return (
                  <div
                    key={s.id}
                    className="grid grid-cols-12 items-center gap-1.5 rounded-xl bg-[var(--bg-secondary)] p-2 text-xs"
                  >
                    <span className="col-span-5 truncate font-medium">
                      {snap?.exerciseName ?? 'Упр.'} #{s.setNumber}
                    </span>
                    <NumericInput
                      className="col-span-3 text-center"
                      min={0}
                      max={mass.display(2000)}
                      fallbackValue={mass.display(s.weight)}
                      aria-label={'Вес · ' + mass.unit}
                      value={mass.display(s.weight)}
                      onCommit={(val) => {
                        setEditingSets((prev) =>
                          prev.map((item) =>
                            item.id === s.id ? { ...item, weight: mass.kg(val) } : item
                          )
                        );
                      }}
                    />
                    <NumericInput
                      className="col-span-2 text-center"
                      min={0}
                      max={1000}
                      integer
                      fallbackValue={s.reps}
                      aria-label="Повторения"
                      value={s.reps}
                      onCommit={(val) => {
                        setEditingSets((prev) =>
                          prev.map((item) =>
                            item.id === s.id ? { ...item, reps: val } : item
                          )
                        );
                      }}
                    />
                    <Select
                      className="col-span-2"
                      aria-label="RIR"
                      value={s.rir === null ? '' : String(s.rir)}
                      onChange={(e) =>
                        setEditingSets((prev) =>
                          prev.map((item) =>
                            item.id === s.id
                              ? { ...item, rir: e.target.value === '' ? null : Number(e.target.value) }
                              : item
                          )
                        )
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
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setEditingSession(null)}>
                Отмена
              </Button>
              <Button
                variant="primary"
                onClick={async () => {
                  const unusual = editingSets.some(s => {
                    const old = originalSets.current.find(row => row.id === s.id);
                    return old && ((old.weight !== s.weight && (s.weight >= 400 || (old.weight > 0 && s.weight > old.weight * 2.5))) ||
                      (old.reps !== s.reps && s.reps > Math.max(50,old.reps*3)));
                  });
                  if (unusual && !window.confirm('Большое изменение веса или повторений. Сохранить?')) return;
                  try {
                    await saveEditedSessionAndSets(editingSession, editingSets, db, originalSets.current);
                  } catch {
                    return window.alert('Не удалось сохранить изменения. Откройте свежую запись в истории.');
                  }
                  setEditingSession(null);
                  pushToast({ title: 'История и рекорды обновлены', tone: 'success' });
                }}
              >
                Сохранить изменения
              </Button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Delete confirmation */}
      <ModalDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Удалить тренировку?"
        description="Запись будет перемещена в корзину, а личные рекорды автоматически пересчитаются."
      >
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Отмена
          </Button>
          <Button
            variant="destructive"
            onClick={async () => {
              if (deleteTarget) {
                await deleteWorkoutSession(deleteTarget.id, db);
                setDeleteTarget(null);
                pushToast({ title: 'Тренировка в корзине', tone: 'info' });
              }
            }}
          >
            Удалить
          </Button>
        </div>
      </ModalDialog>

      {/* Retroactive Workout Modal */}
      <ModalDialog
        open={showRetroModal}
        onClose={() => setShowRetroModal(false)}
        title="Добавить тренировку задним числом"
        description="Выберите шаблон и укажите фактические рабочие параметры."
      >
        <form onSubmit={handleSaveRetroactive} className="space-y-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Дата</label>
              <Input
                type="date"
                value={retroDate}
                onChange={(e) => setRetroDate(e.target.value)}
                required
              />
            </div>
            <div className="sm:col-span-1">
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">День программы</label>
              <Select
                value={retroTemplateId}
                onChange={(e) => setRetroTemplateId(e.target.value)}
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-1">
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Мин.</label>
              <Input
                type="text"
                inputMode="numeric"
                value={retroDurationMin}
                onChange={(e) => setRetroDurationMin(e.target.value)}
              />
            </div>
          </div>

          <div className="max-h-60 space-y-2 overflow-y-auto overscroll-contain touch-pan-y">
            {retroRows.map((row, idx) => (
              <div
                key={`${row.exerciseId}-${idx}`}
                className="rounded-xl bg-[var(--bg-secondary)] p-2.5 text-xs space-y-1.5"
              >
                <p className="font-semibold text-[var(--text-primary)]">
                  {row.exerciseName} ({row.setsCount} подх. · {mass.unit})
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  <Input
                    type="text"
                    inputMode="decimal"
                    placeholder={mass.unit}
                    aria-label={`Вес для ${row.exerciseName}`}
                    value={row.weightStr}
                    onChange={(e) =>
                      setRetroRows((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, weightStr: e.target.value } : r))
                      )
                    }
                  />
                  <Input
                    type="text"
                    inputMode="numeric"
                    placeholder="Повт."
                    aria-label={`Повторения для ${row.exerciseName}`}
                    value={row.repsStr}
                    onChange={(e) =>
                      setRetroRows((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, repsStr: e.target.value } : r))
                      )
                    }
                  />
                  <Select
                    aria-label={`RIR для ${row.exerciseName}`}
                    value={row.rirStr}
                    onChange={(e) =>
                      setRetroRows((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, rirStr: e.target.value } : r))
                      )
                    }
                  >
                    <option value="">RIR —</option>
                    {[0, 1, 2, 3, 4, 5].map((v) => (
                      <option key={v} value={String(v)}>
                        RIR {v}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Оценка</label>
              <Select
                value={retroRating === null ? '' : String(retroRating)}
                onChange={(e) =>
                  setRetroRating(e.target.value ? Number(e.target.value) : null)
                }
              >
                <option value="">Без оценки</option>
                {[1, 2, 3, 4, 5].map((r) => (
                  <option key={r} value={String(r)}>
                    {r}/5
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Заметка</label>
              <Input
                value={retroNotes}
                onChange={(e) => setRetroNotes(e.target.value)}
                placeholder="Комментарий..."
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setShowRetroModal(false)}>
              Отмена
            </Button>
            <Button type="submit" variant="primary">
              Добавить
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
