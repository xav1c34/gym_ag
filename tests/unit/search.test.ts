import { describe, expect, it } from 'vitest';
import { SEED_EXERCISES } from '@/data/exercises';
import type { Exercise } from '@/types';
import {
  SEED_EXERCISE_SYNONYMS,
  filterAndRankExercises,
  matchesMuscleFilter,
  normalizeSearchText
} from '@/utils/exerciseSearch';
import { exerciseSchema } from '@/utils/validation';

function buildCatalogExercises(): Exercise[] {
  const now = '2026-12-01T10:00:00.000Z';
  return SEED_EXERCISES.map((seed, i) => ({
    ...seed,
    id: `seed-${i}-${seed.seedKey}`,
    alternativeExerciseIds: [],
    archived: false,
    isCustom: false,
    createdAt: now,
    updatedAt: now
  }));
}

describe('Exercise smart search & filters', () => {
  const catalog = buildCatalogExercises();

  it('normalizes ё to е and strips punctuation', () => {
    expect(normalizeSearchText('Подъёмы на носки (стоя)')).toBe('подъемы на носки стоя');
  });

  it('matches built-in gym slang synonyms and exposes alias hint', () => {
    const pekDek = filterAndRankExercises(catalog, { query: 'пек дек' });
    expect(pekDek.some((m) => m.exercise.seedKey === 'pec-deck-fly')).toBe(true);
    expect(pekDek[0]?.matchedViaAlias).toBe('пек дек');

    const rdl = filterAndRankExercises(catalog, { query: 'рдл' });
    expect(rdl.some((m) => m.exercise.seedKey === 'barbell-romanian-deadlift')).toBe(true);
    expect(rdl.some((m) => m.exercise.seedKey === 'smith-romanian-deadlift')).toBe(true);
    expect(rdl[0]?.matchedViaAlias).toBeTruthy();

    const hammers = filterAndRankExercises(catalog, { query: 'молотки' });
    expect(hammers.some((m) => m.exercise.seedKey === 'dumbbell-hammer-curl')).toBe(true);

    const pulldown = filterAndRankExercises(catalog, { query: 'верхний блок' });
    expect(pulldown.some((m) => m.exercise.seedKey === 'lat-pulldown')).toBe(true);

    const gravitron = filterAndRankExercises(catalog, { query: 'гравитрон' });
    expect(gravitron.some((m) => m.exercise.seedKey === 'assisted-pull-ups-machine')).toBe(true);
    expect(gravitron.some((m) => m.exercise.seedKey === 'assisted-dips-machine')).toBe(true);

    const adductor = filterAndRankExercises(catalog, { query: 'аддуктор' });
    expect(adductor.some((m) => m.exercise.seedKey === 'hip-adduction-machine')).toBe(true);

    const trapBar = filterAndRankExercises(catalog, { query: 'трэп гриф' });
    expect(trapBar.some((m) => m.exercise.seedKey === 'trap-bar-deadlift')).toBe(true);

    const kickback = filterAndRankExercises(catalog, { query: 'кикбэк' });
    expect(kickback.some((m) => m.exercise.seedKey === 'dumbbell-triceps-kickback')).toBe(true);
  });

  it('provides synonyms for every built-in seed exercise', () => {
    for (const ex of SEED_EXERCISES) {
      expect(
        SEED_EXERCISE_SYNONYMS[ex.seedKey]?.length ?? 0,
        `Missing synonyms for ${ex.seedKey}`
      ).toBeGreaterThan(0);
    }
  });

  it('matches multi-word queries regardless of word order', () => {
    const smithIncline = filterAndRankExercises(catalog, { query: 'смит жим наклон' });
    expect(smithIncline.some((m) => m.exercise.seedKey === 'incline-smith-press-30')).toBe(true);
  });

  it('matches composite muscle filters including secondary muscles', () => {
    const facePull = catalog.find((e) => e.seedKey === 'cable-face-pull')!;
    expect(matchesMuscleFilter(facePull, 'shoulders_all')).toBe(true);
    expect(matchesMuscleFilter(facePull, 'rear_delts')).toBe(true);

    const barbellBench = catalog.find((e) => e.seedKey === 'barbell-bench-press')!;
    expect(matchesMuscleFilter(barbellBench, 'chest')).toBe(true);
    expect(matchesMuscleFilter(barbellBench, 'arms_all')).toBe(true);
    expect(matchesMuscleFilter(barbellBench, 'legs_all')).toBe(false);
  });

  it('searches user-defined custom aliases and onlyCustom filter', () => {
    const custom: Exercise = {
      id: 'custom-1',
      name: 'Тяга рычага Т-образная',
      aliases: ['лодочка хаммер', 'изо тяга'],
      primaryMuscles: ['back'],
      secondaryMuscles: ['biceps'],
      equipment: 'hammer',
      movementType: 'compound',
      unilateral: false,
      weightMode: 'standard',
      equipmentBaseWeight: 0,
      weightIncrement: 2.5,
      instructions: '',
      commonMistakes: '',
      recommendedRepRange: { min: 8, max: 12 },
      defaultRestSeconds: 150,
      alternativeExerciseIds: [],
      archived: false,
      isCustom: true,
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z'
    };

    const matches = filterAndRankExercises([...catalog, custom], {
      query: 'лодочка хаммер',
      onlyCustom: true
    });
    expect(matches).toHaveLength(1);
    expect(matches[0]?.exercise.id).toBe('custom-1');
    expect(matches[0]?.matchedViaAlias).toBe('лодочка хаммер');
  });

  it('validates exercises in backups with or without optional aliases', () => {
    const custom = {
      id: 'c-1',
      name: 'Тест',
      aliases: ['синоним'],
      primaryMuscles: ['chest'],
      secondaryMuscles: [],
      equipment: 'machine',
      movementType: 'isolation',
      unilateral: false,
      weightMode: 'standard',
      equipmentBaseWeight: 0,
      weightIncrement: 2.5,
      instructions: '',
      commonMistakes: '',
      recommendedRepRange: { min: 10, max: 15 },
      defaultRestSeconds: 90,
      alternativeExerciseIds: [],
      archived: false,
      isCustom: true,
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z'
    };
    expect(exerciseSchema.parse(custom).aliases).toEqual(['синоним']);

    const { aliases: _omit, ...withoutAliases } = custom;
    expect(exerciseSchema.parse(withoutAliases).aliases).toBeUndefined();
  });
});
