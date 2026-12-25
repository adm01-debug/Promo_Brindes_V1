import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ApiRequest } from '../../../api/_lib/apiTypes.js';
import approvalTokenHandler from '../../../api/approval-token.js';
import campaignTokenHandler from '../../../api/campaign-token.js';
import { configureLeadEnvironment, leadRequest, responseDouble } from './leadContractHarness.js';

/**
 * Contrato de servidor dos dois POST que assinam token: `api/campaign-token.ts`
 * (link do Modo escolha, Z-093) e `api/approval-token.ts` (capa da página de
 * aprovação, Z-206). Nenhum dos dois tinha teste de servidor até aqui, embora
 * sejam públicos e acabem de ganhar schema Zod (E-009).
 *
 * O arquivo garante quatro coisas, para cada um dos dois endpoints:
 * 1. corpo válido assina e responde 201 com **exatamente** `{ token }`
 *    (campanha também com `path`) — nada de eco do corpo nem do segredo;
 * 2. campo com tipo errado recusa com 422 `validation_failed` e `fields[]` no
 *    formato único do envelope (`api/_lib/apiError.ts`), em vez de 201 com um
 *    link mudo, que era o comportamento anterior ao schema;
 * 3. método, `content-type`, origem e tamanho do corpo barram antes da
 *    assinatura, cada um com o seu status;
 * 4. toda resposta, sucesso ou recusa, sai com `Cache-Control: no-store`.
 *
 * Os dois handlers são gêmeos de propósito: a matriz roda igual nos dois e só
 * o limite de corpo e o corpo do 201 divergem.
 */

/** Sem `CAMPAIGN_SHARE_SECRET` o segredo cai no derivado; aqui ele é explícito. */
const SHARE_SECRET = 'segredo-de-testes-do-token-compartilhado';

const HANDLERS = {
  'approval-token': approvalTokenHandler,
  'campaign-token': campaignTokenHandler,
} as const;

type EndpointName = keyof typeof HANDLERS;

const ENDPOINTS = Object.keys(HANDLERS) as EndpointName[];

/** Limite de corpo de cada handler (`MAX_BODY_BYTES`), em bytes. */
const MAX_BODY_BYTES: Record<EndpointName, number> = {
  'approval-token': 4 * 1024,
  'campaign-token': 8 * 1024,
};

/** E-004: um campo recusado no formato único `{field, code, message}`. */
const field = (name: string, code: string) => ({ field: name, code, message: expect.any(String) as unknown as string });

/** Corpo válido com todos os campos opcionais do schema de cada endpoint. */
const FULL_BODY: Record<EndpointName, Record<string, unknown>> = {
  'approval-token': {
    n: 'Kit de boas-vindas',
    r: ['Onboarding', 'Colaboradores'],
    s: 'Uma caixa que chega antes do primeiro dia.',
    k: ['MO-42', 'CA-7'],
    d: '2027-03-01',
    e: ['Cabe o caderno', 'Sai com a marca'],
    a: 'Ana',
    v: 2,
  },
  'campaign-token': {
    n: 'Kit de boas-vindas',
    r: ['Onboarding', 'Colaboradores'],
    s: 'Uma caixa que chega antes do primeiro dia.',
    k: ['MO-42', 'CA-7'],
    d: '2027-03-01',
    e: ['Cabe o caderno', 'Sai com a marca'],
    m: 'Empresa Exemplo',
    c: '#00aa66',
    t: 1_767_225_600,
  },
};

async function call(name: EndpointName, request: ApiRequest) {
  const { result, response } = responseDouble();
  await HANDLERS[name](request, response);
  return result;
}

/** Corpo do 201 de cada endpoint, conferido inteiro. */
function expectCreated(name: EndpointName, body: unknown) {
  const payload = body as { token?: unknown; path?: unknown };
  expect(typeof payload.token).toBe('string');
  expect(payload.token as string).toMatch(/^[\w-]+\.[\w-]+$/);
  if (name === 'campaign-token') {
    expect(payload).toEqual({ token: payload.token, path: `/campanha/${String(payload.token)}` });
    return;
  }
  expect(payload).toEqual({ token: payload.token });
}

type BodyCase = [endpoint: EndpointName, label: string, body: unknown, status: number, error: string | null, extra?: Record<string, unknown>];

