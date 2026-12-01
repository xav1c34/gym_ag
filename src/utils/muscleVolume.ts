import type { Exercise, ExerciseSet, MuscleGroup, WorkoutSession, WorkoutTemplate } from '@/types';
import { MUSCLE_LABELS, WEEKLY_TARGET_MUSCLE_GROUPS } from '@/data/labels';

export interface MuscleExerciseBreakdown {
  exerciseId: string;
  exerciseName: string;
  directSets: number;
  indirectSets: number;
}

export interface MuscleVolumeEntry {
  muscle: MuscleGroup;
  label: string;
  directSets: number;
  indirectSets: number;
  exercises: MuscleExerciseBreakdown[];
}

function createEmptyVolumeMap(): Map<MuscleGroup, MuscleVolumeEntry> {
  const map = new Map<MuscleGroup, MuscleVolumeEntry>();
  const allMuscles: MuscleGroup[] = [
    ...WEEKLY_TARGET_MUSCLE_GROUPS,
    'front_delts',
    'glutes'
  ];
  for (const m of allMuscles) {
    map.set(m, {
      muscle: m,
      label: MUSCLE_LABELS[m],
      directSets: 0,
      indirectSets: 0,
      exercises: []
    });
  }
  return map;
}

function addMuscleContribution(
  map: Map<MuscleGroup, MuscleVolumeEntry>,
  muscle: MuscleGroup,
  exerciseId: string,
  exerciseName: string,
  directDelta: number,
  indirectDelta: number
): void {
  const entry = map.get(muscle);
  if (!entry) return;
  entry.directSets += directDelta;
  entry.indirectSets += indirectDelta;

  let exEntry = entry.exercises.find((e) => e.exerciseId === exerciseId);
  if (!exEntry) {
    exEntry = {
      exerciseId,
      exerciseName,
      directSets: 0,
      indirectSets: 0
    };
    entry.exercises.push(exEntry);
  }
  exEntry.directSets += directDelta;
  exEntry.indirectSets += indirectDelta;
}

/**
 * Computes planned weekly direct and indirect sets from templates.
 * Unilateral exercises count once per prescribed set (not doubled).
 */
export function computePlannedProgramMuscleVolume(
  templates: WorkoutTemplate[],
  exercises: Exercise[]
): MuscleVolumeEntry[] {
  const map = createEmptyVolumeMap();
  const exerciseMap = new Map(exercises.map((e) => [e.id, e]));

  for (const tpl of templates) {
    for (const item of tpl.exercises) {
      const ex = exerciseMap.get(item.exerciseId);
      if (!ex) continue;
      for (const pm of ex.primaryMuscles) {
        addMuscleContribution(map, pm, ex.id, ex.name, item.targetSets, 0);
      }
      for (const sm of ex.secondaryMuscles) {
        addMuscleContribution(map, sm, ex.id, ex.name, 0, item.targetSets);
      }
    }
  }

  return Array.from(map.values());
}

/**
 * Computes actual completed direct and indirect working sets across sessions.
 * For unilateral exercises, completed left/right pairs sharing (sessionExerciseId, setNumber)
 * count as ONE muscle-group working set so unilateral work does not double-count set volume.
 */
export function computeActualMuscleVolume(
  sessions: WorkoutSession[],
  sets: ExerciseSet[]
): MuscleVolumeEntry[] {
  const map = createEmptyVolumeMap();
  const completedSessions = sessions.filter((s) => s.status === 'completed');
  const sessionMap = new Map(completedSessions.map((s) => [s.id, s]));

  // Deduplicate unilateral setNumbers per sessionExerciseId
  const countedWorkingUnits = new Set<string>();

  for (const s of sets) {
    if (!s.completed || s.setType !== 'working') continue;
    const session = sessionMap.get(s.workoutSessionId);
    if (!session) continue;

    const snapEx = session.templateSnapshot.exercises.find(
      (ex) => ex.id === s.sessionExerciseId
    );
    if (!snapEx) continue;

    const unitKey = snapEx.unilateral
      ? `${s.workoutSessionId}::${s.sessionExerciseId}::${s.setNumber}`
      : `${s.id}`;

    if (countedWorkingUnits.has(unitKey)) continue;
    countedWorkingUnits.add(unitKey);

    for (const pm of snapEx.primaryMuscles) {
      addMuscleContribution(map, pm, snapEx.exerciseId, snapEx.exerciseName, 1, 0);
    }
    for (const sm of snapEx.secondaryMuscles) {
      addMuscleContribution(map, sm, snapEx.exerciseId, snapEx.exerciseName, 0, 1);
    }
  }

  return Array.from(map.values());
}
