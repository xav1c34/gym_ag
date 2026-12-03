import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Sparkles, Trash2 } from 'lucide-react';
import * as React from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/Input';
import { testAiConnection } from '@/services/aiClient';
import {
  AI_PROVIDER_PRESETS,
  type AiProviderId,
  getProviderPreset,
  isValidAiBaseUrl,
  normalizeBaseUrl
} from '@/services/aiConfig';
import { useAppStore } from '@/stores/appStore';

export function AiSettingsCard() {
  const aiConfig = useAppStore((s) => s.aiConfig);
  const hasAiEnabled = useAppStore((s) => s.hasAiEnabled);
  const setAiConfig = useAppStore((s) => s.setAiConfig);
  const resetAiConfig = useAppStore((s) => s.resetAiConfig);
  const pushToast = useAppStore((s) => s.pushToast);

  const headingId = React.useId();
  const modelListId = React.useId();
  const urlRef = React.useRef<HTMLInputElement>(null);
  const modelRef = React.useRef<HTMLInputElement>(null);
  const keyRef = React.useRef<HTMLInputElement>(null);

  const [provider, setProvider] = React.useState<AiProviderId>(aiConfig.provider);
  const [baseUrl, setBaseUrl] = React.useState(aiConfig.baseUrl);
  const [model, setModel] = React.useState(aiConfig.model);
  const [apiKey, setApiKey] = React.useState(aiConfig.apiKey);
  const [showKey, setShowKey] = React.useState(false);

  const [touched, setTouched] = React.useState({ baseUrl: false, model: false, apiKey: false });
  const [submitted, setSubmitted] = React.useState(false);
  const [testing, setTesting] = React.useState(false);
  const [liveStatus, setLiveStatus] = React.useState('');

  React.useEffect(() => {
    setProvider(aiConfig.provider);
    setBaseUrl(aiConfig.baseUrl);
    setModel(aiConfig.model);
    setApiKey(aiConfig.apiKey);
  }, [aiConfig]);

  const preset = getProviderPreset(provider);

  const urlError =
    (touched.baseUrl || submitted) && !isValidAiBaseUrl(baseUrl)
      ? 'Укажите корректный URL с http:// или https:// (например, https://api.polza.ai/api/v1).'
      : '';
  const modelError =
    (touched.model || submitted) && !model.trim()
      ? 'Укажите идентификатор модели для запросов.'
      : '';
  const keyError =
    (touched.apiKey || submitted) && !apiKey.trim()
      ? 'Введите API-ключ провайдера.'
      : '';

  const handleProviderChange = (nextProvider: AiProviderId) => {
    const prevPreset = getProviderPreset(provider);
    const nextPreset = getProviderPreset(nextProvider);
    setProvider(nextProvider);
    if (nextPreset.baseUrl) {
      setBaseUrl(nextPreset.baseUrl);
    } else if (baseUrl === prevPreset.baseUrl) {
      setBaseUrl('');
    }
    if (!model.trim() || model.trim() === prevPreset.defaultModel) {
      setModel(nextPreset.defaultModel);
    }
    setLiveStatus('');
  };

  const focusFirstInvalid = (): boolean => {
    if (!isValidAiBaseUrl(baseUrl)) {
      urlRef.current?.focus();
      return true;
    }
    if (!model.trim()) {
      modelRef.current?.focus();
      return true;
    }
    if (!apiKey.trim()) {
      keyRef.current?.focus();
      return true;
    }
    return false;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTouched({ baseUrl: true, model: true, apiKey: true });

    if (focusFirstInvalid()) {
      setLiveStatus('Проверьте выделенные поля формы ИИ.');
      return;
    }

    const saved = setAiConfig({
      provider,
      baseUrl: normalizeBaseUrl(baseUrl),
      model: model.trim(),
      apiKey: apiKey.trim()
    });
    setLiveStatus(`Подключение сохранено (${getProviderPreset(saved.provider).label}). ИИ-функции активны.`);
    pushToast({
      title: 'ИИ-API сохранён локально',
      description: 'В интерфейсе стали доступны ИИ-функции для программ, замен и анализа.',
      tone: 'success'
    });
  };

  const handleTest = async () => {
    setSubmitted(true);
    setTouched({ baseUrl: true, model: true, apiKey: true });
    if (focusFirstInvalid()) {
      setLiveStatus('Сначала заполните URL, модель и API-ключ.');
      return;
    }

    setTesting(true);
    setLiveStatus('Проверка подключения к модели...');
    try {
      const res = await testAiConnection({
        provider,
        baseUrl: normalizeBaseUrl(baseUrl),
        model: model.trim(),
        apiKey: apiKey.trim()
      });
      setLiveStatus(`Соединение успешно (${res.latencyMs} мс).`);
      pushToast({
        title: 'API отвечает корректно',
        description: `Задержка ответа: ${res.latencyMs} мс`,
        tone: 'success'
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ошибка соединения с API';
      setLiveStatus(msg);
      pushToast({ title: 'Проверка не прошла', description: msg, tone: 'error' });
    } finally {
      setTesting(false);
    }
  };

  const handleClear = () => {
    resetAiConfig();
    setSubmitted(false);
    setTouched({ baseUrl: false, model: false, apiKey: false });
    setShowKey(false);
    setLiveStatus('API-ключ удалён. ИИ-функции скрыты.');
    pushToast({ title: 'API-ключ удалён из браузера', tone: 'info' });
  };

  return (
    <Card className="space-y-3">
      <CardHeader className="mb-1">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
          <CardTitle id={headingId}>ИИ-ассистент (свой API-ключ)</CardTitle>
        </div>
        <Badge variant={hasAiEnabled ? 'accent' : 'muted'}>
          {hasAiEnabled ? 'Включён' : 'Не задан'}
        </Badge>
      </CardHeader>

      <p className="text-xs text-[var(--text-secondary)]">
        Пока ключ не добавлен, ИИ-кнопки скрыты. Ключ хранится только в этом браузере, не попадает в JSON-бэкапы и отправляется напрямую выбранному провайдеру.
      </p>

      <form noValidate onSubmit={handleSave} aria-labelledby={headingId} className="space-y-3">
        <div>
          <label htmlFor="ai-provider" className="mb-1 block text-xs text-[var(--text-secondary)]">
            Провайдер (OpenAI-совместимый формат)
          </label>
          <Select
            id="ai-provider"
            name="aiProvider"
            value={provider}
            onChange={(e) => handleProviderChange(e.target.value as AiProviderId)}
          >
            {AI_PROVIDER_PRESETS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </Select>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">{preset.helperText}</p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label htmlFor="ai-base-url" className="mb-1 block text-xs text-[var(--text-secondary)]">
              Base URL <span aria-hidden="true">*</span>
            </label>
            <Input
              ref={urlRef}
              id="ai-base-url"
              name="aiBaseUrl"
              type="url"
              required
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              placeholder="https://api.polza.ai/api/v1"
              value={baseUrl}
              aria-invalid={urlError ? 'true' : 'false'}
              aria-describedby={urlError ? 'ai-url-error' : undefined}
              onBlur={() => setTouched((p) => ({ ...p, baseUrl: true }))}
              onChange={(e) => {
                setBaseUrl(e.target.value);
                setLiveStatus('');
              }}
            />
            {urlError && (
              <p id="ai-url-error" className="mt-1 text-[11px] text-[var(--error)]">
                {urlError}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="ai-model" className="mb-1 block text-xs text-[var(--text-secondary)]">
              Модель <span aria-hidden="true">*</span>
            </label>
            <Input
              ref={modelRef}
              id="ai-model"
              name="aiModel"
              type="text"
              list={modelListId}
              required
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              placeholder={preset.defaultModel}
              value={model}
              aria-invalid={modelError ? 'true' : 'false'}
              aria-describedby={modelError ? 'ai-model-error' : undefined}
              onBlur={() => setTouched((p) => ({ ...p, model: true }))}
              onChange={(e) => {
                setModel(e.target.value);
                setLiveStatus('');
              }}
            />
            <datalist id={modelListId}>
              {preset.modelSuggestions.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
            {modelError && (
              <p id="ai-model-error" className="mt-1 text-[11px] text-[var(--error)]">
                {modelError}
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="ai-api-key" className="mb-1 block text-xs text-[var(--text-secondary)]">
            API-ключ <span aria-hidden="true">*</span>
          </label>
          <div className="flex items-center gap-2">
            <Input
              ref={keyRef}
              id="ai-api-key"
              name="aiApiKey"
              type={showKey ? 'text' : 'password'}
              required
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="done"
              placeholder={preset.keyPlaceholder}
              value={apiKey}
              aria-invalid={keyError ? 'true' : 'false'}
              aria-describedby={keyError ? 'ai-key-error ai-key-help' : 'ai-key-help'}
              onBlur={() => setTouched((p) => ({ ...p, apiKey: true }))}
              onChange={(e) => {
                setApiKey(e.target.value);
                setLiveStatus('');
              }}
              className="flex-1"
            />
            <Button
              type="button"
              variant="secondary"
              size="icon"
              aria-pressed={showKey}
              aria-label={showKey ? 'Скрыть ключ' : 'Показать ключ'}
              onClick={() => setShowKey((prev) => !prev)}
            >
              {showKey ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
          </div>
          {keyError && (
            <p id="ai-key-error" className="mt-1 text-[11px] text-[var(--error)]">
              {keyError}
            </p>
          )}
          <p id="ai-key-help" className="mt-1 text-[11px] text-[var(--text-secondary)]">
            Когда ключ сохранён, открываются: ИИ-сборка программ, умная замена с подбором веса в тренировке и анализ прогресса.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button type="submit" variant="primary" size="sm">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Сохранить ключ
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={testing}
            onClick={() => void handleTest()}
          >
            {testing ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            )}
            Проверить связь
          </Button>
          {hasAiEnabled && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="ml-auto"
              onClick={handleClear}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Удалить ключ
            </Button>
          )}
        </div>

        <p role="status" aria-live="polite" className="min-h-[1rem] text-xs text-[var(--text-secondary)]">
          {liveStatus}
        </p>
      </form>
    </Card>
  );
}
