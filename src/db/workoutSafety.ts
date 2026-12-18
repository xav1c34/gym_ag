import type { ExerciseSet, WorkoutSession } from '@/types';
import { db, type GymTrackDatabase } from './database';
import { workoutSessionSchema, exerciseSetSchema } from '@/utils/validation';

export function elapsedSeconds(session: WorkoutSession, now = Date.now()) {
  return Math.max(0, Math.floor(((session.pausedAtMs ?? now) -
    Date.parse(session.startedAt) - (session.pausedMs ?? 0)) / 1000));
}

function pause(session: WorkoutSession, now: number) {
  if (session.pausedAtMs != null) return;
  session.pausedAtMs = now;
  const timer = session.activeTimer;
  if (timer?.endsAtMs != null && timer.endsAtMs > now) {
    session.resumeRest = true;
    timer.pausedRemainingMs = timer.endsAtMs - now;
    timer.endsAtMs = null;
  }
}

export function toggleWorkoutPause(session: WorkoutSession, now = Date.now()) {
  if (session.pausedAtMs == null) return pause(session, now);
  const delta = Math.max(0, now - session.pausedAtMs);
  session.pausedMs = (session.pausedMs ?? 0) + delta;
  for (const ex of session.templateSnapshot.exercises) {
    if (ex.remindAtMs) ex.remindAtMs += delta;
  }
  const timer = session.activeTimer;
  if (session.resumeRest && timer?.pausedRemainingMs != null) {
    timer.endsAtMs = now + timer.pausedRemainingMs;
    timer.pausedRemainingMs = null;
  }
  delete session.pausedAtMs;
  delete session.resumeRest;
}

export async function moveToTrash(id: string, store = db) {
  await store.transaction('rw', store.workoutSessions, async () => {
    const session = await store.workoutSessions.get(id);
    if (!session || session.status === 'cancelled') return;
    if (session.status === 'active') pause(session, Date.now());
    session.deletedAt = new Date().toISOString();
    session.status = 'cancelled';
    await store.workoutSessions.put(session);
  });
}

export async function changeTrash(id: string, action: 'restore' | 'purge', store = db) {
  return store.transaction('rw', store.workoutSessions, store.exerciseSets, async () => {
    const s = await store.workoutSessions.get(id);
    if (s?.status !== 'cancelled') throw new Error('Запись уже изменена');
    if (action === 'purge') {
      await store.exerciseSets.where('workoutSessionId').equals(id).delete();
      await store.workoutSessions.delete(id);
      return;
    }
    if (!s.completedAt && await store.workoutSessions.where('status').equals('active').count()) {
      throw new Error('Сначала завершите текущую тренировку');
    }
    s.status = s.completedAt ? 'completed' : 'active';
    delete s.deletedAt;
    await store.workoutSessions.put(s);
    return s;
  });
}

async function capture(id: string, store: GymTrackDatabase) {
  const session = await store.workoutSessions.get(id);
  if (!session) throw new Error('Тренировка не найдена');
  const sets = await store.exerciseSets.where('workoutSessionId').equals(id).toArray();
  const next = (await store.settings.get('app-settings'))?.currentTemplateId;
  return { session, sets, next };
}

type Snapshot = Awaited<ReturnType<typeof capture>>;
export interface UndoEntry {
  label: string;
  before: Snapshot;
  after: Snapshot;
}

// Capture the exact rows affected by a command, in the same transaction as the write.
export function recordAction(id: string, label: string, action: (s: WorkoutSession, sets: ExerciseSet[]) => Promise<unknown>, store = db) {
  return store.transaction('rw', store.tables, async () => {
    const before = await capture(id, store);
    if (before.session.status !== 'active') throw new Error('Тренировка уже завершена');
    await action(structuredClone(before.session), before.sets);
    const after = await capture(id, store);
    return { label, before, after };
  });
}

