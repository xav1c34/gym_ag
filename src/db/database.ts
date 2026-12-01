import Dexie, { type Table } from 'dexie';
import type {
  AppSettings,
  BodyMeasurement,
  Exercise,
  ExerciseSet,
  WorkoutSession,
  WorkoutTemplate
} from '@/types';

export const DB_NAME = 'gymtrack-db';
export const CURRENT_SCHEMA_VERSION = 1;

export class GymTrackDatabase extends Dexie {
  exercises!: Table<Exercise, string>;
  workoutTemplates!: Table<WorkoutTemplate, string>;
  workoutSessions!: Table<WorkoutSession, string>;
  exerciseSets!: Table<ExerciseSet, string>;
  bodyMeasurements!: Table<BodyMeasurement, string>;
  settings!: Table<AppSettings, string>;

  constructor(name = DB_NAME) {
    super(name);
    this.version(1).stores({
      exercises: 'id, seedKey, name, equipment, archived, *primaryMuscles, createdAt',
      workoutTemplates: 'id, seedKey, cycleOrder, createdAt',
      workoutSessions: 'id, templateId, status, startedAt, completedAt',
      exerciseSets:
        'id, workoutSessionId, sessionExerciseId, exerciseId, completed, completedAt, [exerciseId+completed], [workoutSessionId+sessionExerciseId]',
      bodyMeasurements: 'id, date, createdAt',
      settings: 'id'
    });
  }
}

export const db = new GymTrackDatabase();

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  throw new Error('crypto.randomUUID недоступен в текущем окружении');
}

export interface StoragePersistenceResult {
  supported: boolean;
  persisted: boolean;
}

export async function requestPersistentStorage(): Promise<StoragePersistenceResult> {
  if (typeof navigator === 'undefined' || !navigator.storage || typeof navigator.storage.persist !== 'function') {
    return { supported: false, persisted: false };
  }
  try {
    const already =
      typeof navigator.storage.persisted === 'function' ? await navigator.storage.persisted() : false;
    if (already) {
      return { supported: true, persisted: true };
    }
    const granted = await navigator.storage.persist();
    return { supported: true, persisted: granted };
  } catch {
    return { supported: true, persisted: false };
  }
}

export async function checkIndexedDbAvailability(): Promise<{ ok: boolean; error?: string }> {
  try {
    await db.open();
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Не удалось открыть локальное хранилище IndexedDB';
    return { ok: false, error: message };
  }
}
