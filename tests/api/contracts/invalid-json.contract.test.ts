import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ApiRequest } from '../../../api/_lib/leadHandler.js';
import { configureLeadEnvironment, FROZEN_NOW, responseDouble } from './leadContractHarness.js';
import { POST_ENDPOINTS, postRequest, type PostEndpoint } from './postEndpoints.js';

/**
 * E-021: corpo que não é um objeto JSON nunca vira 500 nem chega ao banco.
 * Cada endpoint mantém o código de erro de forma que já publica; o status
 * declarado aqui é o contrato vigente (ver EXPECTED abaixo).
 */
const THROWING_BODY = Symbol('getter-que-lanca');

const BODIES: Array<[string, unknown]> = [
  // Na Vercel, `request.body` é um getter que lança quando o JSON não parseia.
  ['json inválido (getter da Vercel lança)', THROWING_BODY],
  ['json inválido em texto bruto', '{invalido'],
  ['corpo vazio', ''],
  ['corpo ausente', undefined],
  ['null', null],
  ['lista vazia', []],
];

/**
 * briefing-assets e customer-proposals tratam corpo malformado como pedido sem
 * o identificador e respondem 422 com o código do próprio endpoint; os demais
 * respondem 400. A divergência é declarada para que qualquer mudança apareça
 * aqui de propósito.
 */
const EXPECTED: Record<string, { status: number; error: string; field?: string }> = {
  'quote-requests': { status: 400, error: 'invalid_request' },
  'contact-requests': { status: 400, error: 'invalid_request' },
  'shared-selections': { status: 400, error: 'invalid_shared_selection' },
  // E-004: como estes dois tratam o corpo malformado como campo faltando, a
  // recusa é 422 e por isso leva `fields[]`, o mesmo formato dos demais 422.
  'briefing-assets': { status: 422, error: 'invalid_briefing_asset', field: 'assetId' },
  'customer-proposals': { status: 422, error: 'invalid_proposal', field: 'proposalId' },
};

function malformedRequest(target: PostEndpoint, body: unknown): ApiRequest {
  const request = postRequest(target, body === THROWING_BODY ? undefined : body);
  if (body !== THROWING_BODY) return request;
  return Object.defineProperty(request, 'body', {
    get() { throw new SyntaxError('Invalid JSON'); },
  });
}

describe('corpo malformado em todos os POST públicos (E-021)', () => {
  const fetchMock = vi.fn(async () => new Response('true', { status: 200 }));
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(FROZEN_NOW));
    configureLeadEnvironment();
    fetchMock.mockClear();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('declara a expectativa de todos os endpoints', () => {
    expect(Object.keys(EXPECTED).sort()).toEqual(POST_ENDPOINTS.map((item) => item.name).sort());
  });

  const cases = POST_ENDPOINTS.flatMap((target) => BODIES.map(([label, body]) => [target.name, label, target, body] as const));

  it.each(cases)('%s · %s', async (name, _label, target, body) => {
    const { result, response } = responseDouble();
    await target.handler(malformedRequest(target, body), response);
    const expected = EXPECTED[name]!;
    expect(result.statusCode).toBe(expected.status);
    expect(result.body).toEqual(expected.field
      ? {
        error: expected.error,
        message: expect.any(String),
        fields: [{ field: expected.field, code: expect.any(String), message: expect.any(String) }],
      }
      : { error: expected.error, message: expect.any(String) });
    expect(result.headers.get('Cache-Control')).toBe('no-store');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
