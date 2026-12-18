import { z } from 'zod';
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '@/data/labels';
import type {
  AppSettings,
  BodyMeasurement,
  Exercise,
  ExerciseSet,
  MuscleGroup,
  SessionExerciseSnapshot,
  WorkoutSession,
  WorkoutTemplate
} from '@/types';
import { calculateEpley1RM } from '@/utils/metrics';
import { computeActualMuscleVolume } from '@/utils/muscleVolume';
import { detectExercisePlateau } from '@/utils/plateau';
import { type AiConfig } from './aiConfig';
import { callAiStructured } from './aiClient';

const clampInt = (min: number, max: number, fallback: number) =>
  z.preprocess((val) => {
    const n = typeof val === 'string' ? Number(val.trim()) : Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  }, z.number().int().min(min).max(max));

const weekdayArraySchema = z
  .array(z.coerce.number().int())
  .optional()
  .default([])
  .transform((arr) =>
    Array.from(new Set(arr.filter((d) => d >= 1 && d <= 7))).toSorted((a, b) => a - b)
  );

// ============================================================================
// Feature #2: AI Program Generator / Adapter
// ============================================================================

const generatedProgramSchema = z.object({
  title: z.string().trim().min(1).max(160),
  summary: z.string().trim().max(600).optional().default('Сбалансированная программа под ваш запрос.'),
  daysPerWeek: clampInt(1, 7, 3).optional().default(3),
  schedule: weekdayArraySchema,
  days: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(100),
        description: z.string().trim().max(220).optional().default(''),
        scheduledDays: weekdayArraySchema,
        exercises: z
          .array(
            z.object({
              exerciseKey: z.string().trim().min(1),
              targetSets: clampInt(1, 10, 3).optional().default(3),
              minReps: clampInt(1, 50, 8).optional().default(8),
              maxReps: clampInt(1, 60, 12).optional().default(12),
              restSeconds: clampInt(15, 600, 120).optional().default(120),
              targetRir: z
                .union([z.null(), z.coerce.number().int()])
                .optional()
                .default(2)
                .transform((v) => (v === null || !Number.isFinite(v) ? null : Math.min(5, Math.max(0, v))))
            })
          )
          .min(1)
          .max(16)
      })
    )
    .min(1)
    .max(7)
});

export interface GeneratedProgramExercise {
  exercise: Exercise;
  targetSets: number;
  minReps: number;
  maxReps: number;
  restSeconds: number;
  targetRir: number | null;
}

export interface GeneratedProgramDay {
  name: string;
  description: string;
  scheduledDays: number[];
  exercises: GeneratedProgramExercise[];
}

export interface GeneratedProgramResult {
  title: string;
  summary: string;
  daysPerWeek: number;
  schedule: number[];
  days: GeneratedProgramDay[];
}

function resolveExerciseByKeyOrName(rawKey: string, allExercises: Exercise[]): Exercise | undefined {
  const key = rawKey.trim().toLowerCase();
  return (
    allExercises.find((e) => e.seedKey?.toLowerCase() === key || e.id.toLowerCase() === key) ??
    allExercises.find((e) => e.name.trim().toLowerCase() === key)
  );
}

