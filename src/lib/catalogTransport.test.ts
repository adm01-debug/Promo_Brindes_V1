import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

// E-169/Z-ORFAOS: o host da chamada REST do catalogo e o projeto canonico, nao o
// projeto isolado do site. Enquanto este modulo lia `VITE_SITE_SUPABASE_URL`, a
// listagem e a ficha iam para o projeto isolado, que nao tem as views do
// catalogo, e voltavam 401 com o visitante vendo catalogo vazio.
describe('catalogTransport: host do catalogo', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllEnvs();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  async function urlDaConsulta(): Promise<string> {
    const fetchMock = vi.fn().mockResolvedValue(new Response('[]', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const { rest } = await import('./catalogTransport');
    await rest('v_site_products_public', new URLSearchParams({ select: 'id' }));
    return String(fetchMock.mock.calls[0]?.[0]);
  }

  it('consulta o projeto canonico mesmo com o projeto isolado configurado', async () => {
    vi.stubEnv('VITE_SITE_SUPABASE_URL', 'https://xlzmclcjdncjfdrjxclt.supabase.co');
    vi.stubEnv('VITE_SUPABASE_URL', 'https://doufsxqlfjyuvxuezpln.supabase.co');
    expect(await urlDaConsulta()).toContain('https://doufsxqlfjyuvxuezpln.supabase.co/rest/v1/v_site_products_public');
  });

  it('recua para o canonico quando a origem do catalogo nao esta configurada', async () => {
    vi.stubEnv('VITE_SITE_SUPABASE_URL', 'https://xlzmclcjdncjfdrjxclt.supabase.co');
    vi.stubEnv('VITE_SUPABASE_URL', '');
    expect(await urlDaConsulta()).toContain('https://doufsxqlfjyuvxuezpln.supabase.co/rest/v1/');
  });
});
