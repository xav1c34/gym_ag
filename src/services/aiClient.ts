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

function stripReasoningAndFences(raw: string): string {
  let text = raw.trim();
  // Remove closed reasoning blocks emitted by reasoning models (DeepSeek-R1, Qwen, etc.)
  text = text
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<thought>[\s\S]*?<\/thought>/gi, '')
    .replace(/<reasoning>[\s\S]*?<\/reasoning>/gi, '')
    .trim();

  // If a closing </think> exists without a matching opening tag, keep only what follows it
  const strayCloseThink = text.lastIndexOf('</think>');
  if (strayCloseThink >= 0) {
    text = text.slice(strayCloseThink + '</think>'.length).trim();
  }

  // Prefer fenced ```json ... ``` blocks when present
  const fenceMatches = Array.from(text.matchAll(/```(?:json)?\s*([\s\S]*?)\s*```/gi));
  if (fenceMatches.length > 0) {
    const lastFence = fenceMatches[fenceMatches.length - 1]?.[1]?.trim();
    if (lastFence) return lastFence;
  }

  return text;
}

function stripTrailingCommas(jsonLike: string): string {
  return jsonLike.replace(/,\s*([}\]])/g, '$1');
}

function extractBalancedJsonObjects(text: string): string[] {
  const candidates: string[] = [];
  let depth = 0;
  let start = -1;
  let inString = false;
  let escaped = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      continue;
    }

    if (ch === '{') {
      if (depth === 0) start = i;
      depth += 1;
    } else if (ch === '}') {
      if (depth > 0) {
        depth -= 1;
        if (depth === 0 && start >= 0) {
          candidates.push(text.slice(start, i + 1));
          start = -1;
        }
      }
    }
  }

  return candidates;
}

export function extractJsonFromAiText(raw: string): string {
  const cleaned = stripReasoningAndFences(raw);
  const candidates = extractBalancedJsonObjects(cleaned);

  // Prefer the last complete balanced JSON object that parses cleanly (reasoning text precedes final answer)
  for (let i = candidates.length - 1; i >= 0; i--) {
    const candidate = candidates[i]!;
    try {
      JSON.parse(candidate);
      return candidate;
    } catch {
      const relaxed = stripTrailingCommas(candidate);
      try {
        JSON.parse(relaxed);
        return relaxed;
      } catch {
        // Continue trying earlier candidates
      }
    }
  }

  if (candidates.length > 0) {
    return stripTrailingCommas(candidates[candidates.length - 1]!);
  }

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return stripTrailingCommas(cleaned.slice(firstBrace, lastBrace + 1));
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
    temperature: options.temperature ?? 0.25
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
  const timeoutId = setTimeout(() => controller.abort(), params.timeoutMs ?? 60000);

  try {
    let response = await postChatCompletion(params.config, params.messages, {
      useJsonFormat: true,
      temperature: params.temperature,
      maxTokens: params.maxTokens,
      signal: controller.signal
    });

    // Retry once without response_format if the gateway/model rejects json_object (400/422)
    if (response.status === 400 || response.status === 422) {
      response = await postChatCompletion(params.config, params.messages, {
        useJsonFormat: false,
        temperature: params.temperature,
        maxTokens: params.maxTokens,
        signal: controller.signal
      });
    }

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      throw new Error(mapHttpError(response.status, errBody, params.config.apiKey));
    }

    const payload = (await response.json()) as {
      choices?: Array<{
        finish_reason?: string | null;
        message?: {
          content?: string | Array<{ text?: string }> | null;
          reasoning_content?: string | null;
        };
      }>;
    };

    const choice = payload.choices?.[0];
    const rawContent = choice?.message?.content;
    const textContent =
      typeof rawContent === 'string'
        ? rawContent
        : Array.isArray(rawContent)
          ? rawContent.map((part) => part.text ?? '').join('')
          : '';

    const fallbackReasoning =
      !textContent.trim() && typeof choice?.message?.reasoning_content === 'string'
        ? choice.message.reasoning_content
        : '';

    const combinedText = textContent.trim() ? textContent : fallbackReasoning;

    if (!combinedText.trim()) {
      throw new Error('Модель вернула пустой ответ.');
    }

    const jsonText = extractJsonFromAiText(combinedText);
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(jsonText);
    } catch {
      if (choice?.finish_reason === 'length') {
        throw new Error(
          'Ответ модели оборвался из-за лимита длины (finish_reason=length). Попробуйте уточнить запрос или выбрать более быструю модель.'
        );
      }
      const preview = redactErrorText(combinedText.replace(/\s+/g, ' ').trim(), params.config.apiKey).slice(0, 90);
      throw new Error(
        `Модель вернула ответ не в формате JSON (${preview || 'пусто'}). Попробуйте повторить запрос или сменить модель.`
      );
    }

    const validated = params.schema.safeParse(parsedJson);
    if (!validated.success) {
      const firstIssue = validated.error.issues[0];
      throw new Error(
        `Структура ответа ИИ не подошла (${firstIssue?.path.join('.') || 'формат'}). Попробуйте повторить запрос.`
      );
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
    maxTokens: 256,
    temperature: 0,
    timeoutMs: 20000,
    messages: [
      {
        role: 'system',
        content: 'Ответь строго JSON объектом вида {"ok": true} без пояснений и без markdown.'
      },
      {
        role: 'user',
        content: 'ping'
      }
    ]
  });

  return { ok: true, latencyMs: Math.max(1, Date.now() - started) };
}