export async function generateAiProgram(params: {
  config: AiConfig;
  promptText: string;
  exercises: Exercise[];
  settings: AppSettings | null;
  existingTemplates: WorkoutTemplate[];
}): Promise<GeneratedProgramResult> {
  const activeExercises = params.exercises.filter((e) => !e.archived);

  // Compact pipe-delimited table reduces prompt tokens by ~3x vs JSON arrays
  const catalogTable = activeExercises
    .map(
      (e) =>
        `${e.seedKey ?? e.id} | ${e.name} | ${e.primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')} | ${EQUIPMENT_LABELS[e.equipment]}`
    )
    .join('\n');

  const profile = params.settings?.userProfile;
  const contextLines = [
    `Цель пользователя: ${profile?.goal || 'не указана'}`,
    `Стаж (мес.): ${profile?.experienceMonths ?? 'не указан'}`,
    `Целевая частота: ${params.settings?.weeklyWorkoutGoal ?? 3} дн./нед.`,
    `Приоритетные мышцы: ${(profile?.priorityMuscles ?? []).map((m) => MUSCLE_LABELS[m]).join(', ') || 'нет'}`,
    `Ограничения/особенности зала: ${profile?.anthropometryNotes || 'нет'}`,
    params.existingTemplates.length > 0
      ? `Текущие дни в программе: ${params.existingTemplates.map((t) => t.name).join(', ')}`
      : ''
  ]
    .filter(Boolean)
    .join('\n');

  const systemPrompt = [
    'Ты профессиональный методист силового тренинга и бодибилдинга.',
    'Твоя задача: составить практичную тренировочную программу под запрос пользователя, строго соблюдая все ограничения и исключения из запроса (если написано "без жима лёжа" или "без верхней тяги блока" — категорически НЕ включай такие упражнения и подбери адекватную замену).',
    '',
    'КРИТИЧЕСКИЕ ПРАВИЛА ФОРМАТА:',
    '1. Выведи ТОЛЬКО один валидный JSON-объект (начинай сразу с { и заканчивай }).',
    '2. НИКАКОГО текста до/после JSON, НИКАКИХ ```json блоков, НИКАКИХ комментариев.',
    '3. Поле exerciseKey должно ТОЧНО совпадать с ключом из первого столбца каталога упражнений ниже.',
    '4. Не выдумывай несуществующие ключи упражнений.',
    '',
    'Пример точной структуры JSON:',
    '{"title":"Верх / Низ (3 дня)","summary":"Упор на верх тела с исключением заданных движений.","daysPerWeek":3,"schedule":[1,3,5],"days":[{"name":"День 1: Верх","description":"Грудь, спина, плечи","scheduledDays":[1],"exercises":[{"exerciseKey":"incline-dumbbell-press-30","targetSets":3,"minReps":8,"maxReps":12,"restSeconds":150,"targetRir":2}]}]}'
  ].join('\n');

  const userPrompt = [
    `ЗАПРОС ПОЛЬЗОВАТЕЛЯ:\n${params.promptText.trim()}`,
    `\nКОНТЕКСТ ПРОФИЛЯ:\n${contextLines}`,
    `\nКАТАЛОГ ДОСТУПНЫХ УПРАЖНЕНИЙ (exerciseKey | Название | Мышцы | Оборудование):\n${catalogTable}`
  ].join('\n');

  const raw = await callAiStructured({
    config: params.config,
    schema: generatedProgramSchema,
    temperature: 0.25,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]
  });

  const resolvedDays: GeneratedProgramDay[] = raw.days
    .map((day) => {
      const resolvedExercises: GeneratedProgramExercise[] = day.exercises
        .map((item): GeneratedProgramExercise | null => {
          const ex = resolveExerciseByKeyOrName(item.exerciseKey, activeExercises);
          if (!ex) return null;
          const minReps = item.minReps;
          const maxReps = Math.max(minReps, item.maxReps);
          return {
            exercise: ex,
            targetSets: item.targetSets,
            minReps,
            maxReps,
            restSeconds: item.restSeconds,
            targetRir: item.targetRir ?? 2
          };
        })
        .filter((x): x is GeneratedProgramExercise => x !== null);

      return {
        name: day.name,
        description: day.description,
        scheduledDays: day.scheduledDays,
        exercises: resolvedExercises
      };
    })
    .filter((d) => d.exercises.length > 0);

  if (resolvedDays.length === 0) {
    throw new Error('ИИ не вернул ни одного упражнения из базы приложения. Попробуйте уточнить запрос.');
  }

  return {
    title: raw.title,
    summary: raw.summary,
    daysPerWeek: raw.daysPerWeek,
    schedule: raw.schedule,
    days: resolvedDays
  };
}

// ============================================================================
// Feature #3: AI Smart Exercise Swap with Working Weight Estimate
// ============================================================================

const swapResponseSchema = z.object({
  suggestions: z
    .array(
      z.object({
        exerciseKey: z.string().trim().min(1),
        reason: z.string().trim().min(1).max(280),
        suggestedWeightKg: z
          .union([z.null(), z.coerce.number()])
          .optional()
          .default(null)
          .transform((v) =>
            v === null || !Number.isFinite(v) || v < 0 ? null : Math.min(1500, v)
          )
      })
    )
    .min(1)
    .max(4)
});

export interface AiSwapSuggestion {
  exercise: Exercise;
  reason: string;
  suggestedWeightKg: number | null;
}

function roundToStep(value: number, step: number): number {
  const safeStep = step > 0 ? step : 2.5;
  return Math.max(0, Math.round(value / safeStep) * safeStep);
}

