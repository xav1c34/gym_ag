import type { BackupPayload, Exercise } from '@/types';
import { backupPayloadSchema } from '@/utils/validation';
import { CURRENT_SCHEMA_VERSION, db, type GymTrackDatabase } from './database';
import { ensureDatabaseSeeded } from './seed';

export async function exportBackupPayload(
  targetDb: GymTrackDatabase = db
): Promise<BackupPayload> {
  await ensureDatabaseSeeded(targetDb);
  // Read every table from the same snapshot, even if a second tab is editing.
  return targetDb.transaction('rw', targetDb.tables, async () => {
    const [settings, exercises, workoutTemplates, workoutSessions, exerciseSets, bodyMeasurements] =
      await Promise.all([
        targetDb.settings.get('app-settings'),
        targetDb.exercises.toArray(),
        targetDb.workoutTemplates.toArray(),
        targetDb.workoutSessions.toArray(),
        targetDb.exerciseSets.toArray(),
        targetDb.bodyMeasurements.toArray()
      ]);

    if (!settings) throw new Error('Настройки приложения не найдены');
    const exportedAt = new Date().toISOString();
    await targetDb.settings.update('app-settings', { lastBackupAt: exportedAt });

    return {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt,
      profile: settings.userProfile,
      settings: { ...settings, lastBackupAt: exportedAt },
      exercises,
      workoutTemplates,
      workoutSessions,
      exerciseSets,
      bodyMeasurements
    };
  });
}

export function validateBackupJson(rawText: string): {
  ok: boolean;
  payload?: BackupPayload;
  error?: string;
} {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Файл не является корректным JSON.' };
  }

  const result = backupPayloadSchema.safeParse(parsedJson);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    return {
      ok: false,
      error: `Некорректная структура резервной копии: ${firstIssue?.path.join('.') || 'корень'} — ${firstIssue?.message ?? 'ошибка валидации'}`
    };
  }

  if (result.data.schemaVersion > CURRENT_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Версия схемы файла (${result.data.schemaVersion}) новее текущей версии приложения (${CURRENT_SCHEMA_VERSION}). Обновите приложение.`
    };
  }

  return { ok: true, payload: result.data };
}

export async function importBackupPayload(
  payload: BackupPayload,
  mode: 'merge' | 'replace',
  targetDb: GymTrackDatabase = db
): Promise<{ importedSessions: number; importedSets: number; importedExercises: number }> {
  return targetDb.transaction(
    'rw',
    [
      targetDb.exercises,
      targetDb.workoutTemplates,
      targetDb.workoutSessions,
      targetDb.exerciseSets,
      targetDb.bodyMeasurements,
      targetDb.settings
    ],
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          targetDb.exercises.clear(),
          targetDb.workoutTemplates.clear(),
          targetDb.workoutSessions.clear(),
          targetDb.exerciseSets.clear(),
          targetDb.bodyMeasurements.clear(),
          targetDb.settings.clear()
        ]);

        if (payload.exercises.length > 0) await targetDb.exercises.bulkAdd(payload.exercises);
        if (payload.workoutTemplates.length > 0) {
          await targetDb.workoutTemplates.bulkAdd(payload.workoutTemplates);
        }
        if (payload.workoutSessions.length > 0) {
          await targetDb.workoutSessions.bulkAdd(payload.workoutSessions);
        }
        if (payload.exerciseSets.length > 0) {
          await targetDb.exerciseSets.bulkAdd(payload.exerciseSets);
        }
        if (payload.bodyMeasurements.length > 0) {
          await targetDb.bodyMeasurements.bulkAdd(payload.bodyMeasurements);
        }
        await targetDb.settings.put({
          ...payload.settings,
          id: 'app-settings',
          userProfile: payload.profile ?? payload.settings.userProfile
        });

        return {
          importedSessions: payload.workoutSessions.length,
          importedSets: payload.exerciseSets.length,
          importedExercises: payload.exercises.length
        };
      }

      // Only incoming rows are remapped. Existing records always win on ID collisions.
      const [existingEx, templates, sessions, sets, measurements, active] = await Promise.all([
        targetDb.exercises.toArray(),
        targetDb.workoutTemplates.toCollection().primaryKeys(),
        targetDb.workoutSessions.toCollection().primaryKeys(),
        targetDb.exerciseSets.toCollection().primaryKeys(),
        targetDb.bodyMeasurements.toCollection().primaryKeys(),
        targetDb.workoutSessions.where('status').equals('active').first()
      ]);

      const byId = new Map(existingEx.map(e => [e.id, e]));
      const bySeed = new Map<string, string>();
      for (const e of existingEx) {
        if (e.seedKey) bySeed.set(e.seedKey, e.id);
      }
      const remap = new Map<string, string>();
      const additions: Exercise[] = [];
      for (const e of payload.exercises) {
        const existing = byId.get(e.id);
        if (existing && (existing.seedKey || '') !== (e.seedKey || '')) {
          throw new Error('Конфликт идентификаторов упражнений. Объединение отменено.');
        }
        if (existing) continue;
        const localId = e.seedKey && bySeed.get(e.seedKey);
        if (localId) {
          remap.set(e.id, localId);
        } else {
          additions.push(e);
          if (e.seedKey) bySeed.set(e.seedKey, e.id);
        }
      }

      const resolve = (id: string) => remap.get(id) ?? id;
      const link = <T extends { exerciseId: string }>(item: T) => ({
        ...item, exerciseId: resolve(item.exerciseId)
      });
      const missing = (ids: string[]) => {
        const known = new Set(ids);
        return (row: { id: string }) => !known.has(row.id);
      };
      const newExercises = additions.map(e => ({
        ...e, alternativeExerciseIds: e.alternativeExerciseIds.map(resolve)
      }));
      const newTemplates = payload.workoutTemplates.filter(missing(templates)).map(t => ({
        ...t, exercises: t.exercises.map(link)
      }));
      const newSessions = payload.workoutSessions.filter(missing(sessions)).map(s => ({
        ...s,
        templateSnapshot: {
          ...s.templateSnapshot, exercises: s.templateSnapshot.exercises.map(link)
        }
      }));
      if (newSessions.filter(s => s.status === 'active').length + Number(!!active) > 1) {
        throw new Error('В копии есть незавершённая тренировка. Завершите текущую перед объединением.');
      }
      const newSets = payload.exerciseSets.filter(missing(sets)).map(link);
      const newMeas = payload.bodyMeasurements.filter(missing(measurements));

      if (newExercises.length > 0) await targetDb.exercises.bulkAdd(newExercises);
      if (newTemplates.length > 0) await targetDb.workoutTemplates.bulkAdd(newTemplates);
      if (newSessions.length > 0) await targetDb.workoutSessions.bulkAdd(newSessions);
      if (newSets.length > 0) await targetDb.exerciseSets.bulkAdd(newSets);
      if (newMeas.length > 0) await targetDb.bodyMeasurements.bulkAdd(newMeas);

      return {
        importedSessions: newSessions.length,
        importedSets: newSets.length,
        importedExercises: newExercises.length
      };
    }
  );
}
