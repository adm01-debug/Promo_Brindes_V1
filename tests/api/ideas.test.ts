/**
 * Z-267/Z-269/Z-275 · Testes da função de ideias
 *
 * O provedor de IA é trocado por `askModel`; o catálogo, por `loadCandidates`.
 * Nenhum teste chama rede: o que se verifica aqui é o que o código garante —
 * origem, entrada, limite, SKU só do catálogo, número só da ficha e o caminho
 * de falha honesta.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { createIdeasHandler, IDEA_DAILY_LIMIT, IDEA_GLOBAL_DAILY_LIMIT, ideaRequestSchema, type IdeaDeps } from '../../api/ideas.js';
import type { ApiRequest, ApiResponse } from '../../api/_lib/apiTypes.js';
import { ApiError } from '../../api/_lib/apiError.js';
import type { AiConfig } from '../../api/_lib/aiProvider.js';
import type { IdeaCandidate } from '../../api/_lib/ideasPrompt.js';
import type { KnowledgeEntry } from '../../shared/knowledge.js';

const ORIGIN = 'https://promo-brindes-v1.vercel.app';

const CONFIG: AiConfig = {
  url: 'https://fatorx.test',
  apiKey: 'chave-teste',
  agents: { ideias: 'agente-ideias', kit: 'agente-kit', copy: 'agente-copy' },
};

const KNOWLEDGE: KnowledgeEntry[] = [
  {
    id: 'laser-gravacao-material',
    tipo: 'tecnica',
    nome: 'Gravação a laser',
    resumo: 'Marca permanente em metal e vidro.',
    aplicacoes: ['caneca', 'garrafa'],
    materiaisCompativeis: ['Metal', 'Vidro'],
    minimoUnidades: 25,
    prazoDiasUteis: { minimo: 5, maximo: 8 },
    fonte: { tipo: 'conteudo', referencia: 'content/conhecimento/laser-gravacao-material.json' },
  },
  {
    id: 'silk-screen',
    tipo: 'tecnica',
    nome: 'Silk screen',
    resumo: 'Cor sólida em superfície plana.',
    aplicacoes: ['sacola', 'bloco'],
    materiaisCompativeis: ['Papelão'],
    minimoUnidades: 50,
    prazoDiasUteis: { minimo: 7, maximo: 10 },
    fonte: { tipo: 'conteudo', referencia: 'content/conhecimento/silk-screen.json' },
  },
];

const CANDIDATES: IdeaCandidate[] = [
  { sku: 'CAN-MET-001', nome: 'Caneca metálica 350 ml', materiais: ['Metal'], tecnica: null },
  { sku: 'GAR-VID-002', nome: 'Garrafa de vidro 750 ml', materiais: ['Vidro'], tecnica: null },
  { sku: 'SAC-PAP-003', nome: 'Sacola de papelão', materiais: ['Papelão'], tecnica: null },
  { sku: 'CAN-MET-004', nome: 'Caneca metálica 500 ml', materiais: ['Metal'], tecnica: null },
];

const BODY = {
  texto: 'Quero um brinde para o time de vendas no fim do ano, algo que dure.',
  verba: '2-a-10-mil',
  quantidade: '51-200',
  publico: 'colaboradores',
  origem: 'pagina',
};

function modelOutput(paths = 3) {
  return {
    caminhos: Array.from({ length: paths }, (_, index) => ({
      nome: `Caminho ${index + 1} com laser`,
      ideia: 'Uma caneca metálica com o nome de cada pessoa gravado a laser.',
      mecanica: 'A gravação acontece na entrega do kit, no escritório.',
      tecnicaId: 'laser-gravacao-material',
      skus: ['CAN-MET-001', 'GAR-VID-002'],
      reuniao: 'Levar as duas opções de caneca e a amostra gravada.',
    })),
  };
}

function responseDouble() {
  const result = { headers: new Map<string, string>(), statusCode: 0, body: undefined as unknown };
  const response: ApiResponse = {
    setHeader(name, value) { result.headers.set(name, value); },
    status(code) { result.statusCode = code; return response; },
    json(body) { result.body = body; },
  };
  return { result, response };
}

function request(body: unknown, overrides: Partial<ApiRequest> = {}): ApiRequest {
  return {
    method: 'POST',
    headers: { origin: ORIGIN, 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.7' },
    body,
    ...overrides,
  };
}

function handlerWith(overrides: Parameters<typeof createIdeasHandler>[0] = {}) {
  return createIdeasHandler({
    aiConfig: CONFIG,
    knowledge: KNOWLEDGE,
    loadCandidates: async () => CANDIDATES,
    askModel: async () => modelOutput(),
    globalLimit: null,
    ...overrides,
  } as Parameters<typeof createIdeasHandler>[0]);
}

describe('POST /api/ideas', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('devolve três caminhos com SKU do catálogo e mínimo/prazo da ficha, nunca preço', async () => {
    vi.stubEnv('SITE_PUBLIC_ORIGIN', ORIGIN);
    const { result, response } = responseDouble();
    await handlerWith()(request(BODY), response);

    expect(result.statusCode).toBe(200);
    const body = result.body as { caminhos: Array<Record<string, unknown>>; faixas: Record<string, string>; semTexto: boolean };
    expect(body.caminhos).toHaveLength(3);
    expect(body.faixas).toEqual({ verba: 'R$ 2 mil a 10 mil', quantidade: '51 a 200 peças' });
    for (const path of body.caminhos) {
      expect(path.skus).toEqual(['CAN-MET-001', 'GAR-VID-002']);
      expect(path.tecnica).toEqual({ id: 'laser-gravacao-material', nome: 'Gravação a laser' });
      expect(path.minimoUnidades).toBe(25);
      expect(path.prazoDiasUteis).toEqual({ minimo: 5, maximo: 8 });
    }
    expect(JSON.stringify(body.caminhos)).not.toMatch(/R\$\s?\d/);
    expect(result.headers.get('Cache-Control')).toBe('no-store');
  });

  it('recusa texto curto com 422 e campo explícito', async () => {
    const { result, response } = responseDouble();
    await handlerWith()(request({ ...BODY, texto: 'oi' }), response);
    expect(result.statusCode).toBe(422);
    expect(result.body).toMatchObject({ error: 'validation_failed', fields: [{ field: 'texto' }] });
  });

  it('recusa faixa de verba inventada pelo navegador', async () => {
    const { result, response } = responseDouble();
    await handlerWith()(request({ ...BODY, verba: 'mil-reais' }), response);
    expect(result.statusCode).toBe(422);
    expect(result.body).toMatchObject({ fields: [{ field: 'verba' }] });
  });

  it('exige content-type JSON e origem autorizada', async () => {
    vi.stubEnv('SITE_PUBLIC_ORIGIN', ORIGIN);
    const first = responseDouble();
    await handlerWith()(request(BODY, { headers: { origin: ORIGIN, 'content-type': 'text/plain' } }), first.response);
    expect(first.result.statusCode).toBe(415);

    const second = responseDouble();
    await handlerWith()(request(BODY, { headers: { origin: 'https://outro.site', 'content-type': 'application/json' } }), second.response);
    expect(second.result.statusCode).toBe(403);
    expect(second.result.body).toMatchObject({ error: 'origin_not_allowed' });
  });

  it('só aceita POST', async () => {
    const { result, response } = responseDouble();
    await handlerWith()(request(BODY, { method: 'GET' }), response);
    expect(result.statusCode).toBe(405);
    expect(result.headers.get('Allow')).toBe('POST');
  });

  it('sem IA configurada responde 503 ai_unavailable', async () => {
    const { result, response } = responseDouble();
    await createIdeasHandler({ aiConfig: null, knowledge: KNOWLEDGE, loadCandidates: async () => CANDIDATES })(request(BODY), response);
    expect(result.statusCode).toBe(503);
    expect(result.body).toMatchObject({ error: 'ai_unavailable' });
  });

  it('limite por visitante devolve 429 sem chamar o modelo', async () => {
    const askModel = vi.fn();
    const { result, response } = responseDouble();
    await handlerWith({ rateLimit: { check: async () => ({ allowed: false, remaining: 0 }) }, askModel })(request(BODY), response);
    expect(result.statusCode).toBe(429);
    expect(result.body).toMatchObject({ error: 'rate_limited' });
    expect(askModel).not.toHaveBeenCalled();
  });

  it.each([
    ['on', 'o catálogo e o quiz de campanha continuam abertos.'],
    ['', 'o catálogo continua aberto.'],
  ])('teto global fechado responde que hoje acabou e só cita o quiz publicado (VITE_QUIZ_V2="%s")', async (flag, saidas) => {
    vi.stubEnv('VITE_QUIZ_V2', flag);
    const { result, response } = responseDouble();
    await handlerWith({ globalLimit: { check: async () => ({ allowed: false, remaining: 0 }) } })(request(BODY), response);
    expect(result.statusCode).toBe(429);
    expect(result.body).toMatchObject({ error: 'ideas_closed', message: `Hoje o limite de ideias acabou; amanhã volta. Enquanto isso, ${saidas}` });
  });

  it.each([['on', true], ['', false]])('o pedido ao modelo só sugere o quiz publicado (VITE_QUIZ_V2="%s")', async (flag, sugere) => {
    vi.stubEnv('VITE_QUIZ_V2', flag);
    const askModel = vi.fn(async (_input: { message: string }) => modelOutput());
    const { result, response } = responseDouble();
    await handlerWith({ askModel: askModel as unknown as IdeaDeps['askModel'] })(request(BODY), response);
    expect(result.statusCode).toBe(200);
    expect(askModel.mock.calls[0]?.[0].message.includes('sugere o quiz de campanha')).toBe(sugere);
  });

  it('teto na faixa de 80% avisa o time e ainda responde', async () => {
    const alertTeam = vi.fn(async () => true);
    const { result, response } = responseDouble();
    await handlerWith({ globalLimit: { check: async () => ({ allowed: true, remaining: 30 }) }, alertTeam })(request(BODY), response);
    expect(result.statusCode).toBe(200);
    expect(alertTeam).toHaveBeenCalledWith('ideas_global_budget_near_limit', { remaining: 30, limit: IDEA_GLOBAL_DAILY_LIMIT });
  });

  it('teto longe de 80% não incomoda o time', async () => {
    const alertTeam = vi.fn(async () => true);
    const { response } = responseDouble();
    await handlerWith({ globalLimit: { check: async () => ({ allowed: true, remaining: 150 }) }, alertTeam })(request(BODY), response);
    expect(alertTeam).not.toHaveBeenCalled();
  });

  it('catálogo sem produto para a faixa responde 404 honesto', async () => {
    const { result, response } = responseDouble();
    await handlerWith({ loadCandidates: async () => [] })(request(BODY), response);
    expect(result.statusCode).toBe(404);
    expect(result.body).toMatchObject({ error: 'no_candidates' });
  });

  it('provedor fora do ar responde 503, sem inventar caminho', async () => {
    const { result, response } = responseDouble();
    const askModel = vi.fn(async () => { throw new ApiError('proxy caiu', 503, 'ai_unavailable'); });
    await handlerWith({ askModel })(request(BODY), response);
    expect(result.statusCode).toBe(503);
    expect(result.body).toMatchObject({ error: 'ai_unavailable' });
    expect(JSON.stringify(result.body)).not.toContain('proxy caiu');
  });

  it('modelo devolvendo JSON inválido três vezes não vira sucesso', async () => {
    const { result, response } = responseDouble();
    const askModel = vi.fn(async () => { throw new ApiError('resposta fora do formato', 502, 'ai_invalid_reply'); });
    await handlerWith({ askModel })(request(BODY), response);
    expect(result.statusCode).toBe(503);
    expect(askModel).toHaveBeenCalledTimes(1);
  });

  it('resposta sem SKU válido cai para caminhos só com dados do código', async () => {
    const { result, response } = responseDouble();
    // Sem SKU do catálogo o código descarta a saída do modelo e monta o
    // caminho só com dados do catálogo; o tipo aqui é o do transporte falso.
    const askModel = vi.fn(async () => ({
      caminhos: modelOutput(3).caminhos.map((path) => ({ ...path, skus: ['SKU-INVENTADO-999'] })),
    })) as unknown as IdeaDeps['askModel'];
    await handlerWith({ askModel })(request(BODY), response);
    expect(result.statusCode).toBe(200);
    const body = result.body as { caminhos: Array<{ skus: string[] }>; semTexto: boolean };
    expect(body.semTexto).toBe(true);
    expect(body.caminhos.every((path) => path.skus.every((sku) => CANDIDATES.some((candidate) => candidate.sku === sku)))).toBe(true);
    expect(askModel).toHaveBeenCalledTimes(2);
  });
});

describe('ideaRequestSchema', () => {
  it('aplica padrões e limita o texto a 600 caracteres', () => {
    const parsed = ideaRequestSchema.parse({ texto: 'Campanha de fim de ano para o time todo.' });
    expect(parsed).toMatchObject({ verba: 'a-definir', quantidade: 'a-definir', publico: 'a-definir', origem: 'pagina' });
    expect(ideaRequestSchema.safeParse({ texto: 'a'.repeat(601) }).success).toBe(false);
  });

  it('teto diário por visitante é 10', () => {
    expect(IDEA_DAILY_LIMIT).toBe(10);
  });
});
