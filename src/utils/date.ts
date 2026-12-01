import {
  addDays,
  differenceInCalendarDays,
  endOfWeek,
  format,
  isSameDay,
  startOfWeek
} from 'date-fns';
import { ru } from 'date-fns/locale';
import type { BodyMeasurement, WorkoutSession } from '@/types';

export function getLocalDateKey(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'yyyy-MM-dd');
}

export function formatRussianDate(date: Date | string, pattern = 'd MMM yyyy'): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, pattern, { locale: ru });
}

export function formatDurationCompact(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatMinutesRussian(minutes: number): string {
  const rounded = Math.max(1, Math.round(minutes));
  return `${rounded} мин`;
}

export interface WeekDayStatus {
  date: Date;
  dateKey: string;
  isoWeekday: number; // 1 = Mon .. 7 = Sun
  shortLabel: string;
  dayNumber: string;
  isToday: boolean;
  isScheduled: boolean;
  completedSessions: WorkoutSession[];
}

export function getCurrentWeekCalendar(
  sessions: WorkoutSession[],
  scheduledWeekdays: number[],
  referenceDate = new Date()
): WeekDayStatus[] {
  const weekStart = startOfWeek(referenceDate, { weekStartsOn: 1 });
  const completed = sessions.filter((s) => s.status === 'completed');

  return Array.from({ length: 7 }, (_, idx) => {
    const date = addDays(weekStart, idx);
    const isoWeekday = idx + 1;
    const dateKey = format(date, 'yyyy-MM-dd');
    const daySessions = completed.filter((s) =>
      isSameDay(new Date(s.completedAt ?? s.startedAt), date)
    );
    return {
      date,
      dateKey,
      isoWeekday,
      shortLabel: format(date, 'EEEEEE', { locale: ru }).replace('.', ''),
      dayNumber: format(date, 'd'),
      isToday: isSameDay(date, referenceDate),
      isScheduled: scheduledWeekdays.includes(isoWeekday),
      completedSessions: daySessions
    };
  });
}

export function countWorkoutsInCurrentWeek(
  sessions: WorkoutSession[],
  referenceDate = new Date()
): number {
  const start = startOfWeek(referenceDate, { weekStartsOn: 1 });
  const end = endOfWeek(referenceDate, { weekStartsOn: 1 });
  return sessions.filter((s) => {
    if (s.status !== 'completed') return false;
    const d = new Date(s.completedAt ?? s.startedAt);
    return d >= start && d <= end;
  }).length;
}

export interface WeightTrendPoint {
  date: string;
  label: string;
  weightKg: number;
  rolling7Avg: number | null;
}

/**
 * Computes chronological body weight series with 7-day rolling average (when >= 3 points exist in 7-day window).
 */
export function computeBodyWeightSeries(measurements: BodyMeasurement[]): WeightTrendPoint[] {
  const withWeight = measurements
    .filter((m): m is BodyMeasurement & { bodyWeight: number } => m.bodyWeight !== null && m.bodyWeight > 0)
    .toSorted((a, b) => a.date.localeCompare(b.date));

  return withWeight.map((point, idx) => {
    const pointDate = new Date(point.date);
    const windowPoints = withWeight.slice(0, idx + 1).filter((candidate) => {
      const diff = differenceInCalendarDays(pointDate, new Date(candidate.date));
      return diff >= 0 && diff <= 6;
    });

    const rolling7Avg =
      withWeight.length >= 4 && windowPoints.length >= 2
        ? Math.round(
            (windowPoints.reduce((sum, p) => sum + p.bodyWeight, 0) / windowPoints.length) * 10
          ) / 10
        : null;

    return {
      date: point.date,
      label: format(pointDate, 'd MMM', { locale: ru }),
      weightKg: point.bodyWeight,
      rolling7Avg
    };
  });
}

export function shouldShowBackupReminder(params: {
  lastBackupAt: string | null;
  lastBackupReminderDismissedAt: string | null;
  completedWorkoutsCount: number;
  now?: Date;
}): boolean {
  if (params.completedWorkoutsCount === 0) return false;
  const now = params.now ?? new Date();

  if (params.lastBackupReminderDismissedAt) {
    const daysSinceDismiss = differenceInCalendarDays(
      now,
      new Date(params.lastBackupReminderDismissedAt)
    );
    if (daysSinceDismiss < 1) return false;
  }

  if (!params.lastBackupAt) {
    return true;
  }

  return differenceInCalendarDays(now, new Date(params.lastBackupAt)) >= 7;
}
