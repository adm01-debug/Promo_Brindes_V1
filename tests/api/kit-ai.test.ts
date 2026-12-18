/**
 * Z-177/Z-178 · Testes da sugestão de kit
 *
 * O modelo é trocado por `askModel`; as categorias, por `loadCategories`.
 * Nenhum teste chama rede. O que se verifica é o que a spec da Z-177 exige:
 * saída só com o que existe no site, nunca preço ou prazo, limite de uso e
 * caminho honesto quando o modelo falha.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { createKitAiHandler, KIT_AI_DAILY_LIMIT, kitAiRequestSchema, type KitAiDeps } from '../../api/kit-ai.js';
import type { ApiRequest, ApiResponse } from '../../api/_lib/apiTypes.js';
import { applyKitIdentitySuggestion, applyKitSuggestion, sanitizeJustification } from '../../shared/kitAi.js';
import { kitAiBoxes, kitAiTemplates } from '../../shared/kitAiCatalog.js';

const ORIGIN = 'https://promo-brindes-v1.vercel.app';

const CONFIG = {
  url: 'https://fatorx.test',
  apiKey: 'chave-teste',
  agents: { ideias: 'agente-ideias', kit: 'agente-kit', copy: 'agente-copy' },
} as const;

const TEMPLATES = kitAiTemplates.map((template) => ({
  id: template.id,
  name: template.name,
  occasion: template.occasion,
  slots: template.slots.map((slot) => slot.label),
  suggests: template.suggests,
}));

const BOXES = kitAiBoxes.map((box) => ({ id: box.id, name: box.name }));
const CATEGORIES = ['Canecas', 'Garrafas', 'Cadernos', 'Canetas', 'Mochilas', 'Doces'];

function mockResponse() {
  const response = {
    statusCode: 0,
    body: undefined as unknown,
    headers: {} as Record<string, string>,
    setHeader(name: string, value: string) { this.headers[name] = value; },
    status(code: number) { this.statusCode = code; return this; },
    json(body: unknown) { this.body = body; return this; },
  };
  return response as unknown as ApiResponse & { statusCode: number; body: unknown; headers: Record<string, string> };
}

function makeRequest(body: unknown): ApiRequest {
  // Mesma origem autorizada que os testes das outras rotas públicas usam.
  vi.stubEnv('SITE_PUBLIC_ORIGIN', ORIGIN);
  return { method: 'POST', headers: { origin: ORIGIN, 'x-forwarded-for': '203.0.113.9' }, body } as unknown as ApiRequest;
}

function okLimiter() {
  return { check: vi.fn(async () => ({ allowed: true, remaining: 10 })) };
}

function deps(overrides: Partial<KitAiDeps> = {}): KitAiDeps {
  return {
    aiConfig: CONFIG,
    rateLimit: okLimiter(),
    globalLimit: null,
    loadCategories: async () => CATEGORIES,
    askModel: async () => ({ kitType: 'experiencia' }),
    ...overrides,
  };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('kitAiRequestSchema', () => {
  it('recusa frase curta e nome longo', () => {
    expect(kitAiRequestSchema.safeParse({ mode: 'kit', texto: 'curto' }).success).toBe(false);
    expect(kitAiRequestSchema.safeParse({ mode: 'identity', nome: 'x'.repeat(41) }).success).toBe(false);
  });

  it('aceita os dois modos dentro dos tetos', () => {
    expect(kitAiRequestSchema.safeParse({ mode: 'kit', texto: 'Kit de boas-vindas para o time novo' }).success).toBe(true);
    expect(kitAiRequestSchema.safeParse({ mode: 'identity', nome: 'Boas-vindas' }).success).toBe(true);
  });
});

describe('applyKitSuggestion (Z-177)', () => {
  it('aceita estrutura, categorias e caixa que existem', () => {
    const result = applyKitSuggestion(
      { kitType: 'experiencia', categorias: ['Canecas', 'Garrafas'], caixa: 'padrao', justificativa: 'Trio que combina com evento.' },
      { text: 'kit de evento para o time', templates: TEMPLATES, boxes: BOXES, allowedCategories: CATEGORIES },
    );
    expect(result.templateId).toBe('experiencia');
    expect(result.categorias).toEqual(['Canecas', 'Garrafas']);
    expect(result.caixa).toBe('padrao');
    expect(result.source).toBe('model');
    expect(result.rejected).toEqual([]);
  });

  it('descarta categoria inventada e caixa inexistente', () => {
    const result = applyKitSuggestion(
      { kitType: 'essencial', categorias: ['Jatinhos', 'Canecas'], caixa: 'caixa-de-luxo' },
      { text: 'kit simples', templates: TEMPLATES, boxes: BOXES, allowedCategories: CATEGORIES },
    );
    expect(result.categorias).toEqual(['Canecas']);
    expect(result.caixa).toBeNull();
    expect(result.rejected).toContain('categoria:Jatinhos');
    expect(result.rejected).toContain('caixa:caixa-de-luxo');
  });

  it('nunca deixa passar preço nem prazo na justificativa', () => {
    const result = applyKitSuggestion(
      { kitType: 'essencial', justificativa: 'Sai por R$ 39,90 e entrega em 7 dias úteis.' },
      { text: 'kit barato', templates: TEMPLATES, boxes: BOXES, allowedCategories: CATEGORIES },
    );
    expect(result.justificativa).not.toMatch(/R\$|39,90|7 dias/i);
  });

  it('sem nada válido, devolve fallback em vez de sugestão vazia afirmada', () => {
    const result = applyKitSuggestion(
      { kitType: 'inexistente', categorias: ['Nada'] },
      { text: 'zzz qqq', templates: TEMPLATES, boxes: BOXES, allowedCategories: CATEGORIES },
    );
    expect(result.templateId).toBeNull();
    expect(result.source).toBe('fallback');
  });

  it('aproxima a estrutura pela frase quando o modelo inventa o nome', () => {
    const result = applyKitSuggestion(
      { kitType: 'kit de fim de ano' },
      { text: 'quero um kit de fim de ano para clientes', templates: TEMPLATES, boxes: BOXES, allowedCategories: CATEGORIES },
    );
    expect(result.templateId).toBe('completo');
  });
});

describe('sanitizeJustification', () => {
  it('remove moeda, prazo e rótulo de preço', () => {
    expect(sanitizeJustification('Preço: 120,00 — chega em 10 dias.')).not.toMatch(/120|10 dias/i);
    expect(sanitizeJustification('Combina com\no evento')).toBe('Combina com o evento');
  });
});

describe('applyKitIdentitySuggestion (Z-178)', () => {
  it('aceita cor e ícone da lista e nome dentro do teto', () => {
    const result = applyKitIdentitySuggestion({ nome: 'Boas-vindas 2027', cor: 'Turquesa', icone: 'gift' });
    expect(result).toMatchObject({ nome: 'Boas-vindas 2027', cor: 'turquesa', icone: 'Gift', source: 'model' });
  });

  it('descarta cor fora da lista e nome negativo ou longo', () => {
    const result = applyKitIdentitySuggestion({ nome: 'Kit horrível', cor: '#ff00aa', icone: 'Skull' });
    expect(result.nome).toBeNull();
    expect(result.cor).toBeNull();
    expect(result.icone).toBeNull();
    expect(result.source).toBe('fallback');
  });
});

describe('createKitAiHandler', () => {
  it('recusa método e origem fora do site', async () => {
    const handler = createKitAiHandler(deps());
    const wrongMethod = mockResponse();
    await handler({ method: 'GET', headers: {} } as unknown as ApiRequest, wrongMethod);
    expect(wrongMethod.statusCode).toBe(405);

    const wrongOrigin = mockResponse();
    vi.stubEnv('SITE_PUBLIC_ORIGIN', ORIGIN);
    await handler({ method: 'POST', headers: { origin: 'https://outro.test' }, body: {} } as unknown as ApiRequest, wrongOrigin);
    expect(wrongOrigin.statusCode).toBe(403);
  });

  it('devolve a sugestão filtrada no modo kit', async () => {
    const handler = createKitAiHandler(deps());
    const response = mockResponse();
    await handler(makeRequest({ mode: 'kit', texto: 'Kit de evento para o time de vendas' }), response);
    expect(response.statusCode).toBe(200);
    expect(response.body).toMatchObject({ mode: 'kit', templateId: 'experiencia', source: 'model' });
  });

  it('devolve fallback quando a IA não está configurada', async () => {
    vi.stubEnv('FATORX_API_KEY', '');
    vi.stubEnv('FATORX_URL', '');
    vi.stubEnv('FATORX_AGENT_KIT', '');
    vi.stubEnv('FATORX_AGENT_IDEIAS', '');
    vi.stubEnv('FATORX_AGENT_COPY', '');
    const askModel = vi.fn();
    const handler = createKitAiHandler(deps({ aiConfig: undefined, askModel }));
    const response = mockResponse();
    await handler(makeRequest({ mode: 'kit', texto: 'Kit de evento para o time novo' }), response);
    expect(response.statusCode).toBe(200);
    expect(response.body).toMatchObject({ mode: 'kit', source: 'fallback' });
    expect(askModel).not.toHaveBeenCalled();
  });

  it('não chama o modelo quando o limite diário fechou', async () => {
    const askModel = vi.fn();
    const handler = createKitAiHandler(deps({
      askModel,
      rateLimit: { check: async () => ({ allowed: false, remaining: 0 }) },
    }));
    const response = mockResponse();
    await handler(makeRequest({ mode: 'kit', texto: 'Kit de evento para o time novo' }), response);
    expect(response.statusCode).toBe(200);
    expect(response.body).toMatchObject({ source: 'fallback' });
    expect(askModel).not.toHaveBeenCalled();
  });

  it('fallback honesto quando o modelo falha', async () => {
    const handler = createKitAiHandler(deps({ askModel: async () => { throw new Error('timeout'); } }));
    const response = mockResponse();
    await handler(makeRequest({ mode: 'identity', nome: 'Boas-vindas' }), response);
    expect(response.statusCode).toBe(200);
    expect(response.body).toMatchObject({ mode: 'identity', source: 'fallback' });
  });

  it('não registra o texto da pessoa no log', async () => {
    const logSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const handler = createKitAiHandler(deps({ askModel: async () => { throw new Error('x'); } }));
    const segredo = 'Frase confidencial do cliente sobre a festa da firma';
    await handler(makeRequest({ mode: 'kit', texto: segredo }), mockResponse());
    const logged = logSpy.mock.calls.map((call) => JSON.stringify(call)).join(' ');
    expect(logged).not.toContain('confidencial');
  });

  it('expoe o limite diario da spec', () => {
    expect(KIT_AI_DAILY_LIMIT).toBe(12);
  });
});
