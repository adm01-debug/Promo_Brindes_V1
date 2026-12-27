import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import contactHandler from '../../api/contact-requests.js';
import quoteHandler from '../../api/quote-requests.js';
import type { ApiRequest, ApiResponse } from '../../api/_lib/leadHandler.js';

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
    headers: {
      'content-type': 'application/json',
      origin: 'https://www.promobrindes.com.br',
      'user-agent': 'Vitest',
      'x-forwarded-for': '203.0.113.42',
    },
    body,
    ...overrides,
  };
}

const common = {
  consent: { accepted: true, noticeVersion: '2026-12-09', acceptedAt: '2026-09-08T12:00:00.000Z' },
  submittedAt: '2026-09-08T12:00:00.000Z',
  pageUrl: 'https://www.promobrindes.com.br/',
};

const REQUEST_ID = '99999999-9999-4999-8999-999999999999';

const contactPayload = {
  ...common,
  source: 'site-promo-brindes-contact',
  clientRequestId: 'contact-request-123',
  contact: { name: 'Ana Silva', email: 'ANA@EMPRESA.COM.BR', phone: '(11) 99999-9999', message: 'Quero um kit para onboarding.', responseChannel: 'whatsapp' },
};

const quotePayload = {
  ...common,
  source: 'site-promo-brindes',
  clientRequestId: 'quote-request-123',
  contact: {
    name: 'Ana Silva', company: 'Empresa Exemplo', email: 'ana@empresa.com.br',
    phone: '(11) 99999-9999', city: 'São Paulo / SP', deadline: '2026-12-01', notes: 'Evento',
  },
  items: [{
    key: '11111111-1111-4111-8111-111111111111::verde',
    productId: '11111111-1111-4111-8111-111111111111', slug: 'mochila', name: 'Mochila',
    sku: 'MO-42', imageUrl: 'https://cdn.example.test/mochila.webp', quantity: 100, minQuantity: 50,
    colorName: 'Verde', colorHex: '#00aa66', decisionGroup: 'alternative',
  }],
  campaign: { source: 'finder', moment: 'onboarding', audience: 'colaboradores', scale: '51-200', mood: 'sustentavel' },
  briefing: { actionName: 'Boas-vindas 2026', budgetRange: '51-100', budgetScope: 'por-pessoa', responseChannel: 'whatsapp', brandAssetStatus: 'logo-pronto' },
  notificationPreferences: { emailCopy: true, whatsappCopy: true },
};

function configureSiteDatabase() {
  vi.stubEnv('SITE_SUPABASE_URL', 'https://xlzmclcjdncjfdrjxclt.supabase.co');
  vi.stubEnv('SITE_SUPABASE_SECRET_KEY', `sb_secret_${'x'.repeat(40)}`);
  vi.stubEnv('SITE_REQUEST_HASH_SALT', 'salt-de-testes-com-mais-de-32-caracteres');
  vi.stubEnv('SITE_PUBLIC_ORIGIN', 'https://www.promobrindes.com.br');
  vi.stubEnv('CATALOG_SUPABASE_PUBLISHABLE_KEY', `sb_publishable_${'x'.repeat(40)}`);
  // PF-14: ambiente com provedor de e-mail, como produção. Sem ele o atalho
  // idempotente reporta 'unavailable' em vez de prometer envio.
  vi.stubEnv('RESEND_API_KEY', 're_synthetic_test_key');
  vi.stubEnv('SITE_EMAIL_FROM', 'Promo Brindes <atendimento@example.test>');
}

function catalogResponse() {
  const quoteItem = quotePayload.items[0];
  if (!quoteItem) throw new Error('Fixture de orçamento sem item.');
  return new Response(JSON.stringify([{
    id: quoteItem.productId,
    slug: quoteItem.slug,
    name: quoteItem.name,
    sku: quoteItem.sku,
    min_quantity: quoteItem.minQuantity,
    primary_image_url: 'https://catalogo-canonico.test/mochila-validada.webp',
    color_swatches: [{
      color_name: quoteItem.colorName,
      color_hex: quoteItem.colorHex,
      image_url: 'https://catalogo-canonico.test/mochila-verde.webp',
    }],
  }]), { status: 200 });
}

function quoteFetchMock(rpcBody: string) {
  return vi.fn(async (url: string | URL, _init?: RequestInit) => {
    if (String(url).includes('/preflight_site_lead_request')) return new Response('true', { status: 200 });
    return String(url).includes('/v_site_products_public')
      ? catalogResponse()
      : new Response(rpcBody, { status: 200 });
  });
}

function leadFetchMock(rpcBody: string) {
  return vi.fn(async (url: string | URL, _init?: RequestInit) => String(url).includes('/preflight_site_lead_request')
    ? new Response('true', { status: 200 })
    : new Response(rpcBody, { status: 200 }));
}

