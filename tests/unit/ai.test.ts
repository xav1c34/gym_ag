import { afterEach, describe, expect, it, vi } from 'vitest';
import { GymTrackDatabase } from '@/db/database';
import { exportBackupPayload } from '@/db/repositories';
import { ensureDatabaseSeeded } from '@/db/seed';
import { z } from 'zod';
import { callAiStructured, extractJsonFromAiText, resolveChatCompletionsEndpoint } from '@/services/aiClient';
import {
  clearAiConfig,
  createDefaultAiConfig,
  getProviderPreset,
  isAiConfigured,
  loadAiConfig,
  saveAiConfig
} from '@/services/aiConfig';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  clearAiConfig();
  vi.restoreAllMocks();
});

describe('AI config, OpenAI-compatible client, and secret isolation', () => {
  it('provides Polza.ai and OpenAI-compatible presets with clean URL resolution', () => {
    const polza = getProviderPreset('polza');
    expect(polza.baseUrl).toBe('https://api.polza.ai/api/v1');
    expect(resolveChatCompletionsEndpoint(polza.baseUrl)).toBe(
      'https://api.polza.ai/api/v1/chat/completions'
    );
    expect(resolveChatCompletionsEndpoint('https://api.openai.com/v1/')).toBe(
      'https://api.openai.com/v1/chat/completions'
    );
    expect(resolveChatCompletionsEndpoint('https://example.com/v1/chat/completions')).toBe(
      'https://example.com/v1/chat/completions'
    );
  });

  it('extracts JSON from markdown fences, reasoning blocks with braces, and trailing commas cleanly', () => {
    const raw = `<think>consider {fake: 1} options</think>\n\`\`\`json\n{"ok": true, "value": 42,}\n\`\`\`\nГотово!`;
    expect(JSON.parse(extractJsonFromAiText(raw))).toEqual({ ok: true, value: 42 });

    const strayCloseThink = `reasoning {x: 1} </think>\nВот ответ:\n{"ok": true, "items": [1, 2,]}`;
    expect(JSON.parse(extractJsonFromAiText(strayCloseThink))).toEqual({
      ok: true,
      items: [1, 2]
    });
  });

  it('stores API key only locally and never exposes it in IndexedDB JSON backups', async () => {
    const fakeSecret = 'pza_super_secret_do_not_export_999';
    const saved = saveAiConfig({
      ...createDefaultAiConfig('polza'),
      apiKey: fakeSecret
    });
    expect(isAiConfigured(saved)).toBe(true);
    expect(loadAiConfig().apiKey).toBe(fakeSecret);

    const testDb = new GymTrackDatabase(`gymtrack-ai-iso-${Math.random().toString(36).slice(2)}`);
    await ensureDatabaseSeeded(testDb);
    const backup = await exportBackupPayload(testDb);
    await testDb.delete();

    expect(JSON.stringify(backup)).not.toContain(fakeSecret);
  });

  it('retries without response_format if provider rejects it and redacts key in errors', async () => {
    const secret = 'sk-mock-redacted-secret';
    let calls = 0;

    globalThis.fetch = vi.fn(async (_url, init) => {
      calls += 1;
      const body = JSON.parse(String(init?.body ?? '{}'));
      if (calls === 1) {
        expect(body.response_format).toEqual({ type: 'json_object' });
        return new Response('response_format is unsupported for this model', { status: 400 });
      }
      expect(body.response_format).toBeUndefined();
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: '{"ok": true}' } }]
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }) as typeof fetch;

    const res = await callAiStructured({
      config: {
        provider: 'custom',
        baseUrl: 'https://custom-proxy.example/v1',
        model: 'test-model',
        apiKey: secret
      },
      schema: z.object({ ok: z.boolean() }),
      messages: [{ role: 'user', content: 'hi' }]
    });
    expect(res).toEqual({ ok: true });
    expect(calls).toBe(2);

    // Ensure secret is redacted if echoed by server error
    globalThis.fetch = vi.fn(
      async () => new Response(`Invalid key ${secret} rejected`, { status: 500 })
    ) as typeof fetch;

    await expect(
      callAiStructured({
        config: {
          provider: 'openai',
          baseUrl: 'https://api.openai.com/v1',
          model: 'gpt-4o-mini',
          apiKey: secret
        },
        schema: z.object({ ok: z.boolean() }),
        messages: [{ role: 'user', content: 'hi' }]
      })
    ).rejects.toThrow(/\[скрыто\]/);
  });
});