export async function suggestSmartExerciseSwap(params: {
  config: AiConfig;
  currentExercise: SessionExerciseSnapshot;
  allExercises: Exercise[];
  previousSetsForCurrent: ExerciseSet[];
  completedSets: ExerciseSet[];
  activeExerciseIds: string[];
  userReason: string;
  anthropometryNotes?: string;
}): Promise<AiSwapSuggestion[]> {
  const activeSetIds = new Set(params.activeExerciseIds);
  const candidates = params.allExercises.filter(
    (e) => !e.archived && e.id !== params.currentExercise.exerciseId
  );

  const maxWeightByExId = new Map<string, { weight: number; reps: number }>();
  for (const s of params.completedSets) {
    if (!s.completed || s.setType !== 'working' || s.weight <= 0) continue;
    const prev = maxWeightByExId.get(s.exerciseId);
    if (!prev || s.weight > prev.weight) {
      maxWeightByExId.set(s.exerciseId, { weight: s.weight, reps: s.reps });
    }
  }

  const targetMuscles = new Set<MuscleGroup>([
    ...params.currentExercise.primaryMuscles,
    ...params.currentExercise.secondaryMuscles
  ]);

  const prioritizedLines = candidates
    .toSorted((a, b) => {
      const aPrimary = a.primaryMuscles.some((m) => params.currentExercise.primaryMuscles.includes(m))
        ? 0
        : 1;
      const bPrimary = b.primaryMuscles.some((m) => params.currentExercise.primaryMuscles.includes(m))
        ? 0
        : 1;
      if (aPrimary !== bPrimary) return aPrimary - bPrimary;
      const aOverlap = a.primaryMuscles.some((m) => targetMuscles.has(m)) ? 0 : 1;
      const bOverlap = b.primaryMuscles.some((m) => targetMuscles.has(m)) ? 0 : 1;
      return aOverlap - bOverlap;
    })
    .slice(0, 45)
    .map((e) => {
      const hist = maxWeightByExId.get(e.id);
      const flags = [
        activeSetIds.has(e.id) ? 'уже в текущей тренировке' : '',
        hist ? `исторический максимум: ${hist.weight}кг` : ''
      ]
        .filter(Boolean)
        .join(', ');
      return `${e.seedKey ?? e.id} | ${e.name} | ${e.primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')} | ${EQUIPMENT_LABELS[e.equipment]}${flags ? ` (${flags})` : ''}`;
    })
    .join('\n');

  const currentWorkingWeights = params.previousSetsForCurrent
    .filter((s) => s.completed && s.setType === 'working')
    .map((s) => `${s.weight}кг×${s.reps}`)
    .join(', ');

  const referenceLifts = candidates
    .filter((e) => maxWeightByExId.has(e.id))
    .slice(0, 10)
    .map((e) => {
      const h = maxWeightByExId.get(e.id)!;
      return `${e.name}: ${h.weight}кг×${h.reps}`;
    })
    .join('; ');

  const systemPrompt = [
    'Ты помогаешь атлету быстро заменить упражнение прямо посреди тренировки (тренажёр занят или дискомфорт).',
    'Выбери 2–3 лучшие замены строго из списка кандидатов и прикинь ориентировочный рабочий вес в кг на основе прошлых весов атлета (или null если данных мало).',
    'Старайся не предлагать упражнения с пометкой "уже в текущей тренировке".',
    'Выведи ТОЛЬКО валидный JSON-объект (без ```json и текста вне JSON):',
    '{"suggestions":[{"exerciseKey":"incline-dumbbell-press-30","reason":"Коротко почему подходит","suggestedWeightKg":24}]}'
  ].join('\n');

  const userPrompt = [
    `Заменяем: ${params.currentExercise.exerciseName} (${params.currentExercise.primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}, ${EQUIPMENT_LABELS[params.currentExercise.equipment]}, цель ${params.currentExercise.targetSets}×${params.currentExercise.minReps}-${params.currentExercise.maxReps})`,
    `Прошлые рабочие подходы в нём: ${currentWorkingWeights || 'нет данных'}`,
    `Причина замены: ${params.userReason.trim() || 'Тренажёр занят / нужна альтернатива'}`,
    params.anthropometryNotes ? `Ограничения пользователя: ${params.anthropometryNotes}` : '',
    referenceLifts ? `Веса в других упражнениях: ${referenceLifts}` : '',
    `\nКандидаты (exerciseKey | Название | Мышцы | Оборудование):\n${prioritizedLines}`
  ]
    .filter(Boolean)
    .join('\n');

  const raw = await callAiStructured({
    config: params.config,
    schema: swapResponseSchema,
    temperature: 0.25,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]
  });

  const seenIds = new Set<string>();
  const resolved: AiSwapSuggestion[] = [];
  for (const item of raw.suggestions) {
    const ex = resolveExerciseByKeyOrName(item.exerciseKey, candidates);
    if (!ex || seenIds.has(ex.id)) continue;
    seenIds.add(ex.id);
    resolved.push({
      exercise: ex,
      reason: item.reason,
      suggestedWeightKg:
        item.suggestedWeightKg !== null && item.suggestedWeightKg !== undefined
          ? roundToStep(item.suggestedWeightKg, ex.weightIncrement)
          : null
    });
  }

  if (resolved.length === 0) {
    throw new Error('Не удалось сопоставить предложенные замены с упражнениями в базе.');
  }
  return resolved;
}

