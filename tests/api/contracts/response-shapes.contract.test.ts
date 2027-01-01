import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureLeadEnvironment, FROZEN_NOW, mutate, quotePayload, responseDouble } from './leadContractHarness.js';
import { ASSET_ID, endpoint, MANAGEMENT_TOKEN, POST_ENDPOINTS, postRequest, PROPOSAL_ID, SELECTION_ITEM, SELECTION_TOKEN } from './postEndpoints.js';

/**
 * E-032: shape golden das respostas de sucesso e de erro de cada POST público.
 * `toEqual` estrito de propósito: campo novo, removido ou renomeado quebra este
 * teste e obriga a atualizar o contrato publicado para o front na mesma PR.
 */
const REQUEST_ID = '99999999-9999-4999-8999-999999999999';
const EXPIRES_AT = '2026-10-08T12:00:00.000Z';
const VERIFIED_AT = '2026-09-08T11:59:00.000Z';
const SUPABASE = 'https://xlzmclcjdncjfdrjxclt.supabase.co';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Route = [fragment: string, status: number, body: unknown];

function catalogRow() {
  const item = (quotePayload().items as Array<Record<string, unknown>>)[0]!;
  return [{
    id: item.productId, slug: item.slug, name: item.name, sku: item.sku, min_quantity: item.minQuantity,
    primary_image_url: 'https://catalogo-canonico.test/mochila.webp',
    color_swatches: [{ color_name: item.colorName, color_hex: item.colorHex, image_url: 'https://catalogo-canonico.test/mochila-verde.webp' }],
  }];
}

/** Responde pelo primeiro fragmento de URL que casar; o resto falha alto. */
function routeFetch(routes: Route[]) {
  return vi.fn(async (url: string | URL) => {
    const match = routes.find(([fragment]) => String(url).includes(fragment));
    if (!match) throw new Error(`fetch inesperado: ${String(url)}`);
    return new Response(JSON.stringify(match[2]), { status: match[1] });
  });
}

const LEAD_ROUTES = (duplicate: boolean): Route[] => [
  ['/preflight_site_lead_request', 200, true],
  ['/v_site_products_public', 200, catalogRow()],
  ['/create_site_quote_request', 200, { requestId: REQUEST_ID, duplicate }],
  ['/create_site_contact_request', 200, { requestId: REQUEST_ID, duplicate }],
];

async function call(name: string, body: unknown, routes: Route[], headers: Record<string, string> = {}, method = 'POST') {
  vi.stubGlobal('fetch', routeFetch(routes));
  const target = endpoint(name);
  const request = { ...postRequest(target, body, headers), method };
  const { result, response } = responseDouble();
  await target.handler(request, response);
  return result;
}

