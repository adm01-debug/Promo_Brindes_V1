import { describe, expect, it } from 'vitest';
import { createSearchIntentHandler, planFromRequest } from '../../api/search-intent';
import type { ApiRequest, ApiResponse } from '../../api/_lib/apiTypes';
import type { AiConfig } from '../../api/_lib/aiProvider';

const ORIGIN = 'https://promobrindes.com.br';
const CONFIG: AiConfig = { url: 'https://fatorx.example', apiKey: 'k', agents: { ideias: 'i', kit: 'k', copy: 'c' } };

function makeResponse() {
  // `body` não pode existir antes do `json`: o objeto da resposta real não tem
  // essa propriedade, e `toMatchObject` compararia com ela presente e indefinida.
  const result: { status: number; body?: unknown } = { status: 200 };
  const response = {
    status(code: number) { result.status = code; return response; },
    json(body: unknown) { result.body = body; return response; },
    setHeader() { return response; },
    end() { return response; },
  } as unknown as ApiResponse;
  return { response, result };
}

function request(body: unknown, origin = ORIGIN, method = 'POST'): ApiRequest {
  return { method, headers: { origin }, body } as unknown as ApiRequest;
}

function allow() { return { check: async () => ({ allowed: true, remaining: 10 }) }; }

async function call(deps: Parameters<typeof createSearchIntentHandler>[0], body: unknown, origin?: string, method?: string) {
  process.env.SITE_PUBLIC_ORIGIN = ORIGIN;
  // A configuração do ambiente é lida na criação do handler: sem isto o teste
  // cairia no "sem IA" do ambiente de teste.
  process.env.FATORX_URL = CONFIG.url;
  process.env.FATORX_API_KEY = CONFIG.apiKey;
  process.env.FATORX_AGENT_IDEIAS = CONFIG.agents.ideias;
  process.env.FATORX_AGENT_KIT = CONFIG.agents.kit;
  process.env.FATORX_AGENT_COPY = CONFIG.agents.copy;
  const { response, result } = makeResponse();
  await createSearchIntentHandler(deps)(request(body, origin, method), response);
  return result;
}

describe('planFromRequest', () => {
  it('sobra só palavra que nem dicionário nem léxico explicam', () => {
    const parsed = planFromRequest({ query: 'brinde de tech para 100 pessoas', knownGroups: [['caneca']] });
    expect(parsed?.plan.groups).toEqual([['caneca']]);
    expect(parsed?.plan.unknown).toEqual([]);
  });

  it('texto curto demais não é plano', () => {
    expect(planFromRequest({ query: 'ab' })).toBeNull();
  });
});

describe('POST /api/search-intent', () => {
  it('recusa origem fora da lista', async () => {
    const result = await call({ aiConfig: CONFIG, siteLimit: null }, { query: 'brinde para evento de tech' }, 'https://invasor.example');
    expect(result.status).toBe(403);
  });

  it('recusa método diferente de POST', async () => {
    const result = await call({ aiConfig: CONFIG, siteLimit: null }, { query: 'brinde novo' }, ORIGIN, 'GET');
    expect(result.status).toBe(405);
  });

  it('sem palavra sobrando não chama a IA', async () => {
    let called = false;
    const result = await call({
      aiConfig: CONFIG,
      siteLimit: null,
      rateLimit: allow(),
      askModel: async () => { called = true; return {}; },
    }, { query: 'caneca', knownGroups: [['caneca']] });
    expect(called).toBe(false);
    expect(result.body).toMatchObject({ groups: [['caneca']], source: 'fallback' });
  });

  it('soma o termo que a IA devolveu dentro do léxico', async () => {
    const result = await call({
      aiConfig: CONFIG,
      siteLimit: null,
      rateLimit: allow(),
      askModel: async () => ({ termos: ['powerbank'], foraDoTema: false }),
    }, { query: 'aquele carregador de viagem', knownGroups: [] });
    expect(result.body).toMatchObject({ groups: [['powerbank']], source: 'assisted' });
  });

  it('falha do modelo cai na busca por palavra, sem erro para o visitante', async () => {
    const result = await call({
      aiConfig: CONFIG,
      siteLimit: null,
      rateLimit: allow(),
      askModel: async () => { throw new Error('timeout'); },
    }, { query: 'aquele carregador de viagem', knownGroups: [] });
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ groups: [], source: 'fallback' });
  });

  it('teto diário atingido não chama a IA', async () => {
    let called = false;
    await call({
      aiConfig: CONFIG,
      siteLimit: null,
      rateLimit: { check: async () => ({ allowed: false, remaining: 0 }) },
      askModel: async () => { called = true; return {}; },
    }, { query: 'aquele carregador de viagem', knownGroups: [] });
    expect(called).toBe(false);
  });

  it('sem IA configurada devolve o dicionário', async () => {
    const result = await call({ aiConfig: null, siteLimit: null }, { query: 'brinde de tech', knownGroups: [['caneca']] });
    expect(result.body).toMatchObject({ groups: [['caneca']] });
  });
});
