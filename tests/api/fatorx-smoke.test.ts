/**
 * Z-029 · Smoke do Fator X (ZD-02)
 *
 * Depende de credenciais reais: roda so quando FATORX_URL, FATORX_API_KEY e os
 * tres agentes estao no ambiente (local com `vercel env pull` ou job manual com
 * secrets). Na CI sem segredo ele fica pulado — nao e uma falha.
 */

import { describe, expect, it } from 'vitest';
import { AI_REQUEST_TIMEOUT_MS, callAgent, isAiConfigured, readAiConfig } from '../../api/_lib/aiProvider.js';

const configured = isAiConfigured();

describe.skipIf(!configured)('Fator X V2 — smoke', () => {
  it('responde ao agente de ideias com texto nao vazio dentro do timeout', async () => {
    const config = readAiConfig();
    expect(config).not.toBeNull();
    const started = Date.now();
    const reply = await callAgent({ agent: 'ideias', message: 'Responda apenas: ok', config: config ?? undefined });
    expect(reply.response.trim().length).toBeGreaterThan(0);
    expect(Date.now() - started).toBeLessThan(AI_REQUEST_TIMEOUT_MS + 2_000);
  }, AI_REQUEST_TIMEOUT_MS + 10_000);

  it('o mesmo session_id volta na resposta (continuidade da conversa)', async () => {
    const config = readAiConfig();
    const first = await callAgent({ agent: 'copy', message: 'Responda apenas: ok', config: config ?? undefined });
    const sessionId = first.sessionId;
    if (!sessionId) return;
    const second = await callAgent({ agent: 'copy', message: 'Responda apenas: ok', sessionId, config: config ?? undefined });
    expect(second.sessionId).toBe(sessionId);
  }, AI_REQUEST_TIMEOUT_MS + 10_000);
});

describe.skipIf(configured)('Fator X V2 — sem credenciais', () => {
  it('mantem a rota em 503 ai_unavailable em vez de tentar a rede', async () => {
    await expect(callAgent({ agent: 'ideias', message: 'oi' })).rejects.toMatchObject({ status: 503, code: 'ai_unavailable' });
  });
});