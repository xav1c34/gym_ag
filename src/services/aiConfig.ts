export type AiProviderId = 'polza' | 'openai' | 'openrouter' | 'groq' | 'custom';

export interface AiProviderPreset {
  id: AiProviderId;
  label: string;
  baseUrl: string;
  defaultModel: string;
  modelSuggestions: string[];
  keyPlaceholder: string;
  helperText: string;
}

export interface AiConfig {
  provider: AiProviderId;
  baseUrl: string;
  apiKey: string;
  model: string;
}

export const AI_PROVIDER_PRESETS: AiProviderPreset[] = [
  {
    id: 'polza',
    label: 'Polza.ai',
    baseUrl: 'https://api.polza.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
    modelSuggestions: [
      'openai/gpt-4o-mini',
      'openai/gpt-4o',
      'anthropic/claude-3.7-sonnet',
      'deepseek/deepseek-chat',
      'deepseek/deepseek-r1'
    ],
    keyPlaceholder: 'pza_... или sk-...',
    helperText:
      'OpenAI-совместимый шлюз Polza.ai (https://api.polza.ai/api/v1). Модели указываются в формате provider/model.'
  },
  {
    id: 'openai',
    label: 'OpenAI (официальный формат)',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    modelSuggestions: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'gpt-4.1-nano'],
    keyPlaceholder: 'sk-...',
    helperText: 'Стандартный OpenAI API (/v1/chat/completions).'
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
    modelSuggestions: [
      'openai/gpt-4o-mini',
      'anthropic/claude-3.7-sonnet',
      'google/gemini-2.5-flash',
      'deepseek/deepseek-chat-v3-0324'
    ],
    keyPlaceholder: 'sk-or-...',
    helperText: 'OpenAI-совместимый агрегатор OpenRouter.'
  },
  {
    id: 'groq',
    label: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    modelSuggestions: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
    keyPlaceholder: 'gsk_...',
    helperText: 'Быстрый инференс открытых моделей в OpenAI-формате.'
  },
  {
    id: 'custom',
    label: 'Свой OpenAI-совместимый URL',
    baseUrl: '',
    defaultModel: 'gpt-4o-mini',
    modelSuggestions: ['gpt-4o-mini', 'qwen2.5-coder:latest', 'llama3.2'],
    keyPlaceholder: 'Введите API-ключ или токен',
    helperText:
      'Любой OpenAI-совместимый сервер или прокси (достаточно указать базовый URL до /v1, например https://example.com/v1).'
  }
];

const AI_STORAGE_KEY = 'gymtrack-ai-config';

export function getProviderPreset(providerId: AiProviderId): AiProviderPreset {
  return AI_PROVIDER_PRESETS.find((p) => p.id === providerId) ?? AI_PROVIDER_PRESETS[0]!;
}

export function createDefaultAiConfig(providerId: AiProviderId = 'polza'): AiConfig {
  const preset = getProviderPreset(providerId);
  return {
    provider: preset.id,
    baseUrl: preset.baseUrl,
    apiKey: '',
    model: preset.defaultModel
  };
}

export function normalizeBaseUrl(rawUrl: string): string {
  return rawUrl.trim().replace(/\/+$/, '');
}

export function isValidAiBaseUrl(rawUrl: string): boolean {
  const trimmed = normalizeBaseUrl(rawUrl);
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isAiConfigured(config: AiConfig | null | undefined): boolean {
  if (!config) return false;
  return Boolean(
    config.apiKey.trim().length > 0 &&
      isValidAiBaseUrl(config.baseUrl) &&
      config.model.trim().length > 0
  );
}

export function loadAiConfig(): AiConfig {
  const fallback = createDefaultAiConfig('polza');
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(AI_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AiConfig>;
    const provider: AiProviderId = AI_PROVIDER_PRESETS.some((p) => p.id === parsed.provider)
      ? (parsed.provider as AiProviderId)
      : 'custom';
    const preset = getProviderPreset(provider);
    return {
      provider,
      baseUrl: typeof parsed.baseUrl === 'string' ? normalizeBaseUrl(parsed.baseUrl) : preset.baseUrl,
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '',
      model:
        typeof parsed.model === 'string' && parsed.model.trim()
          ? parsed.model.trim()
          : preset.defaultModel
    };
  } catch {
    return fallback;
  }
}

export function saveAiConfig(next: AiConfig): AiConfig {
  const normalized: AiConfig = {
    provider: next.provider,
    baseUrl: normalizeBaseUrl(next.baseUrl),
    apiKey: next.apiKey.trim(),
    model: next.model.trim()
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(AI_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore storage quota / privacy mode failures gracefully
    }
  }
  return normalized;
}

export function clearAiConfig(): AiConfig {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(AI_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return createDefaultAiConfig('polza');
}
