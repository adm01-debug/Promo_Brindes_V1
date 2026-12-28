/**
 * Contrato de validação dos quatro POST de IA/consulta (E-004)
 *
 * `api/cnpj.ts`, `api/ideas.ts`, `api/kit-ai.ts` e `api/search-intent.ts` ficam
 * fora de `tests/api/contracts/postEndpoints.ts` porque cada um precisa de
 * dependência injetada para não tocar rede. Cada um já tem suíte própria de
 * comportamento; este arquivo garante só uma coisa, que antes divergia rota a
 * rota: **a forma da recusa de contrato**.
 *
 * O que fica provado aqui:
 *
 * - Campo ausente, campo com tipo errado e campo vazio saem no mesmo envelope
 *   `{ error, message, fields: [{ field, code, message }] }` de
 *   `api/_lib/apiError.ts`, com o código certo do enum `FieldIssueCode` e
 *   **nada mais** no corpo (por isso `toEqual`, nunca `toMatchObject`).
 * - A recusa não chama o modelo, o catálogo nem a rede: os dublês de
 *   `askModel`/`lookup`/`loadCandidates`/`loadCategories` e o `fetch` global
 *   estouram se forem chamados, e o teste ainda exige que não tenham sido.
 * - `Cache-Control: no-store` em todas as respostas, recusa ou não.
 *
 * Três contratos vigentes que divergem do esperado "campo vazio = `empty`" e
 * ficam declarados de propósito, para que mudá-los seja decisão explícita:
 *
 * 1. `cnpj` com `''` sai `invalid_format`, não `empty`: `cnpjRequestSchema` é
 *    `z.string().trim()` sem `min`, então `''` passa pelo schema e quem recusa é
 *    `isValidCnpj` (api/cnpj.ts:163). O `empty` do schema só aparece com `null`.
 * 2. `kit-ai` nomeia `mode` pelo `fallbackField` de `fieldsFromZodError`, porque
 *    o issue do discriminador não tem caminho; `mode` ausente sai `required` e
 *    `mode` desconhecido ou de outro tipo sai `invalid_value` (os dois são o
 *    mesmo issue do Zod sobre a união discriminada).
 * 3. `search-intent` **não** devolve 422: corpo fora do contrato responde 200
 *    com o plano do dicionário (`api/_lib/schemas/searchIntentRequest.ts`),
 *    porque a busca por palavra tem de seguir funcionando sem IA.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCnpjHandler } from '../../../api/cnpj.js';
import { createIdeasHandler } from '../../../api/ideas.js';
import { createKitAiHandler } from '../../../api/kit-ai.js';
import { createSearchIntentHandler, planFromRequest } from '../../../api/search-intent.js';
import type { ApiRequest, ApiResponse } from '../../../api/_lib/apiTypes.js';
import type { FieldIssue, FieldIssueCode } from '../../../api/_lib/apiError.js';
import { configureLeadEnvironment, leadRequest, responseDouble } from './leadContractHarness.js';

type EndpointName = 'cnpj' | 'ideas' | 'kit-ai' | 'search-intent';
type ContractCase = [endpoint: EndpointName, label: string, body: unknown, status: number, expected: unknown];

/** Um campo recusado; o texto é tradução, não contrato (E-004). */
const field = (name: string, code: FieldIssueCode): FieldIssue => ({
  field: name,
  code,
  message: expect.any(String) as unknown as string,
});

/** Envelope 422 completo: `error`, `message` e `fields[]`, sem mais nada. */
const refused = (...fields: FieldIssue[]) => ({
  error: 'validation_failed',
  message: expect.any(String) as unknown as string,
  fields,
});

/** Resposta do `search-intent` quando só o dicionário respondeu. */
const DICTIONARY_PLAN = { groups: [], inScope: true, source: 'fallback', rejected: [] };

/** Texto que passa no `min(12)` dos schemas de `ideas` e `kit-ai`. */
const ENOUGH_TEXT = 'Quero um kit de boas-vindas para o time novo.';

