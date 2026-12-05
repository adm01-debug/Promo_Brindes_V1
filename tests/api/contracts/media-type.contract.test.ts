import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureLeadEnvironment, FROZEN_NOW, responseDouble } from './leadContractHarness.js';
import { POST_ENDPOINTS, postRequest } from './postEndpoints.js';

/**
 * E-023: todo POST público responde 415 `unsupported_media_type`, com a mesma
 * mensagem, a qualquer content-type que não seja application/json, antes de
 * ler o corpo ou consultar o banco.
 */
const UNSUPPORTED: Array<[string, string | undefined]> = [
  ['text/plain', 'text/plain'],
  ['formulário urlencoded', 'application/x-www-form-urlencoded'],
  ['multipart', 'multipart/form-data; boundary=x'],
  ['sufixo forjado', 'application/json-evil'],
  ['content-type ausente', undefined],
];

const UNSUPPORTED_BODY = { error: 'unsupported_media_type', message: 'Envie o conteúdo como application/json.' };

describe('content-type incompatível em todos os POST públicos (E-023)', () => {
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

  const cases = POST_ENDPOINTS.flatMap((target) => UNSUPPORTED.map(([label, contentType]) => [target.name, label, target, contentType] as const));

  it.each(cases)('%s · %s → 415', async (_name, _label, target, contentType) => {
    const request = postRequest(target, target.body());
    if (contentType === undefined) delete request.headers['content-type'];
    else request.headers['content-type'] = contentType;
    const { result, response } = responseDouble();
    await target.handler(request, response);
    expect(result.statusCode).toBe(415);
    expect(result.body).toEqual(UNSUPPORTED_BODY);
    expect(result.headers.get('Cache-Control')).toBe('no-store');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(POST_ENDPOINTS.map((target) => [target.name, target] as const))('%s aceita application/json com charset e em maiúsculas', async (_name, target) => {
    for (const contentType of ['application/json; charset=utf-8', 'Application/JSON']) {
      const request = postRequest(target, target.body(), { 'content-type': contentType });
      const { result, response } = responseDouble();
      await target.handler(request, response);
      expect(result.statusCode).not.toBe(415);
    }
  });
});
