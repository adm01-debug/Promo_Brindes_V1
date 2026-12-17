/**
 * Z-029 · Testes do adaptador do Fator X
 */

import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { AI_JSON_ATTEMPTS, callAgent, extractJsonObject, isAiConfigured, readAiConfig, requestJson } from '../../api/_lib/aiProvider.js';

const CONFIG = {
  url: 'https://fatorx.test',
  apiKey: 'chave-teste',
  agents: { ideias: 'agente-ideias', kit: 'agente-kit', copy: 'agente-copy' },
};

function reply(body: string, status = 200) {
  return new Response(JSON.stringify({ response: body, session_id: 'sessao-1' }), { status, headers: { 'content-type': 'application/json' } });
}

describe('readAiConfig', () => {
  it('exige URL, chave e os tres agentes', () => {
    expect(readAiConfig({})).toBeNull();
    expect(readAiConfig({ FATORX_URL: CONFIG.url, FATORX_API_KEY: CONFIG.apiKey, FATORX_AGENT_IDEIAS: 'a' })).toBeNull();
    expect(isAiConfigured({ FATORX_URL: CONFIG.url, FATORX_API_KEY: CONFIG.apiKey, FATORX_AGENT_IDEIAS: 'a', FATORX_AGENT_KIT: 'b', FATORX_AGENT_COPY: 'c' })).toBe(true);
  });

  it('no preview usa a chave propria e nunca a de producao (Z-275)', () => {
    const base = { FATORX_URL: CONFIG.url, FATORX_AGENT_IDEIAS: 'a', FATORX_AGENT_KIT: 'b', FATORX_AGENT_COPY: 'c' };
    const preview = readAiConfig({ ...base, VERCEL_ENV: 'preview', FATORX_API_KEY: 'producao', FATORX_API_KEY_PREVIEW: 'teste' });
    expect(preview?.apiKey).toBe('teste');
    expect(readAiConfig({ ...base, VERCEL_ENV: 'preview', FATORX_API_KEY: 'producao' })).toBeNull();
    const production = readAiConfig({ ...base, VERCEL_ENV: 'production', FATORX_API_KEY: 'producao', FATORX_API_KEY_PREVIEW: 'teste' });
    expect(production?.apiKey).toBe('producao');
  });

  it('remove a barra final da URL para nao duplicar o caminho', () => {
    const config = readAiConfig({ FATORX_URL: 'https://fatorx.test//', FATORX_API_KEY: 'k', FATORX_AGENT_IDEIAS: 'a', FATORX_AGENT_KIT: 'b', FATORX_AGENT_COPY: 'c' });
    expect(config?.url).toBe('https://fatorx.test');
  });
});

describe('callAgent', () => {
  it('sem configuracao responde 503 ai_unavailable sem chamar a rede', async () => {
    const fetchImpl = vi.fn();
    await expect(callAgent({ agent: 'ideias', message: 'oi', config: undefined, fetchImpl: fetchImpl as unknown as typeof fetch }))
      .rejects.toMatchObject({ status: 503, code: 'ai_unavailable' });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('envia o contrato do widget-proxy com x-api-key e devolve a resposta', async () => {
    const fetchImpl = vi.fn(async () => reply('texto do agente'));
    const result = await callAgent({ agent: 'kit', message: 'monte um kit', sessionId: 'sessao-1', config: CONFIG, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(result).toEqual({ response: 'texto do agente', sessionId: 'sessao-1' });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://fatorx.test/functions/v1/widget-proxy/chat');
    expect((init.headers as Record<string, string>)['x-api-key']).toBe('chave-teste');
    expect(JSON.parse(String(init.body))).toEqual({ agent_id: 'agente-kit', message: 'monte um kit', session_id: 'sessao-1' });
  });

  it('status de erro do proxy vira 503 sem vazar o corpo', async () => {
    const fetchImpl = vi.fn(async () => new Response('segredo interno', { status: 500 }));
    await expect(callAgent({ agent: 'ideias', message: 'oi', config: CONFIG, fetchImpl: fetchImpl as unknown as typeof fetch }))
      .rejects.toMatchObject({ status: 503, code: 'ai_unavailable' });
  });

  it('envelope fora do contrato vira 502', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ texto: 'sem response' }), { status: 200 }));
    await expect(callAgent({ agent: 'ideias', message: 'oi', config: CONFIG, fetchImpl: fetchImpl as unknown as typeof fetch }))
      .rejects.toMatchObject({ status: 502, code: 'ai_invalid_reply' });
  });
});

describe('extractJsonObject', () => {
  it('aceita JSON puro, cerca de codigo e texto em volta', () => {
    expect(extractJsonObject('{"a":1}')).toEqual({ a: 1 });
    expect(extractJsonObject('```json\n{"a":2}\n```')).toEqual({ a: 2 });
    expect(extractJsonObject('Segue o resultado: {"a":3} — pronto.')).toEqual({ a: 3 });
  });

  it('devolve null quando nao ha objeto', () => {
    expect(extractJsonObject('sem json aqui')).toBeNull();
    expect(extractJsonObject('{quebrado}')).toBeNull();
  });
});

describe('requestJson', () => {
  const schema = z.object({ titulo: z.string().min(1) });

  it('pede JSON puro e devolve o valor validado', async () => {
    const fetchImpl = vi.fn(async () => reply('```json\n{"titulo":"Campanha"}\n```'));
    const data = await requestJson({ schema, agent: 'ideias', message: 'crie', config: CONFIG, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(data).toEqual({ titulo: 'Campanha' });
    const body = JSON.parse(String((fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(body.message).toContain('Responda apenas com JSON válido');
  });

  it('repete ate duas vezes e desiste com 502 quando a saida nunca valida', async () => {
    const fetchImpl = vi.fn(async () => reply('texto sem json'));
    await expect(requestJson({ schema, agent: 'copy', message: 'crie', config: CONFIG, fetchImpl: fetchImpl as unknown as typeof fetch }))
      .rejects.toMatchObject({ status: 502, code: 'ai_invalid_output' });
    expect(fetchImpl).toHaveBeenCalledTimes(AI_JSON_ATTEMPTS);
  });

  it('para de repetir assim que a segunda tentativa valida', async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(reply('nao e json'))
      .mockResolvedValueOnce(reply('{"titulo":"Segunda"}'));
    const data = await requestJson({ schema, agent: 'copy', message: 'crie', config: CONFIG, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(data).toEqual({ titulo: 'Segunda' });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});