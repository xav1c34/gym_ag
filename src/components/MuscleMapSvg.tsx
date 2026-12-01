import type { MuscleGroup } from '@/types';
import { MUSCLE_LABELS } from '@/data/labels';
import type { MuscleVolumeEntry } from '@/utils/muscleVolume';

interface MuscleMapSvgProps {
  volumeEntries: MuscleVolumeEntry[];
  selectedMuscle: MuscleGroup | null;
  onSelectMuscle: (muscle: MuscleGroup) => void;
}

export function MuscleMapSvg({
  volumeEntries,
  selectedMuscle,
  onSelectMuscle
}: MuscleMapSvgProps) {
  const byMuscle = new Map(volumeEntries.map((e) => [e.muscle, e]));
  const maxDirect = Math.max(1, ...volumeEntries.map((e) => e.directSets));

  const getFill = (muscle: MuscleGroup) => {
    const entry = byMuscle.get(muscle);
    const sets = entry?.directSets ?? 0;
    const isSelected = selectedMuscle === muscle;
    if (isSelected) return 'var(--accent)';
    if (sets === 0) return 'var(--bg-secondary)';
    const intensity = Math.min(1, sets / Math.max(4, maxDirect));
    if (intensity >= 0.75) return 'rgba(163, 230, 53, 0.78)';
    if (intensity >= 0.45) return 'rgba(163, 230, 53, 0.52)';
    return 'rgba(163, 230, 53, 0.30)';
  };

  const getStroke = (muscle: MuscleGroup) =>
    selectedMuscle === muscle ? 'var(--text-primary)' : 'var(--border-subtle)';

  const renderSingleHitPath = (muscle: MuscleGroup, pathD: string, sideLabel?: string) => {
    const entry = byMuscle.get(muscle);
    const sets = entry?.directSets ?? 0;
    const suffix = sideLabel ? ` (${sideLabel})` : '';
    const label = `${MUSCLE_LABELS[muscle]}${suffix}: ${sets} прямых подходов`;
    return (
      <g
        role="button"
        tabIndex={0}
        aria-label={label}
        aria-pressed={selectedMuscle === muscle}
        onClick={() => onSelectMuscle(muscle)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectMuscle(muscle);
          }
        }}
        className="cursor-pointer focus:outline-none"
      >
        <path
          d={pathD}
          fill={getFill(muscle)}
          stroke={getStroke(muscle)}
          strokeWidth={selectedMuscle === muscle ? 2.2 : 1.2}
          strokeLinejoin="round"
        />
      </g>
    );
  };

  const renderRegion = (
    muscle: MuscleGroup,
    leftOrCenterPath: string,
    rightPath?: string
  ) => {
    if (!rightPath) {
      return renderSingleHitPath(muscle, leftOrCenterPath);
    }
    return (
      <>
        {renderSingleHitPath(muscle, leftOrCenterPath, 'левая')}
        {renderSingleHitPath(muscle, rightPath, 'правая')}
      </>
    );
  };

  return (
    <div className="grid grid-cols-2 gap-3">
      <figure className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
        <figcaption className="mb-2 text-center text-xs font-medium text-[var(--text-secondary)]">
          Вид спереди
        </figcaption>
        <svg
          viewBox="0 0 180 320"
          className="mx-auto h-64 w-full"
          aria-label="Интерактивная карта мышечных групп: вид спереди"
        >
          {/* Head & neck silhouette */}
          <circle cx="90" cy="26" r="16" fill="var(--bg-secondary)" stroke="var(--border-subtle)" />
          <rect x="81" y="42" width="18" height="12" rx="4" fill="var(--bg-secondary)" />

          {/* Front delts */}
          {renderRegion(
            'front_delts',
            'M50 58 C42 60 39 70 42 78 L56 76 L58 60 Z',
            'M130 58 C138 60 141 70 138 78 L124 76 L122 60 Z'
          )}

          {/* Side delts */}
          {renderRegion(
            'side_delts',
            'M38 66 C33 74 34 86 42 90 L48 78 Z',
            'M142 66 C147 74 146 86 138 90 L132 78 Z'
          )}

          {/* Chest */}
          {renderRegion(
            'chest',
            'M58 60 L88 62 L88 94 C72 95 60 88 56 76 Z',
            'M122 60 L92 62 L92 94 C108 95 120 88 124 76 Z'
          )}

          {/* Biceps */}
          {renderRegion(
            'biceps',
            'M35 90 L47 90 L45 126 L33 124 Z',
            'M145 90 L133 90 L135 126 L147 124 Z'
          )}

          {/* Forearms silhouette */}
          <path d="M32 128 L44 130 L38 168 L28 166 Z" fill="var(--bg-secondary)" opacity="0.6" />
          <path d="M148 128 L136 130 L142 168 L152 166 Z" fill="var(--bg-secondary)" opacity="0.6" />

          {/* Abs */}
          {renderRegion(
            'abs',
            'M72 96 L108 96 L105 162 L75 162 Z'
          )}

          {/* Quads */}
          {renderRegion(
            'quads',
            'M56 170 L86 172 L83 242 L58 240 Z',
            'M124 170 L94 172 L97 242 L122 240 Z'
          )}

          {/* Calves (anterior lower leg hint) */}
          {renderRegion(
            'calves',
            'M60 250 L80 250 L77 302 L63 302 Z',
            'M120 250 L100 250 L103 302 L117 302 Z'
          )}
        </svg>
      </figure>

      <figure className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
        <figcaption className="mb-2 text-center text-xs font-medium text-[var(--text-secondary)]">
          Вид сзади
        </figcaption>
        <svg
          viewBox="0 0 180 320"
          className="mx-auto h-64 w-full"
          aria-label="Интерактивная карта мышечных групп: вид сзади"
        >
          {/* Head & neck */}
          <circle cx="90" cy="26" r="16" fill="var(--bg-secondary)" stroke="var(--border-subtle)" />
          <rect x="81" y="42" width="18" height="12" rx="4" fill="var(--bg-secondary)" />

          {/* Rear delts */}
          {renderRegion(
            'rear_delts',
            'M44 60 C38 66 38 78 44 84 L58 76 L58 60 Z',
            'M136 60 C142 66 142 78 136 84 L122 76 L122 60 Z'
          )}

          {/* Back */}
          {renderRegion(
            'back',
            'M58 56 L122 56 L114 118 L90 132 L66 118 Z'
          )}

          {/* Triceps */}
          {renderRegion(
            'triceps',
            'M35 86 L48 86 L46 124 L33 122 Z',
            'M145 86 L132 86 L134 124 L147 122 Z'
          )}

          {/* Forearms silhouette */}
          <path d="M32 126 L44 128 L38 166 L28 164 Z" fill="var(--bg-secondary)" opacity="0.6" />
          <path d="M148 126 L136 128 L142 166 L152 164 Z" fill="var(--bg-secondary)" opacity="0.6" />

          {/* Glutes */}
          {renderRegion(
            'glutes',
            'M58 136 L89 136 L88 174 L56 170 Z',
            'M122 136 L91 136 L92 174 L124 170 Z'
          )}

          {/* Hamstrings */}
          {renderRegion(
            'hamstrings',
            'M56 178 L86 178 L83 242 L59 240 Z',
            'M124 178 L94 178 L97 242 L121 240 Z'
          )}

          {/* Calves */}
          {renderRegion(
            'calves',
            'M59 248 L82 248 L78 302 L63 302 Z',
            'M121 248 L98 248 L102 302 L117 302 Z'
          )}
        </svg>
      </figure>
    </div>
  );
}