describe('shape golden das respostas dos POST públicos (E-032)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(FROZEN_NOW));
    configureLeadEnvironment();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  describe('sucesso', () => {
    it('quote-requests 201: protocolo, confirmações e alerta comercial', async () => {
      const result = await call('quote-requests', quotePayload(), LEAD_ROUTES(false));
      expect(result.statusCode).toBe(201);
      expect(result.body).toEqual({
        requestId: REQUEST_ID,
        duplicate: false,
        confirmations: { email: 'unavailable', whatsapp: 'unavailable' },
        commercialAlert: 'pending',
      });
    });

    it('quote-requests 200 em repetição idempotente: sem alerta comercial', async () => {
      const result = await call('quote-requests', quotePayload(), LEAD_ROUTES(true));
      expect(result.statusCode).toBe(200);
      expect(result.body).toEqual({
        requestId: REQUEST_ID,
        duplicate: true,
        confirmations: { email: 'unavailable', whatsapp: 'unavailable' },
      });
    });

    it('contact-requests 201: protocolo e alerta comercial, sem confirmações', async () => {
      const result = await call('contact-requests', endpoint('contact-requests').body(), LEAD_ROUTES(false));
      expect(result.statusCode).toBe(201);
      expect(result.body).toEqual({ requestId: REQUEST_ID, duplicate: false, commercialAlert: 'pending' });
    });

    it('shared-selections create 201: token, chave de gestão e validade', async () => {
      const result = await call('shared-selections', { action: 'create', items: [SELECTION_ITEM] }, [
        ['/create_site_shared_selection', 200, { token: SELECTION_TOKEN, expiresAt: EXPIRES_AT }],
      ]);
      expect(result.statusCode).toBe(201);
      // Z-196: a criacao tambem diz, pelo banco, se o link nasceu com a conta aberta.
      expect(result.body).toEqual({ token: SELECTION_TOKEN, managementToken: expect.stringMatching(UUID), expiresAt: EXPIRES_AT, criadoPelaConta: false });
    });

    it('shared-selections read 200: referências públicas e validade', async () => {
      const result = await call('shared-selections', { action: 'read', token: SELECTION_TOKEN }, [
        ['/get_site_shared_selection', 200, { items: [SELECTION_ITEM], expiresAt: EXPIRES_AT }],
      ]);
      expect(result.statusCode).toBe(200);
      expect(result.body).toEqual({ items: [SELECTION_ITEM], expiresAt: EXPIRES_AT });
    });

    it('shared-selections revoke 200: só a confirmação', async () => {
      const result = await call('shared-selections', { action: 'revoke', token: SELECTION_TOKEN, managementToken: MANAGEMENT_TOKEN }, [
        ['/revoke_site_shared_selection', 200, { revoked: true }],
      ]);
      expect(result.statusCode).toBe(200);
      expect(result.body).toEqual({ revoked: true });
    });

    it('briefing-assets 200: instante da verificação', async () => {
      const result = await call('briefing-assets', { assetId: ASSET_ID }, [
        ['/get_my_briefing_asset_verification', 200, {
          id: ASSET_ID, bucket: 'customer-briefing-assets', path: `22222222-2222-4222-8222-222222222222/${ASSET_ID}.png`,
          mimeType: 'image/png', sizeBytes: 2048, verifiedAt: VERIFIED_AT,
        }],
      ]);
      expect(result.statusCode).toBe(200);
      expect(result.body).toEqual({ verifiedAt: VERIFIED_AT });
    });

    it('customer-proposals 200: só a URL assinada', async () => {
      const result = await call('customer-proposals', { proposalId: PROPOSAL_ID }, [
        ['/rpc/get_my_proposal_document', 200, { bucket: 'customer-proposals', path: 'cliente/proposta.pdf' }],
        ['/storage/v1/object/sign/', 200, { signedURL: '/object/sign/customer-proposals/cliente/proposta.pdf?token=ok' }],
      ]);
      expect(result.statusCode).toBe(200);
      expect(result.body).toEqual({ url: `${SUPABASE}/storage/v1/object/sign/customer-proposals/cliente/proposta.pdf?token=ok` });
    });

    /**
     * E-044/D26: as duas únicas asserções de `Deprecation`/`Sunset` do repositório
     * estavam em caminho de erro. O cabeçalho é emitido em `leadHandler.ts` com
     * `setHeader` antes do `status(201)`; nada impedia uma regressão que o movesse
     * para dentro do `catch` — o sucesso da v1 sairia sem aviso de descontinuação e
     * a amostragem de log que decide o desligamento contaria errado.
     */
    it('quote-requests 201 sem cabeçalho de versão (= v1): leva Deprecation e Sunset', async () => {
      const result = await call('quote-requests', quotePayload(), LEAD_ROUTES(false));
      expect(result.statusCode).toBe(201);
      expect(result.headers.get('Deprecation')).toBe('@1796083200');
      expect(result.headers.get('Sunset')).toBe('Mon, 01 Mar 2027 00:00:00 GMT');
    });

    it('quote-requests 201 com x-contract-version v2: sem Deprecation nem Sunset', async () => {
      const result = await call('quote-requests', quotePayload(), LEAD_ROUTES(false), { 'x-contract-version': 'v2' });
      expect(result.statusCode).toBe(201);
      expect(result.headers.has('Deprecation')).toBe(false);
      expect(result.headers.has('Sunset')).toBe(false);
    });

    it('contact-requests 201 sem cabeçalho de versão (= v1): leva Deprecation e Sunset', async () => {
      const result = await call('contact-requests', endpoint('contact-requests').body(), LEAD_ROUTES(false));
      expect(result.statusCode).toBe(201);
      expect(result.headers.get('Deprecation')).toBe('@1796083200');
      expect(result.headers.get('Sunset')).toBe('Mon, 01 Mar 2027 00:00:00 GMT');
    });
  });

  describe('erro', () => {
    it.each(POST_ENDPOINTS.map((target) => [target.name] as const))('%s 405: envelope e Allow: POST', async (name) => {
      const result = await call(name, undefined, [], {}, 'GET');
      expect(result.statusCode).toBe(405);
      expect(result.body).toEqual({ error: 'method_not_allowed', message: 'Método não permitido.' });
      expect(result.headers.get('Allow')).toBe('POST');
    });

    it('lead v1: erro de campo é 422 validation_failed, igual à v2 (E-004)', async () => {
      const result = await call('quote-requests', mutate(quotePayload(), 'contact.email', 'ana@'), []);
      expect(result.statusCode).toBe(422);
      expect(result.body).toEqual({
        error: 'validation_failed',
        message: 'O campo e-mail deve ter entre 5 e 160 caracteres.',
        fields: [{ field: 'contact.email', code: 'out_of_range', message: 'O campo e-mail deve ter entre 5 e 160 caracteres.' }],
      });
      expect(result.headers.get('Deprecation')).toBe('@1796083200');
      expect(result.headers.get('Sunset')).toBe('Mon, 01 Mar 2027 00:00:00 GMT');
    });

    it('lead v1: corpo fora do formato continua 400 invalid_request', async () => {
      const result = await call('quote-requests', '{', []);
      expect(result.statusCode).toBe(400);
      expect(result.body).toEqual({ error: 'invalid_request', message: 'O corpo da solicitação não contém JSON válido.' });
    });

    it('lead v2: validation_failed com fields[] de três chaves', async () => {
      const result = await call('quote-requests', mutate(quotePayload(), 'contact.email', 'ana@'), [], { 'x-contract-version': 'v2' });
      expect(result.statusCode).toBe(422);
      expect(result.body).toEqual({
        error: 'validation_failed',
        message: 'O campo e-mail deve ter entre 5 e 160 caracteres.',
        fields: [{ field: 'contact.email', code: 'out_of_range', message: 'O campo e-mail deve ter entre 5 e 160 caracteres.' }],
      });
    });

    it('shared-selections 422: referência inválida', async () => {
      const result = await call('shared-selections', { action: 'create', items: [{ ...SELECTION_ITEM, q: 0 }] }, []);
      expect(result.statusCode).toBe(422);
      expect(result.body).toEqual({
        error: 'invalid_shared_selection',
        message: 'Uma referência da seleção é inválida.',
        // E-004: recusa vinda de normalizeSharedSelectionReferences; o campo é a
        // chave do topo que foi recusada, nomeada em _lib/schemas/sharedSelection.ts.
        fields: [{ field: 'items', code: 'invalid_value', message: 'Uma referência da seleção é inválida.' }],
      });
    });

    it('shared-selections read 404: envelope sem dados', async () => {
      const result = await call('shared-selections', { action: 'read', token: SELECTION_TOKEN }, [['/get_site_shared_selection', 200, null]]);
      expect(result.statusCode).toBe(404);
      expect(result.body).toEqual({ error: 'shared_selection_not_found', message: 'Esta seleção não está disponível.' });
    });

    it('shared-selections revoke 404: envelope mais revoked:false por compatibilidade', async () => {
      const result = await call('shared-selections', { action: 'revoke', token: SELECTION_TOKEN, managementToken: MANAGEMENT_TOKEN }, [
        ['/revoke_site_shared_selection', 200, { revoked: false }],
      ]);
      expect(result.statusCode).toBe(404);
      expect(result.body).toEqual({ error: 'shared_selection_not_found', message: 'Este link já foi revogado ou expirou.', revoked: false });
    });

    it('briefing-assets 404: anexo que não é do titular', async () => {
      const result = await call('briefing-assets', { assetId: ASSET_ID }, [['/get_my_briefing_asset_verification', 200, null]]);
      expect(result.statusCode).toBe(404);
      expect(result.body).toEqual({ error: 'briefing_asset_not_found', message: 'Arquivo não encontrado.' });
    });

    it('customer-proposals 404: proposta que não é do titular', async () => {
      const result = await call('customer-proposals', { proposalId: PROPOSAL_ID }, [['/rpc/get_my_proposal_document', 200, null]]);
      expect(result.statusCode).toBe(404);
      expect(result.body).toEqual({ error: 'proposal_not_found', message: 'Proposta não encontrada.' });
    });

    it.each([
      ['briefing-assets', 'Sua sessão expirou. Entre novamente.'],
      ['customer-proposals', 'Entre novamente para abrir a proposta.'],
    ])('%s 401 sem sessão', async (name, message) => {
      const result = await call(name, endpoint(name).body(), [], { authorization: '' });
      expect(result.statusCode).toBe(401);
      expect(result.body).toEqual({ error: 'authentication_required', message });
    });

    it.each(POST_ENDPOINTS.map((target) => [target.name] as const))('%s 403 origem de fora', async (name) => {
      const result = await call(name, endpoint(name).body(), [], { origin: 'https://evil.test' });
      expect(result.statusCode).toBe(403);
      expect(result.body).toEqual({ error: 'origin_not_allowed', message: 'Origem não autorizada.' });
    });
  });
});