const BODY_CASES: BodyCase[] = ENDPOINTS.flatMap((name): BodyCase[] => [
  [name, 'corpo mínimo só com o nome', { n: 'Kit de boas-vindas' }, 201, null],
  [name, 'corpo com todos os opcionais', FULL_BODY[name], 201, null],
  [name, 'n ausente', {}, 422, 'validation_failed', { fields: [field('n', 'required')] }],
  [name, 'n número', { n: 42 }, 422, 'validation_failed', { fields: [field('n', 'invalid_type')] }],
  [name, 'n string vazia', { n: '' }, 422, 'validation_failed', { fields: [field('n', 'empty')] }],
  [name, 'r com tipo errado', { n: 'Kit', r: 'x' }, 422, 'validation_failed', { fields: [field('r', 'invalid_type')] }],
  [name, 'item de k com tipo errado', { n: 'Kit', k: [1] }, 422, 'validation_failed', { fields: [field('k[0]', 'invalid_type')] }],
  [
    name,
    `corpo acima de ${MAX_BODY_BYTES[name] / 1024} KiB`,
    { n: 'Kit', padding: 'x'.repeat(MAX_BODY_BYTES[name]) },
    413,
    'payload_too_large',
  ],
  // Contrato vigente: corpo `null` vira a string `"null"` no `JSON.stringify`,
  // então passa pelo limite de tamanho e é o schema quem recusa — 422 com
  // `fields: [{ field: 'n', code: 'empty' }]`, pelo `fallbackField` do issue de
  // raiz (api/_lib/schemas/zodFields.ts), e não o 400 `invalid_*` do handler.
  [name, 'corpo null', null, 422, 'validation_failed', { fields: [field('n', 'empty')] }],
]);

type TransportCase = [endpoint: EndpointName, label: string, overrides: { method?: string; headers?: Record<string, string> }, status: number, error: string];

const TRANSPORT_CASES: TransportCase[] = ENDPOINTS.flatMap((name): TransportCase[] => [
  [name, 'método GET', { method: 'GET' }, 405, 'method_not_allowed'],
  [name, 'content-type text/plain', { headers: { 'content-type': 'text/plain' } }, 415, 'unsupported_media_type'],
  [name, 'origem não autorizada', { headers: { origin: 'https://evil.test' } }, 403, 'origin_not_allowed'],
]);

describe('contrato dos POST que assinam token (approval-token e campaign-token)', () => {
  beforeEach(() => {
    configureLeadEnvironment();
    vi.stubEnv('CAMPAIGN_SHARE_SECRET', SHARE_SECRET);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it.each(BODY_CASES)('%s · %s', async (name, _label, body, status, error, extra) => {
    const result = await call(name, leadRequest(body));
    expect(result.statusCode).toBe(status);
    expect(result.headers.get('Cache-Control')).toBe('no-store');
    if (error === null) {
      expectCreated(name, result.body);
      return;
    }
    expect(result.body).toEqual({ error, message: expect.any(String), ...extra });
  });

  it('o limite de corpo é de cada endpoint: 5 KiB passa na campanha e é recusado na capa', async () => {
    const body = { n: 'Kit de boas-vindas', s: 'x'.repeat(5 * 1024) };
    const capa = await call('approval-token', leadRequest(body));
    expect(capa.statusCode).toBe(413);
    expect(capa.body).toEqual({ error: 'payload_too_large', message: expect.any(String) });
    const campanha = await call('campaign-token', leadRequest(body));
    expect(campanha.statusCode).toBe(201);
    expectCreated('campaign-token', campanha.body);
  });

  it.each(TRANSPORT_CASES)('%s · %s', async (name, _label, overrides, status, error) => {
    const request = leadRequest({ n: 'Kit de boas-vindas' }, overrides.headers);
    if (overrides.method) request.method = overrides.method;
    const result = await call(name, request);
    expect(result.statusCode).toBe(status);
    expect(result.headers.get('Cache-Control')).toBe('no-store');
    expect(result.body).toEqual({ error, message: expect.any(String) });
    // Só o 405 anuncia o método aceito; as demais recusas não mandam `Allow`.
    expect(result.headers.get('Allow')).toBe(status === 405 ? 'POST' : undefined);
  });
});
