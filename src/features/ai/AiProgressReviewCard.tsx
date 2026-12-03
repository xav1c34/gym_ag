import { AlertTriangle, Loader2, Sparkles, TrendingUp } from 'lucide-react';
import * as React from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Select } from '@/components/ui/Input';
import {
  analyzeTrainingProgressWithAi,
  type AiProgressReviewResult
} from '@/services/aiFeatures';
import { useAppStore } from '@/stores/appStore';
import type { BodyMeasurement, Exercise, ExerciseSet, WorkoutSession } from '@/types';

interface AiProgressReviewCardProps {
  sessions: WorkoutSession[];
  sets: ExerciseSet[];
  exercises: Exercise[];
  measurements: BodyMeasurement[];
}

const PRIORITY_BADGES: Record<'high' | 'medium' | 'low', { label: string; variant: 'warning' | 'accent' | 'muted' }> = {
  high: { label: 'Важно', variant: 'warning' },
  medium: { label: 'Совет', variant: 'accent' },
  low: { label: 'Деталь', variant: 'muted' }
};

export function AiProgressReviewCard({
  sessions,
  sets,
  exercises,
  measurements
}: AiProgressReviewCardProps) {
  const aiConfig = useAppStore((s) => s.aiConfig);
  const settings = useAppStore((s) => s.settings);

  const [daysBack, setDaysBack] = React.useState<30 | 60 | 90>(30);
  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState('');
  const [review, setReview] = React.useState<AiProgressReviewResult | null>(null);

  const handleAnalyze = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await analyzeTrainingProgressWithAi({
        config: aiConfig,
        daysBack,
        sessions,
        sets,
        exercises,
        measurements,
        settings
      });
      setReview(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Не удалось проанализировать логи');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="space-y-3">
      <CardHeader className="mb-1">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
          <CardTitle>ИИ-разбор объёма и плато</CardTitle>
        </div>
        <Select
          aria-label="Период ИИ-анализа"
          value={String(daysBack)}
          onChange={(e) => setDaysBack(Number(e.target.value) as 30 | 60 | 90)}
          className="w-auto min-w-[115px]"
        >
          <option value="30">30 дней</option>
          <option value="60">60 дней</option>
          <option value="90">90 дней</option>
        </Select>
      </CardHeader>

      <p className="text-xs text-[var(--text-secondary)]">
        По нажатию отправляет сжатую статистику по подходам, RIR, 1ПМ и плато (без ключа и без лишних уведомлений).
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={loading}
          onClick={() => void handleAnalyze()}
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Анализирую...
            </>
          ) : (
            <>
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
              {review ? 'Обновить разбор' : 'Проанализировать логи'}
            </>
          )}
        </Button>
        {review && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setReview(null)}>
            Скрыть
          </Button>
        )}
      </div>

      {errorMsg && (
        <p role="alert" className="rounded-xl bg-[var(--error-muted)] p-3 text-xs text-[var(--error)]">
          {errorMsg}
        </p>
      )}

      {review && (
        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3 text-xs">
          <p className="leading-relaxed text-[var(--text-primary)]">{review.summary}</p>

          {review.overloadRisks.length > 0 && (
            <div className="rounded-xl border border-[var(--warning)]/40 bg-[var(--warning-muted)] p-3 space-y-1">
              <p className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <AlertTriangle className="h-3.5 w-3.5 text-[var(--warning)]" aria-hidden="true" />
                Риски перегруза и плато
              </p>
              <ul className="list-disc space-y-1 pl-4 text-[var(--text-secondary)]">
                {review.overloadRisks.map((risk, idx) => (
                  <li key={idx}>{risk}</li>
                ))}
              </ul>
            </div>
          )}

          {review.underloadedAreas.length > 0 && (
            <div className="rounded-xl bg-[var(--bg-secondary)] p-3 space-y-1">
              <p className="font-semibold text-[var(--text-primary)]">Где не хватает объёма</p>
              <ul className="list-disc space-y-1 pl-4 text-[var(--text-secondary)]">
                {review.underloadedAreas.map((area, idx) => (
                  <li key={idx}>{area}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-2">
            <p className="font-semibold text-[var(--text-primary)]">Что скорректировать</p>
            {review.recommendations.map((rec, idx) => {
              const badge = PRIORITY_BADGES[rec.priority ?? 'medium'];
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-[var(--text-primary)]">{rec.title}</strong>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                  </div>
                  <p className="text-[var(--text-secondary)]">{rec.action}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Card>
  );
}
