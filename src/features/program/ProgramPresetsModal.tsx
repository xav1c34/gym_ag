import { Calendar, Check, ChevronRight, Sparkles } from 'lucide-react';
import * as React from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { WEEKDAY_SHORT_LABELS } from '@/data/labels';
import { PROGRAM_PRESETS, type ProgramPreset } from '@/data/program';
import { db } from '@/db/database';
import { applyProgramPreset } from '@/db/repositories';
import { useAppStore } from '@/stores/appStore';
import type { Exercise } from '@/types';

interface ProgramPresetsModalProps {
  open: boolean;
  onClose: () => void;
  hasExistingTemplates: boolean;
  exercises: Exercise[];
}

export function ProgramPresetsModal({
  open,
  onClose,
  hasExistingTemplates,
  exercises
}: ProgramPresetsModalProps) {
  const refreshSettingsAndActive = useAppStore((s) => s.refreshSettingsAndActive);
  const pushToast = useAppStore((s) => s.pushToast);
  const [applyingId, setApplyingId] = React.useState<string | null>(null);

  const seedKeyToName = React.useMemo(
    () =>
      new Map(
        exercises
          .filter((ex) => Boolean(ex.seedKey))
          .map((ex) => [ex.seedKey!, ex.name])
      ),
    [exercises]
  );

  const handleApply = async (preset: ProgramPreset, mode: 'replace' | 'append') => {
    setApplyingId(`${preset.id}:${mode}`);
    try {
      await applyProgramPreset(preset.id, mode, db);
      await refreshSettingsAndActive();
      pushToast({
        title:
          mode === 'replace'
            ? `Программа «${preset.name}» выбрана`
            : `Дни из «${preset.name}» добавлены`,
        tone: 'success'
      });
      onClose();
    } catch (err) {
      pushToast({
        title: 'Не удалось применить пресет',
        description: err instanceof Error ? err.message : 'Ошибка применения пресета',
        tone: 'error'
      });
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Готовые программы (пресеты)"
      description="Выберите проверенную схему под ваш график — любые дни, упражнения и подходы можно редактировать."
    >
      <div className="space-y-3">
        {PROGRAM_PRESETS.map((preset) => {
          const totalWorkingSets = preset.days.reduce(
            (sum, d) => sum + d.exercises.reduce((s, ex) => s + ex.targetSets, 0),
            0
          );
          const scheduleText = preset.schedule
            .map((wd) => WEEKDAY_SHORT_LABELS[wd])
            .filter(Boolean)
            .join(' · ');

          return (
            <section
              key={preset.id}
              aria-label={preset.name}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3.5 space-y-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
                    <h2 className="text-sm font-bold text-[var(--text-primary)]">{preset.name}</h2>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    {preset.level} · ~{totalWorkingSets} подх./нед.
                    {scheduleText ? ` · ${scheduleText}` : ''}
                  </p>
                </div>
                <Badge variant="accent">{preset.badge}</Badge>
              </div>

              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {preset.summary}
              </p>

              <details className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs">
                <summary className="flex cursor-pointer items-center gap-1.5 font-medium text-[var(--accent-text)]">
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Состав программы ({preset.days.length} дн.)</span>
                </summary>
                <div className="mt-2.5 space-y-2.5 border-t border-[var(--border-subtle)] pt-2">
                  {preset.days.map((day) => (
                    <div key={day.seedKey} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {day.name}
                          {day.description ? ` — ${day.description}` : ''}
                        </span>
                        <span className="shrink-0 text-[11px] text-[var(--text-secondary)] tabular-nums">
                          <Calendar className="mr-1 inline h-3 w-3" aria-hidden="true" />
                          {day.scheduledDays.map((d) => WEEKDAY_SHORT_LABELS[d]).join(', ')}
                        </span>
                      </div>
                      <ul className="space-y-0.5 pl-2 text-[11px] text-[var(--text-secondary)]">
                        {day.exercises.map((item, idx) => (
                          <li
                            key={`${day.seedKey}-${item.exerciseSeedKey}-${idx}`}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="truncate">
                              {idx + 1}. {seedKeyToName.get(item.exerciseSeedKey) ?? item.exerciseSeedKey}
                            </span>
                            <span className="shrink-0 tabular-nums">
                              {item.targetSets}×{item.minReps}–{item.maxReps}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </details>

              <div className="flex flex-wrap gap-2 pt-0.5">
                {!hasExistingTemplates ? (
                  <Button
                    variant="primary"
                    size="sm"
                    className="w-full"
                    disabled={Boolean(applyingId)}
                    onClick={() => void handleApply(preset, 'replace')}
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    {applyingId === `${preset.id}:replace` ? 'Применение...' : 'Выбрать программу'}
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="primary"
                      size="sm"
                      className="flex-1 min-w-[140px]"
                      disabled={Boolean(applyingId)}
                      onClick={() => void handleApply(preset, 'replace')}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      {applyingId === `${preset.id}:replace` ? 'Применение...' : 'Заменить текущую'}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="flex-1 min-w-[120px]"
                      disabled={Boolean(applyingId)}
                      onClick={() => void handleApply(preset, 'append')}
                    >
                      Добавить дни
                    </Button>
                  </>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </ModalDialog>
  );
}
