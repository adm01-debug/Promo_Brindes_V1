import { afterEach, describe, expect, it, vi } from 'vitest';
import { CATALOG_REQUEST_TIMEOUT_MS, fetchRestResponse, parseContentRange } from './catalogTransport';

// Bloco E-176: o transporte e o unico dono do fetch do catalogo.
describe('catalogTransport (E-176)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('expoe o timeout do catalogo em 12s', () => {
    expect(CATALOG_REQUEST_TIMEOUT_MS).toBe(12_000);
  });

  it('parseContentRange extrai o total e cai no fallback', () => {
    expect(parseContentRange('0-49/321', 0)).toBe(321);
    expect(parseContentRange(null, 7)).toBe(7);
  });

  it('repete uma vez quando o status e retentavel', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockResolvedValueOnce(new Response('[]', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const response = await fetchRestResponse('https://example.test/rest/v1/site_products');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(response.status).toBe(200);
  });

  it('nao repete erro de cliente', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('', { status: 400 }));
    vi.stubGlobal('fetch', fetchMock);
    const response = await fetchRestResponse('https://example.test/rest/v1/site_products');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(400);
  });
});