const CASES: ContractCase[] = [
  // api/cnpj.ts:160 — antes esta recusa saía 422 sem `fields[]`.
  ['cnpj', 'cnpj ausente', {}, 422, refused(field('cnpj', 'required'))],
  ['cnpj', 'cnpj número', { cnpj: 42 }, 422, refused(field('cnpj', 'invalid_type'))],
  ['cnpj', 'cnpj nulo é vazio', { cnpj: null }, 422, refused(field('cnpj', 'empty'))],
  // Contrato vigente 1: `''` e `'   '` passam pelo schema e morrem no dígito verificador.
  ['cnpj', 'cnpj vazio vira formato inválido', { cnpj: '' }, 422, refused(field('cnpj', 'invalid_format'))],
  ['cnpj', 'cnpj só com espaços', { cnpj: '   ' }, 422, refused(field('cnpj', 'invalid_format'))],

  // api/ideas.ts:51 — antes todo campo saía com code `invalid_value`.
  ['ideas', 'texto ausente', {}, 422, refused(field('texto', 'required'))],
  ['ideas', 'texto número', { texto: 42 }, 422, refused(field('texto', 'invalid_type'))],
  ['ideas', 'texto vazio', { texto: '' }, 422, refused(field('texto', 'empty'))],
  ['ideas', 'texto curto demais', { texto: 'poucas' }, 422, refused(field('texto', 'out_of_range'))],
  ['ideas', 'faixa fora da lista', { texto: ENOUGH_TEXT, verba: 'enorme' }, 422, refused(field('verba', 'invalid_value'))],
  ['ideas', 'prazo número', { texto: ENOUGH_TEXT, prazo: 42 }, 422, refused(field('prazo', 'invalid_value'))],
  // Três campos errados saem juntos, na ordem do schema, cada um com o seu código.
  [
    'ideas',
    'três campos errados de uma vez',
    { texto: '', verba: 'enorme', publico: 7 },
    422,
    refused(field('texto', 'empty'), field('verba', 'invalid_value'), field('publico', 'invalid_value')),
  ],

  // api/kit-ai.ts:49 — antes saía 400 `invalid_request` com só a primeira mensagem.
  ['kit-ai', 'mode ausente', {}, 422, refused(field('mode', 'required'))],
  ['kit-ai', 'mode desconhecido', { mode: 'orcamento', texto: ENOUGH_TEXT }, 422, refused(field('mode', 'invalid_value'))],
  ['kit-ai', 'mode número', { mode: 7 }, 422, refused(field('mode', 'invalid_value'))],
  ['kit-ai', 'kit sem texto', { mode: 'kit' }, 422, refused(field('texto', 'required'))],
  ['kit-ai', 'kit com texto número', { mode: 'kit', texto: 42 }, 422, refused(field('texto', 'invalid_type'))],
  ['kit-ai', 'kit com texto vazio', { mode: 'kit', texto: '' }, 422, refused(field('texto', 'empty'))],
  ['kit-ai', 'identity sem nome', { mode: 'identity' }, 422, refused(field('nome', 'required'))],
  ['kit-ai', 'identity com nome número', { mode: 'identity', nome: 42 }, 422, refused(field('nome', 'invalid_type'))],
  ['kit-ai', 'identity com nome vazio', { mode: 'identity', nome: '' }, 422, refused(field('nome', 'empty'))],

  // Contrato vigente 3: corpo fora do contrato responde 200, não 422.
  ['search-intent', 'query ausente', {}, 200, DICTIONARY_PLAN],
  ['search-intent', 'query número', { query: 42 }, 200, DICTIONARY_PLAN],
  ['search-intent', 'query vazia', { query: '' }, 200, DICTIONARY_PLAN],
  ['search-intent', 'knownGroups com tipo errado', { query: 'mochila ecologica para equipe', knownGroups: 'não é lista' }, 200, DICTIONARY_PLAN],
];

/** Dublê que estoura se a recusa de contrato chegar nele. */
function forbidden(what: string) {
  return vi.fn(async (): Promise<never> => {
    throw new Error(`${what} não pode ser chamado numa recusa de contrato`);
  });
}

type Handler = (request: ApiRequest, response: ApiResponse) => Promise<void>;

/** Limitador sempre liberado: o limite de uso não é o assunto deste arquivo. */
const openLimiter = { check: async () => ({ allowed: true, remaining: 9 }) };

/**
 * Os quatro handlers com tudo que fala com fora trocado por dublê. `aiConfig`
 * nulo e `rateLimit`/`globalLimit` injetados garantem que nenhum caminho
 * posterior à validação precise de ambiente ou de banco.
 */
function buildEndpoints() {
  const askModel = forbidden('o modelo');
  const lookup = forbidden('a consulta de CNPJ');
  const loadCandidates = forbidden('o catálogo de ideias');
  const loadCategories = forbidden('o catálogo de categorias');
  const handlers: Record<EndpointName, Handler> = {
    cnpj: createCnpjHandler({ lookup, rateLimit: null }),
    ideas: createIdeasHandler({ askModel, loadCandidates, knowledge: [], aiConfig: null, rateLimit: openLimiter, globalLimit: null }),
    'kit-ai': createKitAiHandler({ askModel, loadCategories, aiConfig: null, rateLimit: openLimiter, globalLimit: null }),
    'search-intent': createSearchIntentHandler({ askModel, aiConfig: null, rateLimit: openLimiter, siteLimit: null }),
  };
  return { handlers, spies: [askModel, lookup, loadCandidates, loadCategories] };
}

describe('contrato de validação dos POST de IA e consulta (E-004)', () => {
  let fetchSpy: ReturnType<typeof forbidden>;

  beforeEach(() => {
    configureLeadEnvironment();
    // Nenhuma recusa de contrato pode alcançar rede ou banco.
    fetchSpy = forbidden('o fetch');
    vi.stubGlobal('fetch', fetchSpy);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('cobre os quatro POST de IA/consulta que ficam fora de postEndpoints.ts', () => {
    expect([...new Set(CASES.map(([name]) => name))].sort()).toEqual(['cnpj', 'ideas', 'kit-ai', 'search-intent']);
  });

  it.each(CASES)('%s · %s', async (name, _label, body, status, expected) => {
    const { handlers, spies } = buildEndpoints();
    const { result, response } = responseDouble();
    await handlers[name](leadRequest(body), response);
    expect(result.statusCode).toBe(status);
    expect(result.headers.get('Cache-Control')).toBe('no-store');
    expect(result.body).toEqual(expected);
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('search-intent degrada knownGroups de tipo errado para lista vazia, sem descartar a query', () => {
    // A prova de que o 200 acima é degradação e não recusa: o plano existe, com
    // os grupos zerados por `.catch([])` e a query ainda normalizada.
    expect(planFromRequest({ query: 'mochila ecologica para equipe', knownGroups: 'não é lista' })).toEqual({
      query: 'mochila ecologica para equipe',
      plan: { groups: [], unknown: ['mochila', 'ecologica'] },
    });
  });
});
