import type { AppSettings, ExerciseSet, SessionExerciseSnapshot, WorkoutSession } from '@/types';

export function orderSets(sets: ExerciseSet[]) {
  const rank = { bilateral: 0, left: 1, right: 2 };
  return sets.toSorted((a,b) => Number(b.setType === 'warmup') - Number(a.setType === 'warmup') ||
    a.setNumber - b.setNumber || rank[a.side] - rank[b.side]);
}

export function restAfterSet(set: ExerciseSet, snap: SessionExerciseSnapshot, sets: ExerciseSet[], mode: AppSettings['sideRest']) {
  if (snap.unilateral && mode !== 'each' && sets.some(other =>
    other.sessionExerciseId === snap.id && other.setNumber === set.setNumber &&
    other.setType === set.setType && other.side !== set.side && !other.completed)) {
    return mode === 'short' ? 15 : 0;
  }
  return snap.restSeconds;
}

export function reorder(s: WorkoutSession, ids: string[]) {
  const byId = new Map(s.templateSnapshot.exercises.map(ex => [ex.id, ex]));
  if (ids.length !== s.templateSnapshot.exercises.length || new Set(ids).size !== ids.length)
    throw new Error('Список упражнений изменился');
  s.templateSnapshot.exercises = ids.map((id, order) => {
    const exercise = byId.get(id);
    if (!exercise) throw new Error('Упражнение не найдено');
    return { ...exercise, order };
  });
}
