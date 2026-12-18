import { useMass } from '@/hooks/useMass';
import { IntegrityCheck } from '@/features/workout/Recovery';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  HardDrive,
  RefreshCw,
  Smartphone,
  Trash2,
  Upload
} from 'lucide-react';
import * as React from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { NumericInput } from '@/components/ui/NumericInput';
import { EQUIPMENT_LABELS, MUSCLE_LABELS, WEEKDAY_SHORT_LABELS } from '@/data/labels';
import { createId, db, requestPersistentStorage } from '@/db/database';
import {
  buildHistoryCsv,
  exportBackupPayload,
  fullResetDatabase,
  importBackupPayload,
  updateSettings,
  validateBackupJson
} from '@/db/repositories';
import { AiSettingsCard } from '@/features/ai/AiSettingsCard';
import { LegPressBaselineModal } from '@/features/settings/LegPressBaselineModal';
import { getAppBuildTime, isStandalonePwa } from '@/services/pwaUpdate';
import { useAppStore } from '@/stores/appStore';
import type {
  BackupPayload,
  EquipmentType,
  MotionPreference,
  MuscleGroup,
  ThemePreference
} from '@/types';
import { formatRussianDate, getLocalDateKey } from '@/utils/date';
import { parseLocalizedNumber } from '@/utils/validation';

