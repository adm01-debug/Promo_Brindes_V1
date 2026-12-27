import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const supabase = vi.hoisted(() => ({ rpc: vi.fn(), getSession: vi.fn() }));
vi.mock('./siteSupabase', () => ({ siteSupabase: { rpc: supabase.rpc, auth: { getSession: supabase.getSession } } }));

import { linkSelectionsToAccount, linkSelectionsToRequest } from './linkOwnership';
import { createPersistentSharedSelectionFromReferences } from './sharedSelection';
import { submitQuoteRequest } from './quoteRequest';

const TOKEN = '11111111-1111-4111-8111-111111111111';
const CHAVE = '22222222-2222-4222-8222-222222222222';
const PEDIDO = '33333333-3333-4333-8333-333333333333';
const guardado = [{ token: TOKEN, managementToken: CHAVE }];
const guardar = () => window.localStorage.setItem(`promo-brindes:shared-selection-management:${TOKEN}`, JSON.stringify({ managementToken: CHAVE, expiresAt: '2999-01-01T00:00:00.000Z' }));

describe('de quem é o link compartilhado', () => {
  beforeEach(() => {
    supabase.rpc.mockReset().mockReturnValue({ abortSignal: async () => ({ data: 1, error: null }) });
    supabase.getSession.mockReset().mockResolvedValue({ data: { session: { user: { id: 'u' } } } });
  });
  afterEach(() => { window.localStorage.clear(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it('sem link neste navegador, o envio do pedido não chama nada a mais', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await linkSelectionsToRequest(PEDIDO, 'envio-000001');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('o pedido aceito liga os links deste navegador, com a prova de posse', async () => {
    guardar();
    vi.stubEnv('VITE_QUOTE_REQUEST_ENDPOINT', '/api/quote-requests');
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ requestId: PEDIDO }), { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);
    await submitQuoteRequest({ clientRequestId: 'envio-000001' } as Parameters<typeof submitQuoteRequest>[0]);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(fetchMock.mock.calls[1]?.[0]).toBe('/api/shared-selections');
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual({ action: 'link-request', requestId: PEDIDO, clientRequestId: 'envio-000001', links: guardado });
  });

  it('falha de rede não aparece para quem enviou o pedido', async () => {
    guardar();
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline'); }));
    await expect(linkSelectionsToRequest(PEDIDO, 'envio-000001')).resolves.toBeUndefined();
  });

  it('na conta, liga pela sessão; sem sessão não fala com o banco', async () => {
    guardar();
    await linkSelectionsToAccount();
    expect(supabase.rpc).toHaveBeenCalledWith('link_my_shared_selections', { p_links: guardado });
    supabase.rpc.mockClear();
    supabase.getSession.mockResolvedValue({ data: { session: null } });
    await linkSelectionsToAccount();
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it('link criado com a conta aberta já nasce ligado; sem conta espera', async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ token: TOKEN, managementToken: CHAVE, expiresAt: '2999-01-01T00:00:00.000Z' }), { status: 201 })));
    await createPersistentSharedSelectionFromReferences([{ id: PEDIDO, q: 1 }]);
    await new Promise((resolve) => { setTimeout(resolve, 20); });
    expect(supabase.rpc).not.toHaveBeenCalled();
    window.localStorage.clear();
    window.localStorage.setItem('promo-brindes-customer-session', '{}');
    await createPersistentSharedSelectionFromReferences([{ id: PEDIDO, q: 1 }]);
    await vi.waitFor(() => expect(supabase.rpc).toHaveBeenCalledWith('link_my_shared_selections', { p_links: guardado }));
  });
});
