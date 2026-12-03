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

// ============================================================================
// Feature #2: AI Program Generator / Adapter
// ============================================================================

const generatedProgramSchema = z.object({
  title: z.string().min(1).max(120),
  summary: z.string().min(1).max(500),
  daysPerWeek: z.number().int().min(1).max(7),
  schedule: z.array(z.number().int().min(1).max(7)).max(7).optional().default([]),
  days: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        description: z.string().max(180).optional().default(''),
        scheduledDays: z.array(z.number().int().min(1).max(7)).max(7).optional().default([]),
        exercises: z
          .array(
            z.object({
              exerciseKey: z.string().min(1),
              targetSets: z.number().int().min(1).max(10),
              minReps: z.number().int().min(1).max(50),
              maxReps: z.number().int().min(1).max(60),
              restSeconds: z.number().int().min(15).max(600),
              targetRir: z.number().int().min(0).max(5).nullable().optional().default(2)
            })
          )
          .min(1)
          .max(14)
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
  const compactCatalog = activeExercises.map((e) => ({
    key: e.seedKey ?? e.id,
    name: e.name,
    primary: e.primaryMuscles.map((m) => MUSCLE_LABELS[m]),
    eq: EQUIPMENT_LABELS[e.equipment]
  }));

  const profile = params.settings?.userProfile;
  const userContext = {
    goal: profile?.goal || 'не указана',
    experienceMonths: profile?.experienceMonths ?? null,
    weeklyGoal: params.settings?.weeklyWorkoutGoal ?? 3,
    priorityMuscles: (profile?.priorityMuscles ?? []).map((m) => MUSCLE_LABELS[m]),
    equipmentOrBodyNotes: profile?.anthropometryNotes || 'нет',
    currentTemplateNames: params.existingTemplates.map((t) => t.name)
  };

  const systemPrompt = [
    'Ты опытный методист силового тренинга.',
    'Составь тренировочную программу строго в виде JSON объекта без комментариев.',
    'Используй ТОЛЬКО ключи exerciseKey из переданного каталога exercises.',
    'Правила схемы:',
    '- "title": короткое название программы на русском.',
    '- "summary": 1–2 предложения с логикой программы на русском.',
    '- "daysPerWeek": целое 1..7.',
    '- "schedule": массив дней недели (1=Пн .. 7=Вс).',
    '- "days": массив от 1 до 7 дней. У каждого дня: "name", "description", "scheduledDays" (числа 1..7), "exercises" (массив объектов { "exerciseKey", "targetSets": 1..10, "minReps": 1..50, "maxReps": 1..60, "restSeconds": 30..300, "targetRir": 0..5 }).'
  ].join('\n');

  const userPrompt = JSON.stringify({
    request: params.promptText.trim(),
    userContext,
    exercises: compactCatalog
  });

  const raw = await callAiStructured({
    config: params.config,
    schema: generatedProgramSchema,
    temperature: 0.3,
    maxTokens: 2500,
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
        name: day.name.trim(),
        description: day.description.trim(),
        scheduledDays: Array.from(new Set(day.scheduledDays)).toSorted((a, b) => a - b),
        exercises: resolvedExercises
      };
    })
    .filter((d) => d.exercises.length > 0);

  if (resolvedDays.length === 0) {
    throw new Error('ИИ не вернул ни одного упражнения из базы приложения. Попробуйте уточнить запрос.');
  }

  return {
    title: raw.title.trim(),
    summary: raw.summary.trim(),
    daysPerWeek: raw.daysPerWeek,
    schedule: Array.from(new Set(raw.schedule)).toSorted((a, b) => a - b),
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
        exerciseKey: z.string().min(1),
        reason: z.string().min(1).max(260),
        suggestedWeightKg: z.number().min(0).max(1500).nullable().optional().default(null)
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

  // Summarize top working weight per exercise ID from completed history for weight estimation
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

  // Prioritize relevant muscle matches and configured alternatives so payload stays compact
  const prioritizedCandidates = candidates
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
      return {
        key: e.seedKey ?? e.id,
        name: e.name,
        primary: e.primaryMuscles.map((m) => MUSCLE_LABELS[m]),
        eq: EQUIPMENT_LABELS[e.equipment],
        inSessionAlready: activeSetIds.has(e.id),
        userLastWeightKg: hist ? hist.weight : null
      };
    });

  const currentWorkingWeights = params.previousSetsForCurrent
    .filter((s) => s.completed && s.setType === 'working')
    .map((s) => ({ weight: s.weight, reps: s.reps }));

  const referenceLifts = candidates
    .filter((e) => maxWeightByExId.has(e.id))
    .slice(0, 12)
    .map((e) => ({
      name: e.name,
      eq: EQUIPMENT_LABELS[e.equipment],
      ...maxWeightByExId.get(e.id)!
    }));

  const systemPrompt = [
    'Ты помогаешь атлету быстро заменить упражнение прямо посреди тренировки (тренажёр занят или дискомфорт).',
    'Выбери 2–3 лучшие замены строго из списка candidates и прикинь разумный стартовый рабочий вес в кг.',
    'Не предлагай упражнения с inSessionAlready=true, если есть альтернативы.',
    'Верни JSON строго в формате:',
    '{ "suggestions": [{ "exerciseKey": "...", "reason": "коротко на русском почему подходит", "suggestedWeightKg": число или null }] }'
  ].join('\n');

  const userPrompt = JSON.stringify({
    currentExercise: {
      name: params.currentExercise.exerciseName,
      primary: params.currentExercise.primaryMuscles.map((m) => MUSCLE_LABELS[m]),
      equipment: EQUIPMENT_LABELS[params.currentExercise.equipment],
      target: `${params.currentExercise.targetSets}x${params.currentExercise.minReps}-${params.currentExercise.maxReps}`,
      lastWorkingSets: currentWorkingWeights
    },
    swapReason: params.userReason.trim() || 'Тренажёр занят / нужна альтернатива',
    userLimitations: params.anthropometryNotes || '',
    otherUserLifts: referenceLifts,
    candidates: prioritizedCandidates
  });

  const raw = await callAiStructured({
    config: params.config,
    schema: swapResponseSchema,
    temperature: 0.25,
    maxTokens: 900,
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
      reason: item.reason.trim(),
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
  summary: z.string().min(1).max(900),
  overloadRisks: z.array(z.string().min(1).max(260)).max(6).optional().default([]),
  underloadedAreas: z.array(z.string().min(1).max(260)).max(6).optional().default([]),
  recommendations: z
    .array(
      z.object({
        title: z.string().min(1).max(120),
        action: z.string().min(1).max(340),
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
  const muscleVolume = computeActualMuscleVolume(windowSessions, params.sets).map((m) => ({
    muscle: m.label,
    weeklyDirectSets: Math.round((m.directSets / weeks) * 10) / 10,
    weeklyIndirectSets: Math.round((m.indirectSets / weeks) * 10) / 10
  }));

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

  // Per-exercise trend summary (top 18 most logged exercises in window)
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

  const topExercises = Array.from(statsByEx.values())
    .toSorted((a, b) => b.sessions.size - a.sessions.size)
    .slice(0, 18)
    .map((e) => ({
      name: e.name,
      loggedSessions: e.sessions.size,
      lastTopSet: `${e.lastWeight}kg x ${e.lastReps}`,
      e1rmChangeKg: Math.round((e.lastE1rm - e.firstE1rm) * 10) / 10,
      painFlags: e.painSets,
      plateauDetected: e.plateauDetected
    }));

  const recentMeasurements = params.measurements
    .filter((m) => Date.parse(m.date) >= cutoffMs)
    .slice(0, 10)
    .map((m) => ({ date: m.date, weightKg: m.bodyWeight, sleepHours: m.sleepHours }));

  const systemPrompt = [
    'Ты спортивный аналитик силовых тренировок.',
    'Проанализируй реальную статистику атлета за выбранный период (без воды, мотивационных лозунгов и общих фраз).',
    'Опирайся строго на цифры из отчёта: недельный объём по мышцам, динамику 1ПМ, флаги плато, средний RIR, жалобы на боль и частоту тренировок.',
    'Верни строго JSON объект:',
    '{ "summary": "2-3 предложения с главным выводом", "overloadRisks": ["риск перегруза/боли/RIR 0..."], "underloadedAreas": ["недогруженные группы мышц..."], "recommendations": [{ "title": "Короткий заголовок", "action": "Конкретное действие с цифрами/упражнениями", "priority": "high" | "medium" | "low" }] }'
  ].join('\n');

  const userPrompt = JSON.stringify({
    windowDays: params.daysBack,
    workoutsCompleted: windowSessions.length,
    actualWorkoutsPerWeek: Math.round((windowSessions.length / weeks) * 10) / 10,
    targetWorkoutsPerWeek: params.settings?.weeklyWorkoutGoal ?? 3,
    averageWorkingRir: avgRir,
    goal: params.settings?.userProfile.goal || 'не указана',
    priorityMuscles: (params.settings?.userProfile.priorityMuscles ?? []).map((m) => MUSCLE_LABELS[m]),
    weeklyVolumeByMuscle: muscleVolume,
    exerciseProgress: topExercises,
    bodyMeasurements: recentMeasurements
  });

  return callAiStructured({
    config: params.config,
    schema: progressReviewSchema,
    temperature: 0.3,
    maxTokens: 1600,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]
  });
}
