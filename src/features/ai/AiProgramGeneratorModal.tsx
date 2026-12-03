import { Check, Loader2, Sparkles } from 'lucide-react';
import * as React from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Input';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { WEEKDAY_SHORT_LABELS } from '@/data/labels';
import { db } from '@/db/database';
import { applyGeneratedProgram } from '@/db/repositories';
import {
  generateAiProgram,
  type GeneratedProgramResult
} from '@/services/aiFeatures';
import { useAppStore } from '@/stores/appStore';
import type { Exercise, WorkoutTemplate } from '@/types';

interface AiProgramGeneratorModalProps {
  open: boolean;
  onClose: () => void;
  exercises: Exercise[];
  existingTemplates: WorkoutTemplate[];
}

const PROMPT_CHIPS = [
  'Собери сбалансированную программу под мою цель и частоту тренировок',
  'Адаптируй текущую программу под зал только с гантелями, штангой и блоками (без хаммеров и Смита)',
  'Составь 4-дневный сплит Верх/Низ с акцентом на спину и средние дельты'
];

export function AiProgramGeneratorModal({
  open,
  onClose,
  exercises,
  existingTemplates
}: AiProgramGeneratorModalProps) {
  const aiConfig = useAppStore((s) => s.aiConfig);
  const settings = useAppStore((s) => s.settings);
  const refreshSettingsAndActive = useAppStore((s) => s.refreshSettingsAndActive);
  const pushToast = useAppStore((s) => s.pushToast);

  const promptRef = React.useRef<HTMLTextAreaElement>(null);
  const [promptText, setPromptText] = React.useState('');
  const [touched, setTouched] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState('');
  const [result, setResult] = React.useState<GeneratedProgramResult | null>(null);
  const [applyingMode, setApplyingMode] = React.useState<'replace' | 'append' | null>(null);

  const promptInvalid = touched && !promptText.trim();

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!promptText.trim()) {
      promptRef.current?.focus();
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      const generated = await generateAiProgram({
        config: aiConfig,
        promptText,
        exercises,
        settings,
        existingTemplates
      });
      setResult(generated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка генерации программы');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async (mode: 'replace' | 'append') => {
    if (!result) return;
    setApplyingMode(mode);
    try {
      await applyGeneratedProgram(
        {
          days: result.days.map((d) => ({
            name: d.name,
            description: d.description,
            scheduledDays: d.scheduledDays,
            exercises: d.exercises.map((item) => ({
              exerciseId: item.exercise.id,
              targetSets: item.targetSets,
              minReps: item.minReps,
              maxReps: item.maxReps,
              restSeconds: item.restSeconds,
              targetRir: item.targetRir
            }))
          })),
          weeklyWorkoutGoal: result.daysPerWeek,
          workoutSchedule: result.schedule
        },
        mode,
        db
      );
      await refreshSettingsAndActive();
      pushToast({
        title:
          mode === 'replace'
            ? `Программа «${result.title}» сохранена`
            : `Добавлено дней: ${result.days.length}`,
        tone: 'success'
      });
      onClose();
    } catch (err) {
      pushToast({
        title: 'Не удалось сохранить программу',
        description: err instanceof Error ? err.message : 'Ошибка базы данных',
        tone: 'error'
      });
    } finally {
      setApplyingMode(null);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="ИИ-подбор программы"
      description="Опишите доступные тренажёры, график и акценты — ИИ соберёт программу из базы приложения."
    >
      <div className="space-y-4">
        <form noValidate onSubmit={handleGenerate} className="space-y-3">
          <div>
            <label htmlFor="ai-prog-prompt" className="mb-1 block text-xs text-[var(--text-secondary)]">
              Запрос <span aria-hidden="true">*</span>
            </label>
            <Textarea
              ref={promptRef}
              id="ai-prog-prompt"
              name="aiProgramPrompt"
              required
              rows={3}
              placeholder="Напр. 3 дня в неделю по 50 минут, в зале есть гантели, блоки и жим ногами, хочу акцент на грудные и спину"
              value={promptText}
              aria-invalid={promptInvalid ? 'true' : 'false'}
              aria-describedby={promptInvalid ? 'ai-prog-err' : undefined}
              onBlur={() => setTouched(true)}
              onChange={(e) => {
                setPromptText(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
            />
            {promptInvalid && (
              <p id="ai-prog-err" className="mt-1 text-[11px] text-[var(--error)]">
                Опишите пожелания по программе.
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PROMPT_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  setPromptText(chip);
                  setTouched(false);
                }}
                className="min-h-[36px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-1.5 text-left text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>

          <Button type="submit" variant="primary" size="md" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Составляю программу...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {result ? 'Сгенерировать заново' : 'Собрать программу'}
              </>
            )}
          </Button>
        </form>

        {errorMsg && (
          <p role="alert" className="rounded-xl bg-[var(--error-muted)] p-3 text-xs text-[var(--error)]">
            {errorMsg}
          </p>
        )}

        {result && (
          <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[var(--text-primary)]">{result.title}</h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{result.summary}</p>
              </div>
              <Badge variant="accent">{result.days.length} дн.</Badge>
            </div>

            <div className="space-y-2">
              {result.days.map((day, idx) => (
                <div
                  key={`${day.name}-${idx}`}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {day.name}
                      {day.description ? ` — ${day.description}` : ''}
                    </span>
                    {day.scheduledDays.length > 0 && (
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        {day.scheduledDays.map((d) => WEEKDAY_SHORT_LABELS[d]).join(', ')}
                      </span>
                    )}
                  </div>
                  <ul className="space-y-1 text-[11px] text-[var(--text-secondary)]">
                    {day.exercises.map((ex, eIdx) => (
                      <li key={`${ex.exercise.id}-${eIdx}`} className="flex items-center justify-between gap-2">
                        <span className="truncate text-[var(--text-primary)]">
                          {eIdx + 1}. {ex.exercise.name}
                        </span>
                        <span className="shrink-0 tabular-nums">
                          {ex.targetSets}×{ex.minReps}–{ex.maxReps} · {ex.restSeconds}с
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {existingTemplates.length === 0 ? (
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  className="w-full"
                  disabled={Boolean(applyingMode)}
                  onClick={() => void handleApply('replace')}
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Сохранить программу
                </Button>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    className="flex-1 min-w-[140px]"
                    disabled={Boolean(applyingMode)}
                    onClick={() => void handleApply('replace')}
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Заменить текущую
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="flex-1 min-w-[120px]"
                    disabled={Boolean(applyingMode)}
                    onClick={() => void handleApply('append')}
                  >
                    Добавить дни
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