function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function SettingsPage() {
  const mass = useMass();
  const settings = useAppStore((s) => s.settings);
  const activeSession = useAppStore((s) => s.activeSession);
  const storagePersistence = useAppStore((s) => s.storagePersistence);
  const swNeedRefresh = useAppStore((s) => s.swNeedRefresh);
  const swCheckingUpdate = useAppStore((s) => s.swCheckingUpdate);
  const swLastCheckedAt = useAppStore((s) => s.swLastCheckedAt);
  const checkForSwUpdates = useAppStore((s) => s.checkForSwUpdates);
  const triggerSwUpdate = useAppStore((s) => s.triggerSwUpdate);
  const setSettings = useAppStore((s) => s.setSettings);
  const setActiveSession = useAppStore((s) => s.setActiveSession);
  const resetAiConfig = useAppStore((s) => s.resetAiConfig);
  const refreshSettingsAndActive = useAppStore((s) => s.refreshSettingsAndActive);
  const pushToast = useAppStore((s) => s.pushToast);

  const buildTimeIso = getAppBuildTime();
  const runningStandalone = React.useMemo(() => isStandalonePwa(), []);

  const exercises = useLiveQuery(() => db.exercises.toArray(), [], []);
  const legPressEx = exercises.find((e) => e.seedKey === 'leg-press' || e.equipment === 'leg_press');

  // Local form fields synced from settings
  const [ageStr, setAgeStr] = React.useState('');
  const [heightStr, setHeightStr] = React.useState('');
  const [weightStr, setWeightStr] = React.useState('');
  const [expStr, setExpStr] = React.useState('');
  const [goalStr, setGoalStr] = React.useState('');
  const [priorityMuscles, setPriorityMuscles] = React.useState<MuscleGroup[]>([]);
  const [anthropometryNotes, setAnthropometryNotes] = React.useState('');

  const [weeklyGoalStr, setWeeklyGoalStr] = React.useState('3');
  const [defaultRestStr, setDefaultRestStr] = React.useState('120');
  const [legPressPlatformStr, setLegPressPlatformStr] = React.useState('0');
  const [newVariantName, setNewVariantName] = React.useState('');
  const [newVariantPlatform, setNewVariantPlatform] = React.useState('0');

  // Modals
  const [showLegPressModal, setShowLegPressModal] = React.useState(false);
  const [pendingImport, setPendingImport] = React.useState<BackupPayload | null>(null);
  const [importError, setImportError] = React.useState<string | null>(null);
  const [resetStep, setResetStep] = React.useState<0 | 1 | 2>(0);
  const [resetConfirmText, setResetConfirmText] = React.useState('');
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!settings) return;
    setAgeStr(settings.userProfile.age !== null ? String(settings.userProfile.age) : '');
    setHeightStr(settings.userProfile.heightCm !== null ? String(settings.userProfile.heightCm) : '');
    setWeightStr(settings.userProfile.weightKg !== null ? String(mass.display(settings.userProfile.weightKg)) : '');
    setExpStr(
      settings.userProfile.experienceMonths !== null
        ? String(settings.userProfile.experienceMonths)
        : ''
    );
    setGoalStr(settings.userProfile.goal);
    setPriorityMuscles(settings.userProfile.priorityMuscles);
    setAnthropometryNotes(settings.userProfile.anthropometryNotes);
    setWeeklyGoalStr(String(settings.weeklyWorkoutGoal));
    setDefaultRestStr(String(settings.defaultRestTime));
    setLegPressPlatformStr(String(mass.display(settings.legPressBaseWeight)));
  }, [settings]);

  if (!settings) {
    return null;
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const age = ageStr.trim() ? Math.round(parseLocalizedNumber(ageStr) ?? 0) : null;
    const heightCm = heightStr.trim() ? parseLocalizedNumber(heightStr) : null;
    const weightKg = weightStr.trim() ? mass.parse(weightStr, settings.userProfile.weightKg ?? undefined) : null;
    const experienceMonths = expStr.trim() ? Math.round(parseLocalizedNumber(expStr) ?? 0) : null;

    if (age !== null && (age < 10 || age > 120)) {
      pushToast({ title: 'Проверьте возраст (10–120)', tone: 'error' });
      return;
    }
    if (heightCm !== null && (heightCm < 100 || heightCm > 260)) {
      pushToast({ title: 'Проверьте рост (100–260 см)', tone: 'error' });
      return;
    }
    if (weightKg !== null && (weightKg < 20 || weightKg > 400)) {
      pushToast({ title: `Проверьте массу тела (${mass.display(20)}–${mass.label(400)})`, tone: 'error' });
      return;
    }

    const updated = await updateSettings(
      {
        userProfile: {
          age,
          heightCm,
          weightKg,
          experienceMonths,
          goal: goalStr.trim(),
          priorityMuscles,
          anthropometryNotes: anthropometryNotes.trim(),
          isConfigured: true
        }
      },
      db
    );
    setSettings(updated);
    pushToast({ title: 'Профиль сохранён локально', tone: 'success' });
  };

  const handleExportJson = async () => {
    const payload = await exportBackupPayload(db);
    const filename = `gymtrack-backup-${getLocalDateKey(new Date())}.json`;
    downloadTextFile(filename, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    await refreshSettingsAndActive();
    pushToast({
      title: 'Резервная копия создана',
      description: filename,
      tone: 'success'
    });
  };

  const handleExportCsv = async () => {
    const [sessions, sets] = await Promise.all([
      db.workoutSessions.toArray(),
      db.exerciseSets.toArray()
    ]);
    const csv = buildHistoryCsv(sessions, sets);
    const filename = `gymtrack-history-${getLocalDateKey(new Date())}.csv`;
    downloadTextFile(filename, csv, 'text/csv;charset=utf-8');
    pushToast({ title: 'CSV-история экспортирована', description: filename, tone: 'success' });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError(null);
    const text = await file.text();
    const res = validateBackupJson(text);
    if (!res.ok || !res.payload) {
      setImportError(res.error ?? 'Ошибка чтения резервной копии.');
      return;
    }
    setPendingImport(res.payload);
  };

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Настройки</h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Все параметры хранятся исключительно в IndexedDB на вашем устройстве.
        </p>
      </header>

      {/* Section 1: Profile */}
      <Card>
        <CardHeader className="mb-3">
          <CardTitle>Профиль пользователя</CardTitle>
          {settings.userProfile.isConfigured && <Badge variant="accent">Заполнен</Badge>}
        </CardHeader>

        <form onSubmit={handleSaveProfile} className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div>
              <label htmlFor="prof-age" className="mb-1 block text-xs text-[var(--text-secondary)]">
                Возраст (лет)
              </label>
              <Input
                id="prof-age"
                type="text"
                inputMode="numeric"
                placeholder="Напр. 25"
                value={ageStr}
                onChange={(e) => setAgeStr(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="prof-height" className="mb-1 block text-xs text-[var(--text-secondary)]">
                Рост (см)
              </label>
              <Input
                id="prof-height"
                type="text"
                inputMode="decimal"
                placeholder="Напр. 175"
                value={heightStr}
                onChange={(e) => setHeightStr(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="prof-weight" className="mb-1 block text-xs text-[var(--text-secondary)]">
                Вес ({mass.unit})
              </label>
              <Input
                id="prof-weight"
                type="text"
                inputMode="decimal"
                placeholder="Напр. 70"
                value={weightStr}
                onChange={(e) => setWeightStr(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="prof-exp" className="mb-1 block text-xs text-[var(--text-secondary)]">
                Стаж (мес.)
              </label>
              <Input
                id="prof-exp"
                type="text"
                inputMode="numeric"
                placeholder="Напр. 12"
                value={expStr}
                onChange={(e) => setExpStr(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-goal" className="mb-1 block text-xs text-[var(--text-secondary)]">
              Цель тренировок
            </label>
            <Input
              id="prof-goal"
              placeholder="Напр. мышечная гипертрофия, сила или выносливость"
              value={goalStr}
              onChange={(e) => setGoalStr(e.target.value)}
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs text-[var(--text-secondary)]">
              Приоритетные группы мышц
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(['chest', 'back', 'quads', 'hamstrings', 'side_delts', 'biceps', 'triceps'] as MuscleGroup[]).map(
                (m) => {
                  const selected = priorityMuscles.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        setPriorityMuscles((prev) =>
                          selected ? prev.filter((x) => x !== m) : [...prev, m]
                        )
                      }
                      className={`min-h-[44px] rounded-xl border px-3 text-xs font-medium cursor-pointer ${
                        selected
                          ? 'border-[var(--accent)] bg-[var(--accent-muted)] text-[var(--accent-text)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {MUSCLE_LABELS[m]}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          <div>
            <label htmlFor="prof-anthro" className="mb-1 block text-xs text-[var(--text-secondary)]">
              Особенности оборудования и ограничения
            </label>
            <Textarea
              id="prof-anthro"
              placeholder="Напр. нюансы посадки в тренажёрах или ограничения по суставам"
              value={anthropometryNotes}
              onChange={(e) => setAnthropometryNotes(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {legPressEx && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowLegPressModal(true)}
              >
                Ориентир жима ногами
              </Button>
            )}
            <Button type="submit" variant="primary" className="ml-auto">
              Сохранить профиль
            </Button>
          </div>
        </form>
      </Card>

      {/* Section 2: Workouts & Timer & Leg Press */}
      <Card className="space-y-4">
        <CardTitle>Тренировки и тренажёры</CardTitle>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <div>
            <label htmlFor="set-freq" className="mb-1 block text-xs text-[var(--text-secondary)]">
              Цель (трен./нед.)
            </label>
            <Input
              id="set-freq"
              type="text"
              inputMode="numeric"
              value={weeklyGoalStr}
              onChange={(e) => setWeeklyGoalStr(e.target.value)}
              onBlur={async () => {
                const v = Math.min(14, Math.max(1, Math.round(parseLocalizedNumber(weeklyGoalStr) ?? 3)));
                setWeeklyGoalStr(String(v));
                setSettings(await updateSettings({ weeklyWorkoutGoal: v }, db));
              }}
            />
          </div>
          <div>
            <label htmlFor="set-rest" className="mb-1 block text-xs text-[var(--text-secondary)]">
              Отдых по умолч. (с)
            </label>
            <Input
              id="set-rest"
              type="text"
              inputMode="numeric"
              value={defaultRestStr}
              onChange={(e) => setDefaultRestStr(e.target.value)}
              onBlur={async () => {
                const v = Math.min(600, Math.max(15, Math.round(parseLocalizedNumber(defaultRestStr) ?? 120)));
                setDefaultRestStr(String(v));
                setSettings(await updateSettings({ defaultRestTime: v }, db));
              }}
            />
          </div>
          <div>
            <label htmlFor="set-rir" className="mb-1 block text-xs text-[var(--text-secondary)]">
              Целевой RIR
            </label>
            <Select
              id="set-rir"
              value={settings.defaultTargetRir === null ? '' : String(settings.defaultTargetRir)}
              onChange={async (e) => {
                const val = e.target.value === '' ? null : Number(e.target.value);
                setSettings(await updateSettings({ defaultTargetRir: val }, db));
              }}
            >
              <option value="">Без цели</option>
              {[0, 1, 2, 3, 4, 5].map((r) => (
                <option key={r} value={String(r)}>
                  {r} RIR
                </option>
              ))}
            </Select>
          </div>
        </div>

        <label className="block text-sm">Отдых в односторонних упражнениях
          <Select value={settings.sideRest ?? 'pair'} onChange={async e => {
            const sideRest = e.target.value as 'pair' | 'each' | 'short';
            setSettings(await updateSettings({ sideRest }, db));
          }}>
            <option value="pair">После обеих сторон</option>
            <option value="each">После каждой стороны</option>
            <option value="short">15 секунд на смену стороны</option>
          </Select>
        </label>
        <div>
          <span className="mb-1.5 block text-xs text-[var(--text-secondary)]">
            Расписание тренировок
          </span>
          <div className="grid grid-cols-7 gap-1">
            {[1, 2, 3, 4, 5, 6, 7].map((wd) => {
              const active = settings.workoutSchedule.includes(wd);
              return (
                <button
                  key={wd}
                  type="button"
                  aria-pressed={active}
                  onClick={async () => {
                    const next = active
                      ? settings.workoutSchedule.filter((d) => d !== wd)
                      : [...settings.workoutSchedule, wd].toSorted((a, b) => a - b);
                    setSettings(await updateSettings({ workoutSchedule: next }, db));
                  }}
                  className={`min-h-[44px] rounded-xl border text-xs font-semibold cursor-pointer ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-muted)] text-[var(--accent-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                  }`}
                >
                  {WEEKDAY_SHORT_LABELS[wd]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-xl bg-[var(--bg-secondary)] px-3 text-sm">
            <span>Автозапуск таймера отдыха после подхода</span>
            <input
              type="checkbox"
              checked={settings.autoStartTimer}
              onChange={async (e) =>
                setSettings(await updateSettings({ autoStartTimer: e.target.checked }, db))
              }
            />
          </label>
          <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-xl bg-[var(--bg-secondary)] px-3 text-sm">
            <span>Звуковой сигнал завершения отдыха</span>
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={async (e) =>
                setSettings(await updateSettings({ soundEnabled: e.target.checked }, db))
              }
            />
          </label>
        </div>

        {/* Weight step increments */}
        <div>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Шаг увеличения веса ({mass.unit})
          </h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {(['smith', 'barbell', 'leg_press', 'cable', 'dumbbell', 'hammer', 'machine', 'bodyweight', 'other'] as EquipmentType[]).map(
              (eq) => (
                <div key={eq} className="rounded-xl bg-[var(--bg-secondary)] p-2">
                  <label htmlFor={'step-' + eq} className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    {EQUIPMENT_LABELS[eq]}
                  </label>
                  <NumericInput
                    id={'step-' + eq}
                    value={mass.display(settings.defaultWeightIncrements[eq] ?? 2.5)}
                    min={mass.display(0.25)}
                    max={mass.display(50)}
                    fallbackValue={mass.display(2.5)}
                    onCommit={async (val) => {
                      setSettings(
                        await updateSettings(
                          {
                            defaultWeightIncrements: {
                              ...settings.defaultWeightIncrements,
                              [eq]: Math.max(0.25, mass.kg(val))
                            }
                          },
                          db
                        )
                      );
                    }}
                  />
                </div>
              )
            )}
          </div>
        </div>

        {/* Leg press base weight & variants */}
        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label htmlFor="set-lp-base" className="mb-1 block text-xs text-[var(--text-secondary)]">
                Вес пустой платформы жима ногами по умолч. ({mass.unit})
              </label>
              <Input
                id="set-lp-base"
                type="text"
                inputMode="decimal"
                value={legPressPlatformStr}
                onChange={(e) => setLegPressPlatformStr(e.target.value)}
              />
            </div>
            <Button
              variant="secondary"
              onClick={async () => {
                const v = mass.parse(legPressPlatformStr, settings.legPressBaseWeight);
                if (v == null || v < 0 || v > 300) return window.alert('Проверьте вес платформы');
                const nextVariants = settings.equipmentVariants.map((item) =>
                  item.id === 'leg-press-standard' ? { ...item, baseWeight: v } : item
                );
                setSettings(
                  await updateSettings(
                    { legPressBaseWeight: v, equipmentVariants: nextVariants },
                    db
                  )
                );
                pushToast({ title: 'Вес платформы обновлён', tone: 'success' });
              }}
            >
              Обновить
            </Button>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs text-[var(--text-secondary)]">
              Варианты тренажёров жима ногами (рекорды разделены):
            </p>
            {settings.equipmentVariants.map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between rounded-xl bg-[var(--bg-secondary)] px-3 py-2 text-xs"
              >
                <span>{v.name}</span>
                <strong className="tabular-nums">{mass.label(v.baseWeight)}</strong>
              </div>
            ))}
            <div className="flex flex-wrap gap-2 pt-1">
              <Input
                placeholder="Новый тренажёр (напр. Matrix 45°)"
                value={newVariantName}
                onChange={(e) => setNewVariantName(e.target.value)}
                className="flex-1 min-w-[160px]"
              />
              <Input
                type="text"
                inputMode="decimal"
                placeholder="0"
                value={newVariantPlatform}
                onChange={(e) => setNewVariantPlatform(e.target.value)}
                className="w-20 text-center"
              />
              <Button
                variant="secondary"
                onClick={async () => {
                  if (!newVariantName.trim()) return;
                  const base = mass.parse(newVariantPlatform);
                  if (base == null || base < 0 || base > 300) return window.alert('Проверьте вес платформы');
                  const next = [
                    ...settings.equipmentVariants,
                    {
                      id: createId(),
                      exerciseKey: 'leg-press',
                      name: newVariantName.trim(),
                      baseWeight: base,
                      defaultWeightMode: 'plates_only' as const,
                      weightIncrement: 5,
                      isDefault: false
                    }
                  ];
                  setSettings(await updateSettings({ equipmentVariants: next }, db));
                  setNewVariantName('');
                  pushToast({ title: 'Вариант тренажёра добавлен', tone: 'success' });
                }}
              >
                Добавить
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Section 3: UI & iOS PWA */}
      <Card className="space-y-3">
        <CardTitle>Интерфейс и PWA</CardTitle>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div>
            <label htmlFor="ui-theme" className="mb-1 block text-xs text-[var(--text-secondary)]">
              Тема оформления
            </label>
            <Select
              id="ui-theme"
              value={settings.theme}
              onChange={async (e) => {
                const nextTheme = e.target.value as ThemePreference;
                setSettings({ ...settings, theme: nextTheme });
                setSettings(await updateSettings({ theme: nextTheme }, db));
              }}
            >
              <option value="dark">Тёмная (по умолчанию)</option>
              <option value="light">Светлая</option>
              <option value="system">Системная</option>
            </Select>
          </div>

          <div>
            <label htmlFor="ui-unit" className="mb-1 block text-xs text-[var(--text-secondary)]">
              Единицы веса
            </label>
            <Select
              id="ui-unit"
              value={settings.preferredWeightUnit}
              onChange={async (e) =>
                setSettings(
                  await updateSettings(
                    { preferredWeightUnit: e.target.value as 'kg' | 'lb' },
                    db
                  )
                )
              }
            >
              <option value="kg">Килограммы (кг)</option>
              <option value="lb">Фунты (lb)</option>
            </Select>
          </div>

          <div>
            <label htmlFor="ui-motion" className="mb-1 block text-xs text-[var(--text-secondary)]">
              Анимации
            </label>
            <Select
              id="ui-motion"
              value={settings.reducedMotion}
              onChange={async (e) => {
                const nextMotion = e.target.value as MotionPreference;
                setSettings({ ...settings, reducedMotion: nextMotion });
                setSettings(await updateSettings({ reducedMotion: nextMotion }, db));
              }}
            >
              <option value="system">Как в системе</option>
              <option value="reduce">Уменьшить анимацию</option>
              <option value="no-preference">Полная</option>
            </Select>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3.5 text-xs space-y-2.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[var(--text-primary)]">
                  Приложение на iPhone и обновления
                </p>
                <p className="mt-0.5 text-[var(--text-secondary)]">
                  {runningStandalone
                    ? 'Запущено с экрана «Домой». Новые версии подтягиваются автоматически при возврате в приложение с интернетом — переустанавливать иконку не нужно, все данные сохраняются.'
                    : 'Откройте приложение в Safari → нажмите «Поделиться» → выберите «На экран „Домой“». Обновления будут приходить прямо в иконку без потери данных.'}
                </p>
              </div>
            </div>
            <Badge variant={runningStandalone ? 'accent' : 'muted'}>
              {runningStandalone ? 'Экран «Домой»' : 'Браузер'}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
            <div className="space-y-0.5 text-[11px] text-[var(--text-secondary)]">
              <p>
                Сборка:{' '}
                <span className="font-medium text-[var(--text-primary)]">
                  {buildTimeIso ? formatRussianDate(buildTimeIso, 'd MMM yyyy, HH:mm') : 'локальная'}
                </span>
              </p>
              <p>
                Последняя проверка:{' '}
                <span className="font-medium text-[var(--text-primary)]">
                  {swLastCheckedAt ? formatRussianDate(swLastCheckedAt, 'HH:mm:ss') : 'при запуске'}
                </span>
              </p>
            </div>

            {swNeedRefresh ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={Boolean(activeSession)}
                onClick={() => void triggerSwUpdate()}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Обновить приложение
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={swCheckingUpdate}
                onClick={() => void checkForSwUpdates(true)}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${swCheckingUpdate ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                {swCheckingUpdate ? 'Проверяю...' : 'Проверить обновления'}
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Section 4: Optional BYOK AI API */}
      <AiSettingsCard />

      {/* Section 5: Data & Backup */}
      <Card className="space-y-3">
        <CardHeader className="mb-1">
          <div className="flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
            <CardTitle>Данные и резервные копии</CardTitle>
          </div>
          <Badge variant={storagePersistence.persisted ? 'accent' : 'muted'}>
            {storagePersistence.persisted ? 'Хранилище защищено' : 'Обычный режим'}
          </Badge>
        </CardHeader>

        {!storagePersistence.persisted && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3 text-xs text-[var(--text-secondary)]">
            <p>
              Браузер не подтвердил постоянное хранилище (Persistent Storage). Приложение продолжает работать в штатном режиме, но рекомендуем регулярно сохранять JSON-копию.
            </p>
            {storagePersistence.supported && (
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={async () => {
                  const res = await requestPersistentStorage();
                  useAppStore.setState({ storagePersistence: res });
                  pushToast({
                    title: res.persisted
                      ? 'Постоянное хранилище активировано'
                      : 'Браузер пока не выдал постоянное разрешение',
                    tone: res.persisted ? 'success' : 'info'
                  });
                }}
              >
                Запросить постоянное хранилище
              </Button>
            )}
          </div>
        )}

        <p className="text-xs text-[var(--text-secondary)]">
          Последняя резервная копия:{' '}
          <strong className="text-[var(--text-primary)]">
            {settings.lastBackupAt
              ? formatRussianDate(settings.lastBackupAt, 'd MMM yyyy, HH:mm')
              : 'ещё не создавалась'}
          </strong>
        </p>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <Button variant="primary" onClick={() => void handleExportJson()}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Экспорт JSON
          </Button>
          <Button
            variant="secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Импорт JSON
          </Button>
          <Button variant="secondary" onClick={() => void handleExportCsv()}>
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            Экспорт CSV
          </Button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => void handleFileChange(e)}
        />

        <IntegrityCheck />
        {importError && (
          <p role="alert" className="rounded-xl bg-[var(--error-muted)] p-3 text-xs font-medium text-[var(--error)]">
            {importError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
          <Button variant="destructive" size="sm" onClick={() => setResetStep(1)}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Полный сброс
          </Button>
        </div>
      </Card>

      {/* Import Preview Modal */}
      <ModalDialog
        open={Boolean(pendingImport)}
        onClose={() => setPendingImport(null)}
        title="Импорт резервной копии"
        description="Файл проверен и соответствует схеме GymTrack."
      >
        {pendingImport && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl bg-[var(--bg-secondary)] p-3 space-y-1 tabular-nums">
              <p>
                Дата архива:{' '}
                <strong>{formatRussianDate(pendingImport.exportedAt, 'd MMM yyyy, HH:mm')}</strong>
              </p>
              <p>
                Тренировок в файле: <strong>{pendingImport.workoutSessions.length}</strong>
              </p>
              <p>
                Подходов: <strong>{pendingImport.exerciseSets.length}</strong>
              </p>
              <p>
                Упражнений: <strong>{pendingImport.exercises.length}</strong> · Замеров тела:{' '}
                <strong>{pendingImport.bodyMeasurements.length}</strong>
              </p>
            </div>

            <div className="rounded-xl border border-[var(--warning)]/40 bg-[var(--warning-muted)] p-3">
              <p className="font-semibold text-[var(--text-primary)]">
                Перед полной заменой рекомендуется сохранить текущую базу
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-2"
                onClick={() => void handleExportJson()}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Скачать текущую копию
              </Button>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="secondary"
                onClick={async () => {
                  const res = await importBackupPayload(pendingImport, 'merge', db).catch((error) => {
                    pushToast({
                      title: 'Не удалось объединить данные',
                      description: error instanceof Error ? error.message : 'Изменения отменены.',
                      tone: 'error'
                    });
                    return null;
                  });
                  if (!res) return;
                  await refreshSettingsAndActive();
                  setPendingImport(null);
                  pushToast({
                    title: 'Данные объединены',
                    description: `Добавлено тренировок: ${res.importedSessions}, подходов: ${res.importedSets}.`,
                    tone: 'success'
                  });
                }}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Объединить без дублей
              </Button>
              <Button
                variant="destructive"
                onClick={async () => {
                  if (!window.confirm('Полностью заменить все местные тренировки и настройки данными из файла? Это действие нельзя отменить.')) return;
                  try {
                    await importBackupPayload(pendingImport, 'replace', db);
                  } catch {
                    pushToast({ title: 'Импорт отменён. Исходная база сохранена.', tone: 'error' });
                    return;
                  }
                  await refreshSettingsAndActive();
                  setPendingImport(null);
                  pushToast({
                    title: 'База заменена из резервной копии',
                    tone: 'success'
                  });
                }}
              >
                Заменить полностью
              </Button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Double-confirmed full reset */}
      <ModalDialog
        open={resetStep > 0}
        onClose={() => {
          setResetStep(0);
          setResetConfirmText('');
        }}
        title={resetStep === 1 ? 'Сбросить все локальные данные?' : 'Финальное подтверждение сброса'}
        description="Будут удалены вся история тренировок, подходы, замеры тела и настройки."
      >
        {resetStep === 1 ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2 rounded-xl bg-[var(--error-muted)] p-3 text-xs text-[var(--error)]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Действие необратимо, если у вас нет сохранённого JSON-бэкапа.</span>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setResetStep(0)}>
                Отмена
              </Button>
              <Button variant="destructive" onClick={() => setResetStep(2)}>
                Продолжить
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3 text-xs">
            <p className="text-[var(--text-secondary)]">
              Введите слово <strong>СБРОС</strong> для окончательного удаления всех данных и сброса настроек к исходным:
            </p>
            <Input
              value={resetConfirmText}
              onChange={(e) => setResetConfirmText(e.target.value)}
              placeholder="СБРОС"
            />
            <div className="flex justify-end gap-2 pt-1">
              <Button
                variant="secondary"
                onClick={() => {
                  setResetStep(0);
                  setResetConfirmText('');
                }}
              >
                Отмена
              </Button>
              <Button
                variant="destructive"
                disabled={resetConfirmText.trim().toUpperCase() !== 'СБРОС'}
                onClick={async () => {
                  await fullResetDatabase(db);
                  resetAiConfig();
                  setActiveSession(null);
                  await refreshSettingsAndActive();
                  setResetStep(0);
                  setResetConfirmText('');
                  pushToast({ title: 'Приложение сброшено к начальному состоянию', tone: 'info' });
                }}
              >
                Удалить всё
              </Button>
            </div>
          </div>
        )}
      </ModalDialog>

      <LegPressBaselineModal
        open={showLegPressModal}
        onClose={() => setShowLegPressModal(false)}
        legPressExerciseId={legPressEx?.id ?? null}
      />
    </div>
  );
}