describe('APIs de leads isoladas', () => {
  // O contrato rejeita submissões com mais de sete dias. Congelar o relógio
  // mantém estes cenários determinísticos, sem enfraquecer a regra em produção.
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-09-08T12:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('registra contato normalizado pelo RPC server-side', async () => {
    configureSiteDatabase();
    const fetchMock = leadFetchMock(JSON.stringify({ requestId: REQUEST_ID, duplicate: false }));
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();

    await contactHandler(request(contactPayload), response);

    expect(result.statusCode).toBe(201);
    expect(result.body).toEqual({ requestId: REQUEST_ID, duplicate: false, commercialAlert: 'pending' });
    const [url, init] = fetchMock.mock.calls.find(([calledUrl]) => String(calledUrl).includes('/create_site_contact_request')) as [string, RequestInit];
    expect(url).toBe('https://xlzmclcjdncjfdrjxclt.supabase.co/rest/v1/rpc/create_site_contact_request');
    expect(init.headers).toMatchObject({ apikey: expect.stringMatching(/^sb_secret_/) });
    const sent = JSON.parse(String(init.body));
    expect(sent.p_payload.contact.email).toBe('ana@empresa.com.br');
    expect(sent.p_payload.contact.message).toBe('Quero um kit para onboarding.');
    expect(sent.p_payload.contact.responseChannel).toBe('whatsapp');
    expect(sent.p_request_meta.identifierHash).toMatch(/^[0-9a-f]{64}$/);
    expect(sent.p_request_meta).not.toHaveProperty('ip');
  });

  it("aceita 'sem-preferencia' como canal e nao envia o rotulo ao banco (PF-42)", async () => {
    configureSiteDatabase();
    const fetchMock = leadFetchMock(JSON.stringify({ requestId: REQUEST_ID, duplicate: false }));
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();

    await contactHandler(request({ ...contactPayload, contact: { ...contactPayload.contact, responseChannel: 'sem-preferencia' } }), response);

    expect(result.statusCode).toBe(201);
    const [, init] = fetchMock.mock.calls.find(([calledUrl]) => String(calledUrl).includes('/create_site_contact_request')) as [string, RequestInit];
    const sent = JSON.parse(String(init.body));
    // O rotulo e uma escolha do formulario, nao um canal: o banco recebe a ausencia.
    expect(sent.p_payload.contact.responseChannel).toBeUndefined();
  });

  it('exige telefone quando o canal escolhido é WhatsApp (D6)', async () => {
    configureSiteDatabase();
    vi.stubGlobal('fetch', vi.fn());
    const { result, response } = responseDouble();

    await contactHandler(request({ ...contactPayload, contact: { ...contactPayload.contact, phone: '', responseChannel: 'whatsapp' } }), response);

    expect(result.statusCode).toBe(422);
    expect(result.body).toMatchObject({
      error: 'validation_failed',
      fields: [{ field: 'contact.phone', code: 'required' }],
    });
  });

  it('exige telefone quando o canal escolhido é telefone (D6)', async () => {
    configureSiteDatabase();
    vi.stubGlobal('fetch', vi.fn());
    const { result, response } = responseDouble();

    await contactHandler(request({ ...contactPayload, contact: { ...contactPayload.contact, phone: '', responseChannel: 'telefone' } }), response);

    expect(result.statusCode).toBe(422);
    expect(result.body).toMatchObject({
      error: 'validation_failed',
      fields: [{ field: 'contact.phone', code: 'required' }],
    });
  });

  it('aceita contato sem telefone quando o canal escolhido é e-mail (D6)', async () => {
    configureSiteDatabase();
    const fetchMock = leadFetchMock(JSON.stringify({ requestId: REQUEST_ID, duplicate: false }));
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();

    await contactHandler(request({ ...contactPayload, contact: { ...contactPayload.contact, phone: '', responseChannel: 'email' } }), response);

    expect(result.statusCode).toBe(201);
  });

  it('aceita contato por WhatsApp quando o telefone foi informado (D6)', async () => {
    configureSiteDatabase();
    const fetchMock = leadFetchMock(JSON.stringify({ requestId: REQUEST_ID, duplicate: false }));
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();

    await contactHandler(request({ ...contactPayload, contact: { ...contactPayload.contact, responseChannel: 'whatsapp' } }), response);

    expect(result.statusCode).toBe(201);
  });

  it('acumula nome inválido e telefone ausente para WhatsApp em um único erro (D6)', async () => {
    configureSiteDatabase();
    vi.stubGlobal('fetch', vi.fn());
    const { result, response } = responseDouble();

    await contactHandler(request({ ...contactPayload, contact: { ...contactPayload.contact, name: '', phone: '', responseChannel: 'whatsapp' } }), response);

    expect(result.statusCode).toBe(422);
    expect(result.body).toMatchObject({ error: 'validation_failed' });
    const fields = (result.body as { fields: Array<{ field: string }> }).fields;
    expect(fields.map((field) => field.field).sort()).toEqual(['contact.name', 'contact.phone']);
  });

  it.each([
    ['protocolo fora do formato UUID', { requestId: 'lead-42', duplicate: false }],
    ['sinal de duplicidade que não é booleano', { requestId: REQUEST_ID, duplicate: 'false' }],
    ['envelope que não é objeto', ['requestId', REQUEST_ID]],
  ])('rejeita resposta malformada do banco: %s', async (_scenario, rpcResult) => {
    configureSiteDatabase();
    const fetchMock = leadFetchMock(JSON.stringify(rpcResult));
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();

    await contactHandler(request(contactPayload), response);

    expect(result.statusCode).toBe(502);
    expect(result.body).toMatchObject({ error: 'invalid_database_response' });
  });

  it('repetição idempotente promete envio quando o provedor de WhatsApp existe', async () => {
    configureSiteDatabase();
    vi.stubEnv('WHATSAPP_ACCESS_TOKEN', 'token-de-teste');
    vi.stubEnv('WHATSAPP_PHONE_NUMBER_ID', '1234567890');
    vi.stubEnv('WHATSAPP_QUOTE_TEMPLATE', 'confirmacao_orcamento_promo_brindes');
    vi.stubEnv('WHATSAPP_GRAPH_API_VERSION', 'v23.0');
    vi.stubGlobal('fetch', quoteFetchMock(JSON.stringify({ requestId: REQUEST_ID, duplicate: true })));
    const { result, response } = responseDouble();
    await quoteHandler(request(quotePayload, { headers: { 'content-type': 'application/json', origin: 'https://www.promobrindes.com.br', 'idempotency-key': 'quote-request-123' } }), response);
    expect(result.statusCode).toBe(200);
    expect(result.body).toMatchObject({ confirmations: { email: 'pending', whatsapp: 'pending' } });
  });

  it('persiste orçamento e devolve 200 em repetição idempotente', async () => {
    configureSiteDatabase();
    vi.stubGlobal('fetch', quoteFetchMock(JSON.stringify({ requestId: REQUEST_ID, duplicate: true })));
    const { result, response } = responseDouble();
    await quoteHandler(request(quotePayload, { headers: { 'content-type': 'application/json', origin: 'https://www.promobrindes.com.br', 'idempotency-key': 'quote-request-123' } }), response);
    expect(result.statusCode).toBe(200);
    expect(result.body).toEqual({
      requestId: REQUEST_ID, duplicate: true,
      // Sem provedor de WhatsApp neste ambiente, a repeticao idempotente nao
      // pode prometer envio: o atalho de leadHandler devolve 'unavailable'.
      confirmations: { email: 'pending', whatsapp: 'unavailable' },
    });
    const rpcCall = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls.find(([url]) => String(url).includes('/create_site_quote_request'));
    const sent = JSON.parse(String(rpcCall?.[1]?.body));
    expect(sent.p_request_meta.campaign).toEqual(quotePayload.campaign);
    expect(sent.p_request_meta.briefing).toEqual(quotePayload.briefing);
    expect(sent.p_request_meta.notificationPreferences).toEqual({ emailCopy: true, whatsappCopy: true });
    expect(sent.p_request_meta).not.toHaveProperty('ip');
    // O catálogo público não publica ID de variante: a cor é conciliada só pelo nome.
    expect(sent.p_payload.items[0]).not.toHaveProperty('variantId');
    expect(sent.p_payload.items[0].colorName).toBe('Verde');
    expect(sent.p_payload.items[0].decisionGroup).toBe('alternative');
    expect(sent.p_payload.items[0].imageUrl).toBe('https://catalogo-canonico.test/mochila-verde.webp');
  });

  it.each([
    ['contato', contactHandler, contactPayload, '/create_site_contact_request'],
    ['orçamento', quoteHandler, quotePayload, '/create_site_quote_request'],
  ] as const)('mantém o hash de idempotência quando o mesmo %s é reenviado (E-188)', async (_nome, handler, payload, rpc) => {
    configureSiteDatabase();
    const hashes: string[] = [];
    const rpcMock = quoteFetchMock(JSON.stringify({ requestId: REQUEST_ID, duplicate: false }));
    vi.stubGlobal('fetch', vi.fn(async (url: string | URL, init?: RequestInit) => {
      if (String(url).includes(rpc)) hashes.push(JSON.parse(String(init?.body)).p_request_meta.requestHash);
      return rpcMock(url, init);
    }));
    // O front reenvia o mesmo corpo, sem acceptedAt: as duas datas do recibo são do servidor.
    const enviar = async (body: unknown) => {
      const { result, response } = responseDouble();
      await handler(request(body), response);
      expect(result.statusCode).toBeLessThan(300);
      vi.setSystemTime(new Date(Date.now() + 30_000));
    };
    const corpo = { ...payload, consent: { accepted: true, noticeVersion: '2026-12-09' } };
    await enviar(corpo);
    await enviar(corpo);
    await enviar({ ...corpo, contact: { ...corpo.contact, name: 'Ana Souza' } });
    expect(hashes).toHaveLength(3);
    expect(hashes[0]).toMatch(/^[0-9a-f]{64}$/);
    expect(hashes[1]).toBe(hashes[0]);
    expect(hashes[2]).not.toBe(hashes[0]);
  });

  it('mantém o hash quando o catálogo muda entre o envio e o reenvio do orçamento (E-188)', async () => {
    configureSiteDatabase();
    const sent: Array<{ hash: string; imageUrl: string }> = [];
    let foto = 'https://catalogo-canonico.test/antes.webp';
    vi.stubGlobal('fetch', vi.fn(async (url: string | URL, init?: RequestInit) => {
      if (String(url).includes('/preflight_site_lead_request')) return new Response('true', { status: 200 });
      if (String(url).includes('/v_site_products_public')) {
        const [produto] = await catalogResponse().json();
        produto.color_swatches[0].image_url = foto;
        return new Response(JSON.stringify([produto]), { status: 200 });
      }
      const body = JSON.parse(String(init?.body));
      sent.push({ hash: body.p_request_meta.requestHash, imageUrl: body.p_payload.items[0].imageUrl });
      return new Response(JSON.stringify({ requestId: REQUEST_ID, duplicate: false }), { status: 200 });
    }));
    await quoteHandler(request(quotePayload), responseDouble().response);
    foto = 'https://catalogo-canonico.test/depois.webp';
    await quoteHandler(request(quotePayload), responseDouble().response);
    expect(sent.map((envio) => envio.imageUrl)).toEqual(['https://catalogo-canonico.test/antes.webp', foto]);
    expect(sent[1]?.hash).toBe(sent[0]?.hash);
  });

  it('encerra uma dependência que não responde antes do limite da função', async () => {
    configureSiteDatabase();
    vi.stubGlobal('fetch', vi.fn((url: string | URL, init?: RequestInit) => String(url).includes('/preflight_site_lead_request')
      ? Promise.resolve(new Response('true', { status: 200 }))
      : new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true });
    })));
    const { result, response } = responseDouble();
    const pending = quoteHandler(request(quotePayload), response);

    await vi.advanceTimersByTimeAsync(5_000);
    await pending;

    expect(result.statusCode).toBe(503);
    expect(result.body).toMatchObject({ error: 'catalog_validation_unavailable' });
  });

  it('encerra o corpo do preflight que trava após os headers em 2,5 segundos', async () => {
    configureSiteDatabase();
    const fetchMock = vi.fn(async (_url: string | URL, init?: RequestInit) => new Response(new ReadableStream({
      start(controller) {
        init?.signal?.addEventListener(
          'abort',
          () => controller.error(new DOMException('Aborted', 'AbortError')),
          { once: true },
        );
      },
    }), { status: 200, headers: { 'content-type': 'application/json' } }));
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    const pending = quoteHandler(request(quotePayload), response);

    await vi.advanceTimersByTimeAsync(2_500);
    await pending;

    expect(result.statusCode).toBe(503);
    expect(result.body).toMatchObject({ error: 'database_unavailable' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/preflight_site_lead_request');
  });

  it('recusa a rajada antes de consultar o catálogo', async () => {
    configureSiteDatabase();
    const fetchMock = vi.fn(async (url: string | URL) => {
      if (String(url).includes('/preflight_site_lead_request')) {
        return new Response(JSON.stringify({ message: 'rate_limit_exceeded', code: 'P0001' }), { status: 400 });
      }
      throw new Error(`chamada inesperada após rate limit: ${String(url)}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();

    await quoteHandler(request(quotePayload), response);

    expect(result.statusCode).toBe(429);
    expect(result.body).toMatchObject({ error: 'rate_limit_exceeded' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/preflight_site_lead_request');
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/v_site_products_public'))).toBe(false);
  });

  it('preserva a composição do kit e rejeita aritmética adulterada', async () => {
    configureSiteDatabase();
    const kit = {
      kitGroupId: '44444444-4444-4444-8444-444444444444',
      kitName: 'Kit boas-vindas',
      kitQuantity: 50,
      unitsPerKit: 2,
      // O recado aceita Enter: as linhas vão até a gravação.
      kitMessage: 'Bem-vindo ao time!\nEquipe Promo',
    };
    const secondItem = {
      ...quotePayload.items[0],
      key: '22222222-2222-4222-8222-222222222222::sem-cor',
      productId: '22222222-2222-4222-8222-222222222222',
      slug: 'garrafa',
      name: 'Garrafa',
      sku: 'GA-10',
      imageUrl: 'https://cdn.example.test/garrafa.webp',
      quantity: 50,
      minQuantity: 50,
      variantId: undefined,
      colorName: undefined,
      colorHex: undefined,
      ...kit,
      unitsPerKit: 1,
    };
    const fetchMock = vi.fn(async (url: string | URL, _init?: RequestInit) => String(url).includes('/preflight_site_lead_request')
      ? new Response('true', { status: 200 })
      : String(url).includes('/v_site_products_public') ? new Response(JSON.stringify([
        JSON.parse(await catalogResponse().text())[0],
        { id: secondItem.productId, slug: secondItem.slug, name: secondItem.name, sku: secondItem.sku, min_quantity: 50, primary_image_url: secondItem.imageUrl, color_swatches: [] },
      ]), { status: 200 })
      : new Response(JSON.stringify({ requestId: REQUEST_ID, duplicate: false }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const valid = responseDouble();
    await quoteHandler(request({ ...quotePayload, items: [{ ...quotePayload.items[0], quantity: 100, ...kit }, secondItem] }), valid.response);
    expect(valid.result.statusCode).toBe(201);
    const rpcCall = fetchMock.mock.calls.find(([url]) => String(url).includes('/create_site_quote_request'));
    expect(JSON.parse(String(rpcCall?.[1]?.body)).p_payload.items[0]).toMatchObject(kit);

    const invalid = responseDouble();
    await quoteHandler(request({ ...quotePayload, items: [{ ...quotePayload.items[0], quantity: 99, ...kit }] }), invalid.response);
    expect(invalid.result.statusCode).toBe(422);
    expect(fetchMock.mock.calls.filter(([url]) => String(url).includes('/create_site_quote_request'))).toHaveLength(1);

    const incomplete = responseDouble();
    await quoteHandler(request({ ...quotePayload, items: [{ ...quotePayload.items[0], quantity: 100, ...kit }] }), incomplete.response);
    expect(incomplete.result.statusCode).toBe(422);
    expect(incomplete.result.body).toMatchObject({ error: 'validation_failed' });
    expect(fetchMock.mock.calls.filter(([url]) => String(url).includes('/create_site_quote_request'))).toHaveLength(1);
  });

  it('mantém no briefing produto publicado com mínimo ainda não confirmado', async () => {
    configureSiteDatabase();
    const fetchMock = vi.fn(async (url: string | URL, _init?: RequestInit) => String(url).includes('/preflight_site_lead_request')
      ? new Response('true', { status: 200 })
      : String(url).includes('/v_site_products_public') ? new Response(JSON.stringify([{ ...JSON.parse(await catalogResponse().text())[0], min_quantity: null }]), { status: 200 })
      : new Response(JSON.stringify({ requestId: REQUEST_ID, duplicate: false }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();

    await quoteHandler(request(quotePayload), response);

    expect(result.statusCode).toBe(201);
    const rpcCall = fetchMock.mock.calls.find(([url]) => String(url).includes('/create_site_quote_request'));
    expect(JSON.parse(String(rpcCall?.[1]?.body)).p_payload.items[0].minQuantity).toBe(1);
  });

  it('recusa variante que não pertence ao produto publicado', async () => {
    configureSiteDatabase();
    const fetchMock = quoteFetchMock(JSON.stringify({ requestId: REQUEST_ID, duplicate: false }));
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    const forgedVariant = {
      ...quotePayload,
      items: [{ ...quotePayload.items[0], variantId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' }],
    };

    await quoteHandler(request(forgedVariant), response);

    expect(result.statusCode).toBe(422);
    expect(result.body).toMatchObject({ error: 'catalog_variant_unavailable' });
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/create_site_quote_request'))).toBe(false);
  });

  it('bloqueia qualquer tentativa de apontar gravações ao Supabase canônico', async () => {
    configureSiteDatabase();
    vi.stubEnv('SITE_SUPABASE_URL', 'https://doufsxqlfjyuvxuezpln.supabase.co');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await contactHandler(request(contactPayload), response);
    expect(result.statusCode).toBe(503);
    expect(result.body).toMatchObject({ error: 'unsafe_database_target' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('Preview falha fechado quando recebe as variáveis de produção do site', async () => {
    configureSiteDatabase();
    vi.stubEnv('VERCEL_ENV', 'preview');
    vi.stubEnv('VERCEL_URL', 'promo-brindes-v1-preview-abc-juca1.vercel.app');
    vi.stubEnv('SITE_PREVIEW_SUPABASE_PROJECT_REF', 'unkaeotwziynruktxizp');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await contactHandler(request({ ...contactPayload, pageUrl: 'https://promo-brindes-v1-preview-abc-juca1.vercel.app/contato' }, { headers: { origin: 'https://promo-brindes-v1-preview-abc-juca1.vercel.app', 'content-type': 'application/json' } }), response);
    expect(result.statusCode).toBe(503);
    expect(result.body).toMatchObject({ error: 'unsafe_database_target' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('Preview só aceita projeto isolado explicitamente nomeado', async () => {
    configureSiteDatabase();
    vi.stubEnv('VERCEL_ENV', 'preview');
    vi.stubEnv('VERCEL_URL', 'promo-brindes-v1-preview-abc-juca1.vercel.app');
    vi.stubEnv('SITE_PREVIEW_SUPABASE_PROJECT_REF', 'unkaeotwziynruktxizp');
    vi.stubEnv('SITE_SUPABASE_URL', 'https://unkaeotwziynruktxizp.supabase.co');
    const fetchMock = leadFetchMock(JSON.stringify({ requestId: REQUEST_ID, duplicate: false }));
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await contactHandler(request({ ...contactPayload, pageUrl: 'https://promo-brindes-v1-preview-abc-juca1.vercel.app/contato' }, { headers: { origin: 'https://promo-brindes-v1-preview-abc-juca1.vercel.app', 'content-type': 'application/json' } }), response);
    expect(result.statusCode).toBe(201);
    expect(fetchMock.mock.calls[0]?.[0]).toContain('unkaeotwziynruktxizp.supabase.co');
    const forbidden = responseDouble();
    await contactHandler(request(contactPayload), forbidden.response);
    expect(forbidden.result.statusCode).toBe(403);
  });

  it('recusa um projeto Supabase diferente do destino isolado aprovado', async () => {
    configureSiteDatabase();
    vi.stubEnv('SITE_SUPABASE_URL', 'https://zyxwvutsrqponmlkjihg.supabase.co');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await contactHandler(request(contactPayload), response);
    expect(result.statusCode).toBe(503);
    expect(result.body).toMatchObject({ error: 'unsafe_database_target' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('prioriza o IP assinado pela Vercel para o bucket de rate limit', async () => {
    configureSiteDatabase();
    const fetchMock = quoteFetchMock(JSON.stringify({ requestId: REQUEST_ID, duplicate: false }));
    vi.stubGlobal('fetch', fetchMock);
    const { response } = responseDouble();
    await quoteHandler(request(quotePayload, { headers: {
      'content-type': 'application/json',
      origin: 'https://www.promobrindes.com.br',
      'x-forwarded-for': '198.51.100.99',
      'x-vercel-forwarded-for': '203.0.113.42',
    } }), response);
    const preflightCall = fetchMock.mock.calls.find(([url]) => String(url).includes('/preflight_site_lead_request'));
    const rpcCall = fetchMock.mock.calls.find(([url]) => String(url).includes('/create_site_quote_request'));
    const preflightBody = JSON.parse(String(preflightCall?.[1]?.body));
    const finalBody = JSON.parse(String(rpcCall?.[1]?.body));
    const expectedTrustedHash = createHmac('sha256', 'salt-de-testes-com-mais-de-32-caracteres')
      .update('203.0.113.42')
      .digest('hex');
    const spoofedHash = createHmac('sha256', 'salt-de-testes-com-mais-de-32-caracteres')
      .update('198.51.100.99')
      .digest('hex');
    expect(preflightBody.p_identifier_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(preflightBody.p_identifier_hash).toBe(expectedTrustedHash);
    expect(preflightBody.p_identifier_hash).not.toBe(spoofedHash);
    expect(preflightBody.p_identifier_hash).toBe(finalBody.p_request_meta.identifierHash);
    expect(preflightBody.p_identifier_hash).not.toContain('203.0.113.42');
    expect(preflightBody.p_client_request_id).toBe(quotePayload.clientRequestId);
  });

  it('falha fechado quando o preflight devolve envelope de sucesso inválido', async () => {
    configureSiteDatabase();
    const fetchMock = vi.fn().mockResolvedValue(new Response('false', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();

    await contactHandler(request(contactPayload), response);

    expect(result.statusCode).toBe(502);
    expect(result.body).toMatchObject({ error: 'invalid_database_response' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('não deixa timer pendente ao rejeitar método diferente de POST', async () => {
    const { result, response } = responseDouble();

    await contactHandler(request(undefined, { method: 'GET' }), response);

    expect(result.statusCode).toBe(405);
    expect(result.headers.get('Allow')).toBe('POST');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('nunca envia a secret key para um host que não seja Supabase', async () => {
    configureSiteDatabase();
    vi.stubEnv('SITE_SUPABASE_URL', 'https://coletor-malicioso.example');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await contactHandler(request(contactPayload), response);
    expect(result.statusCode).toBe(503);
    expect(result.body).toMatchObject({ error: 'unsafe_database_target' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejeita origem não autorizada antes de acessar o banco', async () => {
    configureSiteDatabase();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await contactHandler(request(contactPayload, { headers: { 'content-type': 'application/json', origin: 'https://evil.example' } }), response);
    expect(result.statusCode).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('exige Origin igual ao domínio público configurado', async () => {
    configureSiteDatabase();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await contactHandler(request(contactPayload, { headers: { 'content-type': 'application/json' } }), response);
    expect(result.statusCode).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejeita chave de idempotência divergente', async () => {
    configureSiteDatabase();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await quoteHandler(request(quotePayload, { headers: { 'content-type': 'application/json', origin: 'https://www.promobrindes.com.br', 'idempotency-key': 'outra-chave' } }), response);
    expect(result.statusCode).toBe(409);
    expect(result.body).toMatchObject({ error: 'idempotency_key_mismatch' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('aceita o instante exatamente no limite retroativo permitido', async () => {
    configureSiteDatabase();
    const fetchMock = leadFetchMock(JSON.stringify({ requestId: REQUEST_ID, duplicate: false }));
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    const submittedAt = '2026-09-01T12:00:00.000Z';

    await contactHandler(request({
      ...contactPayload,
      submittedAt,
      consent: { ...contactPayload.consent, acceptedAt: submittedAt },
    }), response);

    expect(result.statusCode).toBe(201);
    const leadCalls = fetchMock.mock.calls.filter(([url]) => String(url).includes('/preflight_site_lead_request') || String(url).includes('/create_site_contact_request'));
    expect(leadCalls).toHaveLength(2);
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/preflight_site_lead_request'))).toBe(true);
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/create_site_contact_request'))).toBe(true);
  });

  it('rejeita instante anterior ao limite retroativo antes de acessar o banco', async () => {
    configureSiteDatabase();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    const submittedAt = '2026-09-01T11:59:59.999Z';

    await contactHandler(request({
      ...contactPayload,
      submittedAt,
      consent: { ...contactPayload.consent, acceptedAt: submittedAt },
    }), response);

    expect(result.statusCode).toBe(422);
    expect(result.body).toMatchObject({ error: 'validation_failed' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejeita quantidade abaixo do mínimo e payload excessivo', async () => {
    configureSiteDatabase();
    const invalidQuote = { ...quotePayload, items: [{ ...quotePayload.items[0], quantity: 10 }] };
    const first = responseDouble();
    await quoteHandler(request(invalidQuote), first.response);
    expect(first.result.statusCode).toBe(422);

    const second = responseDouble();
    await contactHandler(request(JSON.stringify({ ...contactPayload, noise: 'x'.repeat(70_000) })), second.response);
    expect(second.result.statusCode).toBe(413);
  });

  it('rejeita referências lógicas duplicadas mesmo quando as chaves do cliente diferem', async () => {
    configureSiteDatabase();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const duplicate = {
      ...quotePayload,
      items: [quotePayload.items[0], { ...quotePayload.items[0], key: 'chave-forjada-diferente', quantity: 250 }],
    };
    const { result, response } = responseDouble();
    await quoteHandler(request(duplicate), response);
    expect(result.statusCode).toBe(422);
    expect(result.body).toMatchObject({ error: 'validation_failed' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejeita prazo, URL e imagem hostis antes de consultar banco algum', async () => {
    configureSiteDatabase();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const invalidDeadline = { ...quotePayload, contact: { ...quotePayload.contact, deadline: 'not-a-date' } };
    const first = responseDouble();
    await quoteHandler(request(invalidDeadline), first.response);
    expect(first.result.statusCode).toBe(422);

    const invalidImage = { ...quotePayload, items: [{ ...quotePayload.items[0], imageUrl: 'javascript:alert(1)' }] };
    const second = responseDouble();
    await quoteHandler(request(invalidImage), second.response);
    expect(second.result.statusCode).toBe(422);

    // E-020: URL hostil nunca vira pedido no banco, nem por pageUrl nem por imagem.
    for (const pageUrl of ['https://evil.test/', 'javascript:alert(1)']) {
      const hostile = responseDouble();
      await quoteHandler(request({ ...quotePayload, pageUrl }), hostile.response);
      expect(hostile.result.statusCode).toBe(422);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejeita contexto opcional adulterado antes de consultar o banco', async () => {
    configureSiteDatabase();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const invalidCampaign = { ...quotePayload, campaign: { source: 'finder', mood: 'nao-existe' } };
    const result = responseDouble();
    await quoteHandler(request(invalidCampaign), result.response);
    expect(result.result.statusCode).toBe(422);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('exige escopo para uma faixa de investimento numérica antes de consultar o banco', async () => {
    configureSiteDatabase();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const result = responseDouble();
    const inconsistentBriefing = {
      ...quotePayload,
      briefing: { ...quotePayload.briefing, budgetScope: undefined },
    };

    await quoteHandler(request(inconsistentBriefing), result.response);

    expect(result.result.statusCode).toBe(422);
    expect(result.result.body).toMatchObject({ error: 'validation_failed' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejeita recebimento posterior ao evento antes de consultar o banco', async () => {
    configureSiteDatabase();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const result = responseDouble();
    const inconsistentDates = {
      ...quotePayload,
      contact: { ...quotePayload.contact, deadline: '2026-12-12' },
      briefing: { ...quotePayload.briefing, eventDate: '2026-12-10' },
    };

    await quoteHandler(request(inconsistentDates), result.response);

    expect(result.result.statusCode).toBe(422);
    expect(result.result.body).toMatchObject({ error: 'validation_failed' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('usa o calendário de São Paulo na virada do dia do servidor', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-09-13T01:30:00.000Z'));
    configureSiteDatabase();
    const now = new Date().toISOString();
    const payload = {
      ...quotePayload,
      submittedAt: now,
      consent: { ...quotePayload.consent, acceptedAt: now },
      contact: { ...quotePayload.contact, deadline: '2026-09-12' },
    };
    const fetchMock = quoteFetchMock(JSON.stringify({ requestId: REQUEST_ID, duplicate: false }));
    vi.stubGlobal('fetch', fetchMock);
    const result = responseDouble();

    await quoteHandler(request(payload), result.response);

    expect(result.result.statusCode).toBe(201);
  });

  it('rejeita prioridade de item fora das duas opções comerciais', async () => {
    configureSiteDatabase();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const result = responseDouble();
    await quoteHandler(request({ ...quotePayload, items: [{ ...quotePayload.items[0], decisionGroup: 'preferido' }] }), result.response);
    expect(result.result.statusCode).toBe(422);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('não aceita preferência de notificação forjada', async () => {
    configureSiteDatabase();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const result = responseDouble();
    await quoteHandler(request({
      ...quotePayload,
      notificationPreferences: { emailCopy: false, whatsappCopy: 'sim' },
    }), result.response);
    expect(result.result.statusCode).toBe(422);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('aceita exclusivamente POST com JSON', async () => {
    const getResponse = responseDouble();
    await contactHandler(request(undefined, { method: 'GET' }), getResponse.response);
    expect(getResponse.result.statusCode).toBe(405);
    expect(getResponse.result.headers.get('Allow')).toBe('POST');

    const formResponse = responseDouble();
    await contactHandler(request(contactPayload, { headers: { 'content-type': 'application/x-www-form-urlencoded' } }), formResponse.response);
    expect(formResponse.result.statusCode).toBe(415);

    const spoofedJsonResponse = responseDouble();
    await contactHandler(request(contactPayload, { headers: { 'content-type': 'application/json-evil', origin: 'https://www.promobrindes.com.br' } }), spoofedJsonResponse.response);
    expect(spoofedJsonResponse.result.statusCode).toBe(415);
  });

  it('rejeita JSON malformado em texto, buffer ou corpo não serializável', async () => {
    configureSiteDatabase();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    for (const body of ['{', Buffer.from('{')]) {
      const malformedResponse = responseDouble();
      await contactHandler(request(body), malformedResponse.response);
      expect(malformedResponse.result.statusCode).toBe(400);
      expect(malformedResponse.result.body).toMatchObject({ error: 'invalid_request' });
    }

    const circular: Record<string, unknown> = {};
    circular.self = circular;
    const circularResponse = responseDouble();
    await contactHandler(request(circular), circularResponse.response);
    expect(circularResponse.result.statusCode).toBe(400);
    expect(circularResponse.result.body).toMatchObject({ error: 'invalid_request' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('converte falha do getter de body da plataforma em resposta 400', async () => {
    configureSiteDatabase();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const platformRequest = request(undefined);
    Object.defineProperty(platformRequest, 'body', {
      get() { throw new SyntaxError('Unexpected end of JSON input'); },
    });
    const { result, response } = responseDouble();

    await contactHandler(platformRequest, response);

    expect(result.statusCode).toBe(400);
    expect(result.body).toMatchObject({ error: 'invalid_request' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('registra um 500 inesperado com correlação e sem dados pessoais', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { result, response } = responseDouble();
    const headers = new Proxy({}, {
      get() { throw new TypeError('falha com ana@empresa.com.br'); },
    }) as ApiRequest['headers'];

    await contactHandler(request(contactPayload, { headers }), response);

    expect(result.statusCode).toBe(500);
    const correlationId = result.headers.get('X-Request-Id');
    expect(correlationId).toMatch(/^[0-9a-f-]{36}$/i);
    expect(errorSpy).toHaveBeenCalledWith('site_lead_request_failed', {
      kind: 'contact', correlationId, errorClass: 'TypeError',
    });
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain('ana@empresa.com.br');
  });

  it('sem SITE_PUBLIC_ORIGIN responde 503 origin_not_configured antes de tocar no banco (E-031)', async () => {
    configureSiteDatabase();
    vi.stubEnv('SITE_PUBLIC_ORIGIN', '');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await quoteHandler(request(quotePayload), response);
    expect(result.statusCode).toBe(503);
    expect(result.body).toMatchObject({ error: 'origin_not_configured' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('banco que não responde vira 503 controlado, nunca 500 (E-031)', async () => {
    configureSiteDatabase();
    vi.stubGlobal('fetch', vi.fn((_url: string | URL, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
    })));
    const { result, response } = responseDouble();
    const pending = contactHandler(request(contactPayload), response);
    await vi.advanceTimersByTimeAsync(30_000);
    await pending;
    expect(result.statusCode).toBe(503);
    expect(['request_deadline_exceeded', 'database_unavailable']).toContain((result.body as { error: string }).error);
  });
});