// ============================================================================
// Feature #4: AI Training Log, Plateau & Volume Review
// ============================================================================

const progressReviewSchema = z.object({
  summary: z.string().trim().min(1).max(1200),
  overloadRisks: z.array(z.string().trim().min(1).max(300)).max(6).optional().default([]),
  underloadedAreas: z.array(z.string().trim().min(1).max(300)).max(6).optional().default([]),
  recommendations: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(140),
        action: z.string().trim().min(1).max(400),
        priority: z.enum(['high', 'medium', 'low']).optional().default('medium')
      })
    )
    .min(1)
    .max(6)
});

export type AiProgressReviewResult = z.infer<typeof progressReviewSchema>;

export async function analyzeTrainingProgressWithAi(params: {
  config: AiConfig;
  daysBack: 30 | 60 | 90;
  sessions: WorkoutSession[];
  sets: ExerciseSet[];
  exercises: Exercise[];
  measurements: BodyMeasurement[];
  settings: AppSettings | null;
}): Promise<AiProgressReviewResult> {
  const cutoffMs = Date.now() - params.daysBack * 24 * 60 * 60 * 1000;
  const windowSessions = params.sessions
    .filter((s) => s.status === 'completed' && Date.parse(s.completedAt ?? s.startedAt) >= cutoffMs)
    .toSorted((a, b) => (a.completedAt ?? a.startedAt).localeCompare(b.completedAt ?? b.startedAt));

  if (windowSessions.length === 0) {
    throw new Error('За выбранный период ещё нет завершённых тренировок для анализа.');
  }

  const weeks = Math.max(1, params.daysBack / 7);
  const muscleVolumeLines = computeActualMuscleVolume(windowSessions, params.sets)
    .map(
      (m) =>
        `${m.label}: ${Math.round((m.directSets / weeks) * 10) / 10} прям./нед, ${Math.round((m.indirectSets / weeks) * 10) / 10} косв./нед`
    )
    .join('\n');

  const sessionIds = new Set(windowSessions.map((s) => s.id));
  const windowSets = params.sets.filter((s) => sessionIds.has(s.workoutSessionId) && s.completed);

  const rirValues = windowSets
    .filter((s) => s.setType === 'working' && s.rir !== null)
    .map((s) => s.rir!);
  const avgRir =
    rirValues.length > 0
      ? Math.round((rirValues.reduce((a, b) => a + b, 0) / rirValues.length) * 10) / 10
      : null;

  const painExercisesCount = new Map<string, number>();
  for (const s of windowSets) {
    if (s.painReported) {
      painExercisesCount.set(s.exerciseId, (painExercisesCount.get(s.exerciseId) ?? 0) + 1);
    }
  }

  const exMap = new Map(params.exercises.map((e) => [e.id, e]));
  const statsByEx = new Map<
    string,
    {
      name: string;
      sessions: Set<string>;
      firstE1rm: number;
      lastE1rm: number;
      lastWeight: number;
      lastReps: number;
      painSets: number;
      plateauDetected: boolean;
    }
  >();

  for (const session of windowSessions) {
    const sWorking = windowSets.filter(
      (s) => s.workoutSessionId === session.id && s.setType === 'working'
    );
    const byEx = new Map<string, ExerciseSet[]>();
    for (const s of sWorking) {
      const list = byEx.get(s.exerciseId) ?? [];
      list.push(s);
      byEx.set(s.exerciseId, list);
    }

    for (const [exId, exSets] of byEx.entries()) {
      const bestSet = exSets.reduce((best, cur) =>
        calculateEpley1RM(cur.weight, cur.reps) > calculateEpley1RM(best.weight, best.reps)
          ? cur
          : best
      );
      const bestE1rm = Math.round(calculateEpley1RM(bestSet.weight, bestSet.reps) * 10) / 10;
      const existing = statsByEx.get(exId);
      if (!existing) {
        const snap = session.templateSnapshot.exercises.find((e) => e.exerciseId === exId);
        const plateau = detectExercisePlateau({
          exerciseId: exId,
          equipmentVariantId: bestSet.equipmentVariantId,
          weightMode: bestSet.weightMode,
          sessions: params.sessions,
          sets: params.sets
        });
        statsByEx.set(exId, {
          name: exMap.get(exId)?.name ?? snap?.exerciseName ?? exId,
          sessions: new Set([session.id]),
          firstE1rm: bestE1rm,
          lastE1rm: bestE1rm,
          lastWeight: bestSet.weight,
          lastReps: bestSet.reps,
          painSets: painExercisesCount.get(exId) ?? 0,
          plateauDetected: plateau.plateauDetected
        });
      } else {
        existing.sessions.add(session.id);
        existing.lastE1rm = bestE1rm;
        existing.lastWeight = bestSet.weight;
        existing.lastReps = bestSet.reps;
      }
    }
  }

  const exerciseLines = Array.from(statsByEx.values())
    .toSorted((a, b) => b.sessions.size - a.sessions.size)
    .slice(0, 18)
    .map(
      (e) =>
        `${e.name}: ${e.sessions.size} трен., последний топ ${e.lastWeight}кг×${e.lastReps}, дельта 1ПМ ${e.lastE1rm - e.firstE1rm >= 0 ? '+' : ''}${Math.round((e.lastE1rm - e.firstE1rm) * 10) / 10}кг${e.painSets > 0 ? `, боль:${e.painSets}` : ''}${e.plateauDetected ? ', ПЛАТО' : ''}`
    )
    .join('\n');

  const recentMeasurements = params.measurements
    .filter((m) => Date.parse(m.date) >= cutoffMs)
    .slice(0, 10)
    .map((m) => `${m.date}: вес=${m.bodyWeight ?? '—'}кг, сон=${m.sleepHours ?? '—'}ч`)
    .join('; ');

  const systemPrompt = [
    'Ты спортивный аналитик силовых тренировок.',
    'Проанализируй реальную статистику атлета за выбранный период (без воды и мотивационных лозунгов).',
    'Опирайся строго на цифры из отчёта: объём по мышцам, динамику 1ПМ, флаги ПЛАТО, средний RIR и жалобы на боль.',
    'Выведи ТОЛЬКО один валидный JSON-объект (без ```json и текста вне JSON):',
    '{"summary":"2-3 предложения с главным выводом","overloadRisks":["..."],"underloadedAreas":["..."],"recommendations":[{"title":"Заголовок","action":"Конкретное действие с цифрами","priority":"high"}]}'
  ].join('\n');

  const userPrompt = [
    `Период: ${params.daysBack} дней | Тренировок: ${windowSessions.length} (${Math.round((windowSessions.length / weeks) * 10) / 10}/нед при цели ${params.settings?.weeklyWorkoutGoal ?? 3}/нед)`,
    `Средний рабочий RIR: ${avgRir ?? 'не указан'}`,
    `Цель: ${params.settings?.userProfile.goal || 'не указана'}`,
    `Приоритетные мышцы: ${(params.settings?.userProfile.priorityMuscles ?? []).map((m) => MUSCLE_LABELS[m]).join(', ') || 'нет'}`,
    `\nСредний недельный объём по мышцам:\n${muscleVolumeLines}`,
    `\nПрогресс по упражнениям:\n${exerciseLines}`,
    recentMeasurements ? `\nЗамеры тела/сна: ${recentMeasurements}` : ''
  ]
    .filter(Boolean)
    .join('\n');

  return callAiStructured({
    config: params.config,
    schema: progressReviewSchema,
    temperature: 0.25,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]
  });
}
