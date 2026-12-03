import { z } from 'zod';
import { type AiConfig, isAiConfigured, normalizeBaseUrl } from './aiConfig';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export function resolveChatCompletionsEndpoint(baseUrl: string): string {
  const clean = normalizeBaseUrl(baseUrl);
  if (clean.endsWith('/chat/completions')) {
    return clean;
  }
  return `${clean}/chat/completions`;
}

export function extractJsonFromAiText(raw: string): string {
  let cleaned = raw.trim();
  // Strip optional reasoning blocks from reasoning models (e.g. DeepSeek-R1)
  cleaned = cleaned.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();

  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenced?.[1]) {
    cleaned = fenced[1].trim();
  }

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return cleaned.slice(firstBrace, lastBrace + 1);
  }
  return cleaned;
}

function redactErrorText(raw: string, apiKey: string): string {
  if (!apiKey) return raw;
  return raw.split(apiKey).join('[скрыто]');
}

function mapHttpError(status: number, bodyText: string, apiKey: string): string {
  const safeBody = redactErrorText(bodyText, apiKey).slice(0, 180);
  if (status === 401 || status === 403) {
    return 'Неверный или отозванный API-ключ (401/403). Проверьте ключ в Настройках.';
  }
  if (status === 402) {
    return 'Провайдер отклонил запрос из-за баланса или тарифа (402).';
  }
  if (status === 404) {
    return 'Endpoint /chat/completions или выбранная модель не найдена (404). Проверьте Base URL и имя модели.';
  }
  if (status === 429) {
    return 'Превышен лимит запросов у провайдера (429). Попробуйте чуть позже.';
  }
  return `Ошибка API (${status})${safeBody ? `: ${safeBody}` : ''}`;
}

async function postChatCompletion(
  config: AiConfig,
  messages: ChatMessage[],
  options: {
    useJsonFormat: boolean;
    temperature?: number;
    maxTokens?: number;
    signal?: AbortSignal;
  }
): Promise<Response> {
  const endpoint = resolveChatCompletionsEndpoint(config.baseUrl);
  const body: Record<string, unknown> = {
    model: config.model.trim(),
    messages,
    temperature: options.temperature ?? 0.3
  };
  if (typeof options.maxTokens === 'number') {
    body.max_tokens = options.maxTokens;
  }
  if (options.useJsonFormat) {
    body.response_format = { type: 'json_object' };
  }

  return fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey.trim()}`
    },
    body: JSON.stringify(body),
    signal: options.signal
  });
}

export async function callAiStructured<T>(params: {
  config: AiConfig;
  messages: ChatMessage[];
  schema: z.ZodType<T>;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}): Promise<T> {
  if (!isAiConfigured(params.config)) {
    throw new Error('ИИ-API не настроен. Добавьте ключ, URL и модель в Настройках.');
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), params.timeoutMs ?? 45000);

  try {
    let response = await postChatCompletion(params.config, params.messages, {
      useJsonFormat: true,
      temperature: params.temperature,
      maxTokens: params.maxTokens,
      signal: controller.signal
    });

    // Some OpenAI-compatible gateways/models reject response_format=json_object with 400/422
    if (response.status === 400 || response.status === 422) {
      const errPreview = await response.text().catch(() => '');
      if (/response_format|json_object|unsupported/i.test(errPreview)) {
        response = await postChatCompletion(params.config, params.messages, {
          useJsonFormat: false,
          temperature: params.temperature,
          maxTokens: params.maxTokens,
          signal: controller.signal
        });
      } else {
        throw new Error(mapHttpError(response.status, errPreview, params.config.apiKey));
      }
    }

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      throw new Error(mapHttpError(response.status, errBody, params.config.apiKey));
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
    };

    const rawContent = payload.choices?.[0]?.message?.content;
    const textContent =
      typeof rawContent === 'string'
        ? rawContent
        : Array.isArray(rawContent)
          ? rawContent.map((part) => part.text ?? '').join('')
          : '';

    if (!textContent.trim()) {
      throw new Error('Модель вернула пустой ответ.');
    }

    const jsonText = extractJsonFromAiText(textContent);
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(jsonText);
    } catch {
      throw new Error('Модель вернула ответ не в формате JSON. Попробуйте другую модель или повторите запрос.');
    }

    const validated = params.schema.safeParse(parsedJson);
    if (!validated.success) {
      throw new Error('Структура ответа ИИ не совпала с ожидаемой схемой. Попробуйте ещё раз.');
    }

    return validated.data;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Истекло время ожидания ответа от ИИ-API.');
    }
    if (err instanceof TypeError) {
      throw new Error(
        'Не удалось подключиться к серверу ИИ (проверьте интернет, Base URL и поддержку CORS).'
      );
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function testAiConnection(config: AiConfig): Promise<{ ok: true; latencyMs: number }> {
  const started = Date.now();
  const pingSchema = z.object({ ok: z.boolean() });

  await callAiStructured({
    config,
    schema: pingSchema,
    maxTokens: 32,
    temperature: 0,
    timeoutMs: 15000,
    messages: [
      {
        role: 'system',
        content: 'Ответь строго JSON объектом вида {"ok": true} без пояснений.'
      },
      {
        role: 'user',
        content: 'ping'
      }
    ]
  });

  return { ok: true, latencyMs: Math.max(1, Date.now() - started) };
}
