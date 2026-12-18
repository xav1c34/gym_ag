import { useMass } from '@/hooks/useMass';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowRight,
  Calendar,
  ChevronRight,
  Clock,
  Download,
  Dumbbell,
  Flame,
  Play,
  Plus,
  Scale,
  Settings2,
  Sparkles,
  Trophy
} from 'lucide-react';
import * as React from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { db } from '@/db/database';
import {
  startAdHocWorkoutSession,
  startWorkoutFromTemplate,
  updateSettings
} from '@/db/repositories';
import { ProgramPresetsModal } from '@/features/program/ProgramPresetsModal';
import { BodyMeasurementModal } from '@/features/settings/BodyMeasurementModal';
import { useAppStore } from '@/stores/appStore';
import { computeGeneralAnalytics } from '@/utils/analytics';
import {
  countWorkoutsInCurrentWeek,
  formatMinutesRussian,
  formatRussianDate,
  getCurrentWeekCalendar,
  shouldShowBackupReminder
} from '@/utils/date';
import { countTemplateWorkingSets, estimateTemplateDurationMinutes } from '@/utils/metrics';
import { computePersonalRecords, getRecentPersonalRecordsList } from '@/utils/records';

export function HomePage() {
  const mass = useMass();
  const settings = useAppStore((s) => s.settings);
  const activeSession = useAppStore((s) => s.activeSession);
  const setActiveSession = useAppStore((s) => s.setActiveSession);
  const setSettings = useAppStore((s) => s.setSettings);
  const navigate = useAppStore((s) => s.navigate);
  const pushToast = useAppStore((s) => s.pushToast);

  const [showTemplatePicker, setShowTemplatePicker] = React.useState(false);
  const [showPresetsModal, setShowPresetsModal] = React.useState(false);
  const [showBodyModal, setShowBodyModal] = React.useState(false);
  const [starting, setStarting] = React.useState(false);

  const templates = useLiveQuery(
    async () => (await db.workoutTemplates.toArray()).toSorted((a, b) => a.cycleOrder - b.cycleOrder),
    [],
    []
  );
  const exercises = useLiveQuery(() => db.exercises.toArray(), [], []);
  const allSessions = useLiveQuery(() => db.workoutSessions.toArray(), [], []);
  const allSets = useLiveQuery(() => db.exerciseSets.toArray(), [], []);
  const measurements = useLiveQuery(
    async () => (await db.bodyMeasurements.toArray()).toSorted((a, b) => b.date.localeCompare(a.date)),
    [],
    []
  );

  const completedSessions = React.useMemo(
    () => allSessions.filter((s) => s.status === 'completed'),
    [allSessions]
  );

  const unilateralMap = React.useMemo(
    () => new Map(exercises.map((e) => [e.id, e.unilateral])),
    [exercises]
  );

  const nextTemplate = React.useMemo(() => {
    if (templates.length === 0) return null;
    if (settings?.currentTemplateId) {
      const found = templates.find((t) => t.id === settings.currentTemplateId);
      if (found) return found;
    }
    return templates[0] ?? null;
  }, [templates, settings?.currentTemplateId]);

  const weeklyCount = React.useMemo(
    () => countWorkoutsInCurrentWeek(completedSessions),
    [completedSessions]
  );
  const weeklyGoal = settings?.weeklyWorkoutGoal ?? 3;
  const weekDays = React.useMemo(
    () => getCurrentWeekCalendar(completedSessions, settings?.workoutSchedule ?? []),
    [completedSessions, settings?.workoutSchedule]
  );

  const generalStats = React.useMemo(
    () => computeGeneralAnalytics(completedSessions, allSets),
    [completedSessions, allSets]
  );

  const recentPrs = React.useMemo(() => {
    const recordsMap = computePersonalRecords(completedSessions, allSets, exercises);
    return getRecentPersonalRecordsList(recordsMap, 4, mass.label);
  }, [completedSessions, allSets, exercises, mass]);

  const latestWeightEntry = React.useMemo(
    () => measurements.find((m) => m.bodyWeight !== null),
    [measurements]
  );

  const showBackupHint = Boolean(
    settings &&
      shouldShowBackupReminder({
        lastBackupAt: settings.lastBackupAt,
        lastBackupReminderDismissedAt: settings.lastBackupReminderDismissedAt,
        completedWorkoutsCount: completedSessions.length
      })
  );

  const handleStartWorkout = async (templateId: string) => {
    setStarting(true);
    try {
      const session = await startWorkoutFromTemplate(templateId, db);
      setActiveSession(session);
      setShowTemplatePicker(false);
      navigate('/workout');
    } catch (err) {
      pushToast({
        title: 'Не удалось начать тренировку',
        description: err instanceof Error ? err.message : 'Ошибка старта',
        tone: 'error'
      });
    } finally {
      setStarting(false);
    }
  };

  const handleSwitchCycleTemplate = async (templateId: string) => {
    const updated = await updateSettings({ currentTemplateId: templateId }, db);
    setSettings(updated);
    setShowTemplatePicker(false);
  };

  const handleStartAdHocWorkout = async () => {
    setStarting(true);
    try {
      const session = await startAdHocWorkoutSession(db);
      setActiveSession(session);
      setShowTemplatePicker(false);
      navigate('/workout');
    } catch (err) {
      pushToast({
        title: 'Не удалось начать тренировку',
        description: err instanceof Error ? err.message : 'Ошибка старта',
        tone: 'error'
      });
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Page header */}
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            GymTrack
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Дневник тренировок · {formatRussianDate(new Date(), 'EEEE, d MMMM')}
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => navigate('/settings')}
          aria-label="Открыть настройки профиля"
        >
          <Settings2 className="h-4 w-4" aria-hidden="true" />
          Профиль
        </Button>
      </header>

      {/* Active unfinished workout card */}
      {activeSession && (
        <Card className="border-[var(--accent)]/60 bg-[var(--accent-muted)]">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <Badge variant="accent">Незавершённая тренировка</Badge>
              <h2 className="mt-1.5 truncate text-lg font-bold text-[var(--text-primary)]">
                {activeSession.templateSnapshot.name}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Начата {formatRussianDate(activeSession.startedAt, 'd MMM в HH:mm')}
              </p>
            </div>
            <Button
              variant="primary"
              size="md"
              onClick={() => navigate('/workout')}
              className="shrink-0"
            >
              Продолжить
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </Card>
      )}

      {/* Next scheduled workout card */}
      <Card>
        {nextTemplate ? (
          <>
            <CardHeader>
              <div>
                <span className="text-xs font-medium uppercase tracking-wider text-[var(--accent-text)]">
                  Следующая по циклу
                </span>
                <CardTitle className="mt-0.5 text-xl">{nextTemplate.name}</CardTitle>
                {nextTemplate.description && (
                  <p className="text-sm text-[var(--text-secondary)]">{nextTemplate.description}</p>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowTemplatePicker(true)}
                className="shrink-0"
              >
                Выбрать день
              </Button>
            </CardHeader>

            <div className="mb-4 grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-[var(--bg-secondary)] p-2.5">
                <span className="block text-[11px] text-[var(--text-secondary)]">Упражнений</span>
                <strong className="text-base font-bold tabular-nums">
                  {nextTemplate.exercises.length}
                </strong>
              </div>
              <div className="rounded-xl bg-[var(--bg-secondary)] p-2.5">
                <span className="block text-[11px] text-[var(--text-secondary)]">Рабочих подх.</span>
                <strong className="text-base font-bold tabular-nums">
                  {countTemplateWorkingSets(nextTemplate)}
                </strong>
              </div>
              <div className="rounded-xl bg-[var(--bg-secondary)] p-2.5">
                <span className="flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  Время
                </span>
                <strong className="text-base font-bold tabular-nums">
                  ~{formatMinutesRussian(estimateTemplateDurationMinutes(nextTemplate, unilateralMap))}
                </strong>
              </div>
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full"
              disabled={starting || Boolean(activeSession)}
              onClick={() => void handleStartWorkout(nextTemplate.id)}
            >
              <Play className="h-5 w-5" aria-hidden="true" />
              {activeSession ? 'Сначала завершите текущую' : 'Начать тренировку'}
            </Button>
          </>
        ) : (
          <>
            <CardHeader>
              <div>
                <span className="text-xs font-medium uppercase tracking-wider text-[var(--accent-text)]">
                  Быстрый старт
                </span>
                <CardTitle className="mt-0.5 text-xl">Программа ещё не задана</CardTitle>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Создайте собственные тренировочные дни или запустите свободную тренировку прямо сейчас.
                </p>
              </div>
            </CardHeader>

            <div className="space-y-2">
              <Button
                variant="primary"
                size="lg"
                className="w-full"
                disabled={starting || Boolean(activeSession)}
                onClick={() => void handleStartAdHocWorkout()}
              >
                <Play className="h-5 w-5" aria-hidden="true" />
                {activeSession ? 'Сначала завершите текущую' : 'Свободная тренировка'}
              </Button>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Button
                  variant="secondary"
                  size="lg"
                  className="w-full"
                  onClick={() => setShowPresetsModal(true)}
                >
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                  Выбрать пресет
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  className="w-full"
                  onClick={() => navigate('/program')}
                >
                  <Plus className="h-5 w-5" aria-hidden="true" />
                  Создать программу
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* Current week calendar & X / 3 counter */}
      <Card>
        <CardHeader className="mb-2">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
            <CardTitle>Текущая неделя</CardTitle>
          </div>
          <Badge variant={weeklyCount >= weeklyGoal ? 'accent' : 'default'} className="tabular-nums">
            {weeklyCount} / {weeklyGoal}
          </Badge>
        </CardHeader>

        <div className="grid grid-cols-7 gap-1.5">
          {weekDays.map((day) => {
            const done = day.completedSessions.length > 0;
            return (
              <div
                key={day.dateKey}
                className={`flex flex-col items-center rounded-xl border py-2 text-center ${
                  done
                    ? 'border-[var(--accent)] bg-[var(--accent-muted)]'
                    : day.isToday
                      ? 'border-[var(--text-secondary)] bg-[var(--bg-secondary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                }`}
              >
                <span className="text-[11px] capitalize text-[var(--text-secondary)]">
                  {day.shortLabel}
                </span>
                <span className="mt-0.5 text-sm font-bold tabular-nums text-[var(--text-primary)]">
                  {day.dayNumber}
                </span>
                <span
                  className={`mt-1 h-1.5 w-1.5 rounded-full ${
                    done
                      ? 'bg-[var(--accent)]'
                      : day.isScheduled
                        ? 'bg-[var(--text-secondary)]/60'
                        : 'bg-transparent'
                  }`}
                  aria-label={
                    done
                      ? 'Тренировка выполнена'
                      : day.isScheduled
                        ? 'Запланированный день'
                        : undefined
                  }
                />
              </div>
            );
          })}
        </div>
        <p className="mt-2.5 text-xs text-[var(--text-secondary)]">
          Пропуск запланированного дня не сбрасывает ваш тренировочный цикл.
        </p>
      </Card>

      {/* 7-day backup reminder */}
      {showBackupHint && (
        <Card className="border-[var(--warning)]/40 bg-[var(--warning-muted)]">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Рекомендуется резервная копия
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Все данные хранятся локально на устройстве. Сохраните JSON-файл раз в неделю.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate('/settings')}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Экспорт
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  const updated = await updateSettings(
                    { lastBackupReminderDismissedAt: new Date().toISOString() },
                    db
                  );
                  setSettings(updated);
                }}
              >
                Позже
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Optional local profile setup hint (when unconfigured) */}
      {settings && !settings.userProfile.isConfigured && (
        <Card>
          <CardHeader className="mb-2">
            <CardTitle className="text-sm">Персональные настройки</CardTitle>
            <Badge variant="muted">На устройстве</Badge>
          </CardHeader>
          <p className="text-xs text-[var(--text-secondary)]">
            Укажите свой профиль, расписание тренировок и настройки тренажёров. Все данные хранятся только локально.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => navigate('/settings')}>
              Настроить профиль
            </Button>
          </div>
        </Card>
      )}

      {/* Volume summary + Body weight quick cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Card>
          <CardHeader className="mb-2">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
              <CardTitle>Объём</CardTitle>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/progress')}
              className="-my-2 -mr-2"
            >
              Подробнее
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </CardHeader>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[var(--bg-secondary)] p-2">
              <span className="block text-[11px] text-[var(--text-secondary)]">Неделя</span>
              <strong className="text-base font-bold tabular-nums">
                {generalStats.weekWorkouts}
              </strong>
            </div>
            <div className="rounded-xl bg-[var(--bg-secondary)] p-2">
              <span className="block text-[11px] text-[var(--text-secondary)]">Месяц</span>
              <strong className="text-base font-bold tabular-nums">
                {generalStats.monthWorkouts}
              </strong>
            </div>
            <div className="rounded-xl bg-[var(--bg-secondary)] p-2">
              <span className="block text-[11px] text-[var(--text-secondary)]">Подходов</span>
              <strong className="text-base font-bold tabular-nums">
                {generalStats.totalWorkingSets}
              </strong>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader className="mb-2">
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
              <CardTitle>Масса тела</CardTitle>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowBodyModal(true)}
              className="-my-1"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Записать
            </Button>
          </CardHeader>
          {latestWeightEntry && latestWeightEntry.bodyWeight !== null ? (
            <div>
              <p className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                {mass.label(latestWeightEntry.bodyWeight)}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                От {formatRussianDate(latestWeightEntry.date, 'd MMM yyyy')}
              </p>
            </div>
          ) : settings?.userProfile.weightKg ? (
            <div>
              <p className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                {mass.label(settings.userProfile.weightKg)}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">Из профиля</p>
            </div>
          ) : (
            <p className="text-xs text-[var(--text-secondary)]">
              Нет зарегистрированных замеров массы тела.
            </p>
          )}
        </Card>
      </div>

      {/* Recent Personal Records */}
      <Card>
        <CardHeader className="mb-2">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
            <CardTitle>Личные рекорды</CardTitle>
          </div>
          {recentPrs.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/progress')}
              className="-my-2 -mr-2"
            >
              Все
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
        </CardHeader>

        {recentPrs.length === 0 ? (
          <div className="flex items-center gap-3 rounded-xl bg-[var(--bg-secondary)] p-3 text-xs text-[var(--text-secondary)]">
            <Dumbbell className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>
              Личные рекорды появятся автоматически после завершения первой тренировки по реальным подходам.
            </span>
          </div>
        ) : (
          <ul className="space-y-2">
            {recentPrs.map((pr) => (
              <li
                key={pr.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-secondary)] px-3 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[var(--text-primary)]">
                    {pr.exerciseName}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {pr.label} · {formatRussianDate(pr.dateIso, 'd MMM')}
                  </p>
                </div>
                <Badge variant="accent" className="tabular-nums">
                  {pr.valueText}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Template Picker Modal */}
      <ModalDialog
        open={showTemplatePicker}
        onClose={() => setShowTemplatePicker(false)}
        title="Выбор тренировочного дня"
        description="Вы можете сразу запустить любой день или назначить его следующим по циклу."
      >
        <div className="space-y-2.5">
          {templates.map((tpl) => {
            const isNext = nextTemplate?.id === tpl.id;
            return (
              <div
                key={tpl.id}
                className={`rounded-2xl border p-3 ${
                  isNext
                    ? 'border-[var(--accent)] bg-[var(--accent-muted)]/50'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-[var(--text-primary)]">{tpl.name}</h2>
                      {isNext && <Badge variant="accent">Следующая</Badge>}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {tpl.description} · {tpl.exercises.length} упр. · {countTemplateWorkingSets(tpl)} подх.
                    </p>
                  </div>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={starting || Boolean(activeSession)}
                    onClick={() => void handleStartWorkout(tpl.id)}
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    Начать сейчас
                  </Button>
                  {!isNext && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleSwitchCycleTemplate(tpl.id)}
                    >
                      Сделать следующей
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
          <div className="border-t border-[var(--border-subtle)] pt-2 flex flex-col gap-2">
            <Button
              variant="secondary"
              size="md"
              className="w-full"
              disabled={starting || Boolean(activeSession)}
              onClick={() => void handleStartAdHocWorkout()}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Свободная тренировка (без шаблона)
            </Button>
            <Button
              variant="ghost"
              size="md"
              className="w-full"
              onClick={() => {
                setShowTemplatePicker(false);
                setShowPresetsModal(true);
              }}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Готовые программы (пресеты)
            </Button>
          </div>
        </div>
      </ModalDialog>

      <ProgramPresetsModal
        open={showPresetsModal}
        onClose={() => setShowPresetsModal(false)}
        hasExistingTemplates={templates.length > 0}
        exercises={exercises}
      />

      <BodyMeasurementModal open={showBodyModal} onClose={() => setShowBodyModal(false)} />
    </div>
  );
}