export function undoAction({before, after}: UndoEntry, store = db) {
  return store.transaction('rw', store.tables, async () => {
    const id = before.session.id;
    const current = await capture(id, store);
    if (JSON.stringify(current) !== JSON.stringify(after)) {
      throw new Error('Данные уже изменились. Отмена заблокирована для защиты новых записей.');
    }
    if (after.session.status !== 'active' && await store.workoutSessions.where('status').equals('active').count()) {
      throw new Error('Уже начата другая тренировка');
    }
    const ids = new Set(before.sets.map(s => s.id));
    const previous = await store.exerciseSets.bulkGet([...ids]);
    if (previous.some(s => s && s.workoutSessionId !== id)) throw new Error('Конфликт подходов');
    await store.exerciseSets.bulkDelete(after.sets.filter(s => !ids.has(s.id)).map(s => s.id));
    await store.exerciseSets.bulkPut(before.sets);
    await store.workoutSessions.put(before.session);
    if (before.next !== after.next) await store.settings.update('app-settings', {currentTemplateId: before.next});
    return before.session;
  });
}

// Never persist copies of the user's workout log in localStorage.
export let recentFinish: UndoEntry | undefined;
export function rememberFinish(entry?: UndoEntry) { recentFinish = entry; }

export async function inspectDatabase(store = db) {
  return store.transaction('r', store.tables, async () => {
    const [exercises, templates, sessions, sets, settings] = await Promise.all([
      store.exercises.toArray(), store.workoutTemplates.toArray(), store.workoutSessions.toArray(),
      store.exerciseSets.toArray(), store.settings.get('app-settings')
    ]);
    const problems: string[] = [];
    const exerciseIds = new Set(exercises.map(ex => ex.id));
    const variants = new Set(['default', 'leg-press-standard', ...(settings?.equipmentVariants.map(v => v.id) ?? [])]);
    const links = new Map<string, Map<string, string>>();
    if (!settings) problems.push('Нет настроек приложения');
    if (sessions.filter(s => s.status === 'active').length > 1) problems.push('Несколько активных тренировок');
    for (const t of templates) {
      for (const e of t.exercises) if (!exerciseIds.has(e.exerciseId)) problems.push(t.name + ' · нет упражнения ' + e.exerciseId);
    }
    for (const s of sessions) {
      if (!workoutSessionSchema.safeParse(s).success) {
        problems.push('Повреждённая запись ' + s.id);
        continue;
      }
      const name = s.templateSnapshot.name + ' · ' + s.startedAt.slice(0, 10);
      if (!Number.isFinite(Date.parse(s.startedAt)) || (s.status === 'completed' &&
        (!s.completedAt || !(Date.parse(s.completedAt) >= Date.parse(s.startedAt))))) problems.push(name + ' · проверь дату');
      const map = new Map<string, string>();
      for (const e of s.templateSnapshot.exercises) {
        if (map.has(e.id)) problems.push(name + ' · повтор идентификатора упражнения');
        map.set(e.id, e.exerciseId);
        if (!exerciseIds.has(e.exerciseId)) problems.push(name + ' · нет в библиотеке · ' + e.exerciseName);
        if (!variants.has(e.equipmentVariantId)) problems.push(name + ' · нет варианта оборудования · ' + e.exerciseName);
      }
      links.set(s.id, map);
    }
    const seen = new Set<string>();
    for (const s of sets) {
      if (!exerciseSetSchema.safeParse(s).success) problems.push('Некорректный подход ' + s.id);
      if (links.get(s.workoutSessionId)?.get(s.sessionExerciseId) !== s.exerciseId) problems.push('Нет связи с упражнением или тренировкой · ' + s.id);
      const key = JSON.stringify([s.workoutSessionId, s.sessionExerciseId, s.setType, s.setNumber, s.side]);
      if (seen.has(key)) problems.push('Возможный дубль подхода · ' + s.id);
      seen.add(key);
    }
    return { problems, sessions: sessions.length, sets: sets.length };
  });
}
