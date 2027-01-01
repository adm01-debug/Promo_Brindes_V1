import { afterEach, describe, expect, it, vi } from 'vitest';
import handler from '../../api/shared-selections.js';
import type { ApiRequest, ApiResponse } from '../../api/_lib/leadHandler.js';

const token = '11111111-1111-4111-8111-111111111111';
const manager = '22222222-2222-4222-8222-222222222222';
const item = { id: '33333333-3333-4333-8333-333333333333', q: 100, v: 'blue' };
const kitItem = {
  id: '33333333-3333-4333-8333-333333333333',
  q: 120,
  k: '44444444-4444-4444-8444-444444444444',
  kn: 'Kit boas-vindas',
  kq: 60,
  ku: 2,
};
const secondKitItem = { ...kitItem, id: '55555555-5555-4555-8555-555555555555', q: 60, ku: 1 };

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
    headers: { origin: 'https://promo-brindes-v1.vercel.app', 'content-type': 'application/json', 'x-vercel-forwarded-for': '203.0.113.10' },
    body,
    ...overrides,
  };
}

function configure() {
  vi.stubEnv('SITE_PUBLIC_ORIGIN', 'https://promo-brindes-v1.vercel.app');
  vi.stubEnv('SITE_SUPABASE_URL', 'https://xlzmclcjdncjfdrjxclt.supabase.co');
  vi.stubEnv('SITE_SUPABASE_SECRET_KEY', `sb_secret_${'x'.repeat(40)}`);
  vi.stubEnv('SITE_REQUEST_HASH_SALT', 'salt-de-testes-com-mais-de-32-caracteres');
}

describe('links persistentes de seleção', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('cria link opaco, sem dados de produto ou contato no banco público', async () => {
    configure();
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ token, expiresAt: '2026-10-11T12:00:00.000Z' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();

    await handler(request({ action: 'create', items: [item] }), response);

    expect(result.statusCode).toBe(201);
    expect(result.body).toMatchObject({ token, managementToken: expect.stringMatching(/^[0-9a-f-]{36}$/i) });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/rpc/create_site_shared_selection');
    const sent = JSON.parse(String(init.body));
    expect(sent.p_items).toEqual([item]);
    expect(sent.p_management_token_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(sent.p_identifier_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(sent)).not.toContain('contact');
  });

  // Z-196: o mesmo pedido, agora com a conta aberta, deixa o vinculo no banco;
  // e o que volta na leitura e o banco quem diz, nao o navegador.
  it('grava no banco que o link nasceu com a conta e devolve isso na leitura', async () => {
    configure();
    const session = 'Bearer ' + 'a'.repeat(40) + '.eyJzdWIiOiJ1c3VhcmlvIn0.' + 'b'.repeat(40);
    // 1a chamada: a conferencia da conta (has_site_customer_session); 2a: a criacao.
    const createFetch = vi.fn()
      .mockResolvedValueOnce(new Response('true', { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ token, expiresAt: '2026-10-11T12:00:00.000Z', criadoPelaConta: true }), { status: 200 }));
    vi.stubGlobal('fetch', createFetch);
    const created = responseDouble();
    const createRequest = request({ action: 'create', items: [item] });
    createRequest.headers = { ...createRequest.headers, authorization: session };
    await handler(createRequest, created.response);
    expect(created.result.statusCode).toBe(201);
    expect(String(createFetch.mock.calls[0]?.[0])).toContain('/rpc/has_site_customer_session');
    const [, createInit] = createFetch.mock.calls[1] as [string, RequestInit];
    expect(JSON.parse(String(createInit.body)).p_created_with_account).toBe(true);
    expect(created.result.body).toMatchObject({ criadoPelaConta: true });

    const readFetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [item], expiresAt: '2026-10-11T12:00:00.000Z', criadoPelaConta: true }), { status: 200 }));
    vi.stubGlobal('fetch', readFetch);
    const read = responseDouble();
    await handler(request({ action: 'read', token }), read.response);
    expect(read.result.statusCode).toBe(200);
    expect(read.result.body).toMatchObject({ criadoPelaConta: true });
  });

  it('preserva a composição do kit e rejeita aritmética adulterada', async () => {
    configure();
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ token, expiresAt: '2026-10-11T12:00:00.000Z' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const valid = responseDouble();
    await handler(request({ action: 'create', items: [kitItem, secondKitItem] }), valid.response);
    expect(valid.result.statusCode).toBe(201);
    const sent = JSON.parse(String((fetchMock.mock.calls[0]?.[1] as RequestInit).body));
    expect(sent.p_items).toEqual([kitItem, secondKitItem]);

    const invalid = responseDouble();
    await handler(request({ action: 'create', items: [{ ...kitItem, q: 119 }] }), invalid.response);
    expect(invalid.result.statusCode).toBe(422); // E-008: referência inválida é erro de campo (422), não de forma (400)
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('preserva alternativas no envio e na leitura, sem incluir campos privados', async () => {
    configure();
    const alternative = { ...item, d: 'alternative' };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ token, expiresAt: '2026-10-11T12:00:00.000Z' })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ items: [alternative], expiresAt: '2026-10-11T12:00:00.000Z' })));
    vi.stubGlobal('fetch', fetchMock);
    const created = responseDouble();
    await handler(request({ action: 'create', items: [{ ...alternative, contact: 'private@example.test' }] }), created.response);
    expect(created.result.statusCode).toBe(201);
    expect(JSON.parse(String((fetchMock.mock.calls[0]?.[1] as RequestInit).body)).p_items).toEqual([alternative]);
    const read = responseDouble();
    await handler(request({ action: 'read', token }), read.response);
    expect(read.result.body).toMatchObject({ items: [alternative] });
  });

  // Z-243: a marca da conta acompanha o link; so o contrato fechado chega ao banco.
  it('leva a marca da conta no link e devolve na leitura', async () => {
    configure();
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ token, expiresAt: '2026-10-11T12:00:00.000Z' })))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        items: [item],
        expiresAt: '2026-10-11T12:00:00.000Z',
        branding: { marca: 'Atelie Aurora', principal: '#aabbcc', inventado: 'x' },
      })));
    vi.stubGlobal('fetch', fetchMock);

    const created = responseDouble();
    await handler(request({
      action: 'create',
      items: [item],
      branding: { marca: '  Atelie Aurora  ', principal: '#AABBCC', paleta: ['#112233', 'roxo'], extra: 'ignorado' },
    }), created.response);
    expect(created.result.statusCode).toBe(201);
    const sent = JSON.parse(String((fetchMock.mock.calls[0]?.[1] as RequestInit).body));
    expect(sent.p_branding).toEqual({ marca: 'Atelie Aurora', paleta: ['#112233'], principal: '#aabbcc' });

    const read = responseDouble();
    await handler(request({ action: 'read', token }), read.response);
    expect(read.result.body).toMatchObject({ items: [item], branding: { marca: 'Atelie Aurora', principal: '#aabbcc' } });
    expect(JSON.stringify(read.result.body)).not.toContain('inventado');
  });

  it('marca invalida nao impede o link nem aparece na leitura', async () => {
    configure();
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ token, expiresAt: '2026-10-11T12:00:00.000Z' })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ items: [item], expiresAt: '2026-10-11T12:00:00.000Z', branding: { marca: '\u202eAtelie' } })));
    vi.stubGlobal('fetch', fetchMock);

    const created = responseDouble();
    await handler(request({ action: 'create', items: [item], branding: { principal: 'azul', paleta: ['roxo'] } }), created.response);
    expect(created.result.statusCode).toBe(201);
    expect(JSON.parse(String((fetchMock.mock.calls[0]?.[1] as RequestInit).body)).p_branding).toBeNull();

    const read = responseDouble();
    await handler(request({ action: 'read', token }), read.response);
    expect(read.result.body).toEqual({ items: [item], expiresAt: '2026-10-11T12:00:00.000Z' });
  });
  it.each([
    ['kit unitário', [kitItem]],
    ['nome divergente', [kitItem, { ...secondKitItem, kn: 'Outro kit' }]],
    ['quantidade divergente', [kitItem, { ...secondKitItem, q: 30, kq: 30 }]],
    ['colisão avulso-kit', [kitItem, secondKitItem, { id: kitItem.id, q: 20 }]],
    ['alternativa inválida', [{ ...item, d: 'urgent' }]],
    // Z-174: o recado da caixa só anda junto da composição e respeita 140.
    ['recado sem composição', [{ ...item, km: 'recado sem kit' }]],
    ['recado longo demais', [{ ...kitItem, km: 'x'.repeat(141) }, { ...secondKitItem, km: 'x'.repeat(141) }]],
    ['recado com tipo errado', [{ ...kitItem, km: 7 }, secondKitItem]],
  ])('recusa %s antes de consultar o banco', async (_label, items) => {
    configure();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const invalid = responseDouble();
    await handler(request({ action: 'create', items }), invalid.response);
    expect(invalid.result.statusCode).toBe(422); // E-008: referência inválida é erro de campo (422), não de forma (400)
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('Z-174: o recado da caixa chega ao banco junto da composição', async () => {
    configure();
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ token, managementToken: manager, expiresAt: '2026-10-11T12:00:00.000Z' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const created = responseDouble();
    await handler(request({ action: 'create', items: [
      { ...kitItem, km: '  Obrigado por 2026, equipe!  ' },
      { ...secondKitItem, km: '  Obrigado por 2026, equipe!  ' },
    ] }), created.response);

    expect(created.result.statusCode).toBe(201);
    const sent = JSON.parse(String((fetchMock.mock.calls[0]?.[1] as RequestInit).body)) as { p_items: Array<Record<string, unknown>> };
    expect(sent.p_items.map((reference) => reference.km)).toEqual([
      'Obrigado por 2026, equipe!',
      'Obrigado por 2026, equipe!',
    ]);
  });

  it('lê somente referências públicas e trata ausência como 404', async () => {
    configure();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ items: [item], expiresAt: '2026-10-11T12:00:00.000Z' }), { status: 200 })));
    const first = responseDouble();
    await handler(request({ action: 'read', token }), first.response);
    expect(first.result.statusCode).toBe(200);
    expect(first.result.body).toEqual({ items: [item], expiresAt: '2026-10-11T12:00:00.000Z' });

    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response('null', { status: 200 })));
    const second = responseDouble();
    await handler(request({ action: 'read', token }), second.response);
    expect(second.result.statusCode).toBe(404);
  });

  // Z-176b: quem recebeu o link precisa saber de quando e o retrato que esta vendo.
  it('devolve a data de criacao do instantaneo junto com as referencias', async () => {
    configure();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({
      items: [item], expiresAt: '2026-10-11T12:00:00.000Z', createdAt: '2026-09-11T12:00:00.000Z',
    }), { status: 200 })));
    const read = responseDouble();
    await handler(request({ action: 'read', token }), read.response);
    expect(read.result.statusCode).toBe(200);
    expect(read.result.body).toMatchObject({ createdAt: '2026-09-11T12:00:00.000Z' });
  });

  it('revoga apenas com a chave de gestão e não aceita origem ou referências forjadas', async () => {
    configure();
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ revoked: true }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const valid = responseDouble();
    await handler(request({ action: 'revoke', token, managementToken: manager }), valid.response);
    expect(valid.result.statusCode).toBe(200);
    const revokeCall = fetchMock.mock.calls[0];
    if (!revokeCall) throw new Error('A revogação esperada não ocorreu.');
    expect(JSON.parse(String((revokeCall[1] as RequestInit).body)).p_management_token_hash).toMatch(/^[0-9a-f]{64}$/);

    const invalid = responseDouble();
    await handler(request({ action: 'create', items: [{ ...item, id: 'not-a-uuid' }] }), invalid.response);
    expect(invalid.result.statusCode).toBe(422); // E-008: referência inválida é erro de campo (422), não de forma (400)

    const foreign = responseDouble();
    await handler(request({ action: 'read', token }, { headers: { origin: 'https://evil.test' } }), foreign.response);
    expect(foreign.result.statusCode).toBe(403);
  });

  it('aceita somente o deployment Vercel atual em Preview, nunca o domínio de produção', async () => {
    configure();
    vi.stubEnv('VERCEL_ENV', 'preview');
    vi.stubEnv('VERCEL_URL', 'promo-brindes-v1-preview-abc-juca1.vercel.app');
    vi.stubEnv('SITE_PREVIEW_SUPABASE_PROJECT_REF', 'unkaeotwziynruktxizp');
    vi.stubEnv('SITE_SUPABASE_URL', 'https://unkaeotwziynruktxizp.supabase.co');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [item], expiresAt: '2026-10-11T12:00:00.000Z' }), { status: 200 })));
    const allowed = responseDouble();
    await handler(request({ action: 'read', token }, { headers: { origin: 'https://promo-brindes-v1-preview-abc-juca1.vercel.app', 'content-type': 'application/json' } }), allowed.response);
    expect(allowed.result.statusCode).toBe(200);

    const denied = responseDouble();
    await handler(request({ action: 'read', token }, { headers: { origin: 'https://promo-brindes-v1-preview-other.vercel.app', 'content-type': 'application/json' } }), denied.response);
    expect(denied.result.statusCode).toBe(403);

    const production = responseDouble();
    await handler(request({ action: 'read', token }), production.response);
    expect(production.result.statusCode).toBe(403);
  });

  it('exige JSON e limita o payload antes de consultar o banco', async () => {
    configure();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const unsupported = responseDouble();
    await handler(request({ action: 'read', token }, { headers: { origin: 'https://promo-brindes-v1.vercel.app', 'content-type': 'text/plain' } }), unsupported.response);
    expect(unsupported.result.statusCode).toBe(415);

    const oversized = responseDouble();
    await handler(request({ action: 'read', token, padding: 'x'.repeat(33 * 1024) }), oversized.response);
    expect(oversized.result.statusCode).toBe(413);
    expect(fetchMock).not.toHaveBeenCalled();

    const spoofed = responseDouble();
    await handler(request({ action: 'read', token }, { headers: { origin: 'https://promo-brindes-v1.vercel.app', 'content-type': 'application/json-evil' } }), spoofed.response);
    expect(spoofed.result.statusCode).toBe(415);
  });

  it('aceita cinquenta referências válidas no pior envelope e limita leitura por identificador', async () => {
    configure();
    const references = Array.from({ length: 50 }, (_, index) => ({
      id: `${String(index + 1).padStart(8, '0')}-1111-4111-8111-111111111111`,
      q: 999_999,
      c: `Cor ${index} ${'x'.repeat(90)}`.slice(0, 100),
      k: `${String(Math.floor(index / 2) + 100).padStart(8, '0')}-2222-4222-8222-222222222222`,
      kn: `Composição ${Math.floor(index / 2)} ${'y'.repeat(90)}`.slice(0, 100),
      kq: 999_999,
      ku: 1,
    }));
    expect(Buffer.byteLength(JSON.stringify({ action: 'create', items: references }))).toBeGreaterThan(16 * 1024);
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ token, expiresAt: '2030-01-01T00:00:00.000Z' })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ items: [item], expiresAt: '2030-01-01T00:00:00.000Z' })));
    vi.stubGlobal('fetch', fetchMock);
    const created = responseDouble();
    await handler(request({ action: 'create', items: references }), created.response);
    expect(created.result.statusCode).toBe(201);
    const read = responseDouble();
    await handler(request({ action: 'read', token }), read.response);
    expect(read.result.statusCode).toBe(200);
    const readPayload = JSON.parse(String((fetchMock.mock.calls[1]?.[1] as RequestInit).body));
    expect(readPayload.p_identifier_hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('conta a abertura do link de revista sem deixar a estatistica derrubar a leitura (Z-249)', async () => {
    configure();
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ items: [item], expiresAt: '2030-01-01T00:00:00.000Z' })))
      .mockResolvedValueOnce(new Response('null', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const read = responseDouble();
    await handler(request({ action: 'read', token }), read.response);
    expect(read.result.statusCode).toBe(200);
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain('/rest/v1/rpc/increment_magazine_open');
    expect(JSON.parse(String((fetchMock.mock.calls[1]?.[1] as RequestInit).body))).toEqual({ p_token: token });

    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ items: [item], expiresAt: '2030-01-01T00:00:00.000Z' })))
      .mockRejectedValueOnce(new TypeError('socket hang up')));
    const retry = responseDouble();
    await handler(request({ action: 'read', token }), retry.response);
    expect(retry.result.statusCode).toBe(200);
    expect(retry.result.body).toMatchObject({ expiresAt: '2030-01-01T00:00:00.000Z' });
  });

  // Z-243: a marca da conta acompanha o link; so o contrato fechado chega ao banco.
  it('leva a marca da conta no link e devolve na leitura', async () => {
    configure();
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ token, expiresAt: '2026-10-11T12:00:00.000Z' })))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        items: [item],
        expiresAt: '2026-10-11T12:00:00.000Z',
        branding: { marca: 'Atelie Aurora', principal: '#aabbcc', inventado: 'x' },
      })));
    vi.stubGlobal('fetch', fetchMock);

    const created = responseDouble();
    await handler(request({
      action: 'create',
      items: [item],
      branding: { marca: '  Atelie Aurora  ', principal: '#AABBCC', paleta: ['#112233', 'roxo'], extra: 'ignorado' },
    }), created.response);
    expect(created.result.statusCode).toBe(201);
    const sent = JSON.parse(String((fetchMock.mock.calls[0]?.[1] as RequestInit).body));
    expect(sent.p_branding).toEqual({ marca: 'Atelie Aurora', paleta: ['#112233'], principal: '#aabbcc' });

    const read = responseDouble();
    await handler(request({ action: 'read', token }), read.response);
    expect(read.result.body).toMatchObject({ items: [item], branding: { marca: 'Atelie Aurora', principal: '#aabbcc' } });
    expect(JSON.stringify(read.result.body)).not.toContain('inventado');
  });

  it('marca invalida nao impede o link nem aparece na leitura', async () => {
    configure();
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ token, expiresAt: '2026-10-11T12:00:00.000Z' })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ items: [item], expiresAt: '2026-10-11T12:00:00.000Z', branding: { marca: '\u202eAtelie' } })));
    vi.stubGlobal('fetch', fetchMock);

    const created = responseDouble();
    await handler(request({ action: 'create', items: [item], branding: { principal: 'azul', paleta: ['roxo'] } }), created.response);
    expect(created.result.statusCode).toBe(201);
    expect(JSON.parse(String((fetchMock.mock.calls[0]?.[1] as RequestInit).body)).p_branding).toBeNull();

    const read = responseDouble();
    await handler(request({ action: 'read', token }), read.response);
    expect(read.result.body).toEqual({ items: [item], expiresAt: '2026-10-11T12:00:00.000Z' });
  });
  it.each([
    ['q booleano', [{ ...item, q: true }]],
    ['q texto', [{ ...item, q: '5' }]],
    ['q zero', [{ ...item, q: 0 }]],
    ['q acima do teto', [{ ...item, q: 1_000_000 }]],
    ['id que não é uuid', [{ ...item, id: 'abc' }]],
    ['id numérico', [{ ...item, id: 123 }]],
    ['variante numérica', [{ ...item, v: 7 }]],
    // Kit com dois componentes válidos: só a checagem de tipo de `kq` pode recusar este envio.
    ['kit com kq texto', [{ ...kitItem, kq: '60' }, secondKitItem]],
  ])('recusa %s com 422 sem coerção nem consulta ao banco (E-008)', async (_label, items) => {
    configure();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await handler(request({ action: 'create', items }), response);
    expect(result.statusCode).toBe(422);
    expect(result.body).toMatchObject({ error: 'invalid_shared_selection' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('ação desconhecida responde 422 e GET responde 405 com Allow (E-029)', async () => {
    configure();
    vi.stubGlobal('fetch', vi.fn());
    const action = responseDouble();
    await handler(request({ action: 'delete', token }), action.response);
    expect(action.result.statusCode).toBe(422);
    expect(action.result.body).toMatchObject({ error: 'invalid_shared_selection_action' });
    const get = responseDouble();
    await handler(request(undefined, { method: 'GET' }), get.response);
    expect(get.result.statusCode).toBe(405);
    expect(get.result.headers.get('Allow')).toBe('POST');
  });

  it('corpo lista responde 400 de forma e falha de rede responde 503 sem vazar detalhe (E-029)', async () => {
    configure();
    const list = responseDouble();
    vi.stubGlobal('fetch', vi.fn());
    await handler(request([]), list.response);
    expect(list.result.statusCode).toBe(400);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('socket hang up')));
    const crash = responseDouble();
    await handler(request({ action: 'read', token }), crash.response);
    expect(crash.result.statusCode).toBe(503);
    expect(JSON.stringify(crash.result.body)).not.toContain('socket');
  });
});

// Z-194: o logo do titular so acompanha o link com consentimento explicito e
// volta para a revista como URL assinada e curta do proprio servico.
const logoAsset = '66666666-6666-4666-8666-666666666666';
const logoPath = 'brand-kit/66666666-6666-4666-8666-666666666666/logo.png';

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

function logoFetchMock(options: { locator?: unknown; signedUrl?: string; signStatus?: number } = {}) {
  return vi.fn<typeof fetch>(async (input) => {
    const url = String(input);
    if (url.includes('/rpc/get_site_shared_selection_logo')) return jsonResponse(options.locator ?? null);
    if (url.includes('/rpc/get_site_shared_selection')) {
      return jsonResponse({
        items: [item],
        expiresAt: '2030-01-01T00:00:00.000Z',
        branding: { marca: 'Atelie Aurora', logo: logoAsset },
      });
    }
    if (url.includes('/storage/v1/object/sign/')) {
      if (options.signStatus) return jsonResponse({ message: 'storage indisponivel' }, options.signStatus);
      return jsonResponse({
        signedURL: options.signedUrl ?? `/object/sign/customer-briefing-assets/${logoPath}?token=abc`,
      });
    }
    if (url.includes('/rpc/increment_magazine_open')) return jsonResponse(null);
    throw new Error(`fetch inesperado: ${url}`);
  });
}

describe('logo do titular no link de revista (Z-194)', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('envia o consentimento junto da marca quando a pessoa marca a caixa', async () => {
    configure();
    const fetchMock = vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ token, expiresAt: '2026-10-11T12:00:00.000Z' }), { status: 200 },
    ));
    vi.stubGlobal('fetch', fetchMock);
    const created = responseDouble();

    await handler(request({
      action: 'create',
      items: [item],
      branding: { marca: 'Atelie Aurora', logo: logoAsset },
      logoConsent: true,
    }), created.response);

    expect(created.result.statusCode).toBe(201);
    const sent = JSON.parse(String((fetchMock.mock.calls[0]?.[1] as RequestInit).body));
    expect(sent.p_logo_consent).toBe(true);
    expect(sent.p_branding).toEqual({ marca: 'Atelie Aurora', logo: logoAsset });
  });

  it('sem a caixa marcada, ou com valor que nao e booleano, o consentimento vai falso', async () => {
    configure();
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(
      JSON.stringify({ token, expiresAt: '2026-10-11T12:00:00.000Z' }), { status: 200 },
    ));
    vi.stubGlobal('fetch', fetchMock);

    const unmarked = responseDouble();
    await handler(request({ action: 'create', items: [item], branding: { marca: 'Atelie Aurora', logo: logoAsset } }),
      unmarked.response);
    expect(unmarked.result.statusCode).toBe(201);
    expect(JSON.parse(String((fetchMock.mock.calls[0]?.[1] as RequestInit).body)).p_logo_consent).toBe(false);

    const forged = responseDouble();
    await handler(request({
      action: 'create',
      items: [item],
      branding: { marca: 'Atelie Aurora', logo: logoAsset },
      logoConsent: 'true',
    }), forged.response);
    expect(forged.result.statusCode).toBe(201);
    expect(JSON.parse(String((fetchMock.mock.calls[1]?.[1] as RequestInit).body)).p_logo_consent).toBe(false);
  });

  it('devolve o logo autorizado como URL assinada curta do proprio servico', async () => {
    configure();
    const fetchMock = logoFetchMock({ locator: { bucket: 'customer-briefing-assets', path: logoPath } });
    vi.stubGlobal('fetch', fetchMock);
    const read = responseDouble();

    await handler(request({ action: 'read', token }), read.response);

    expect(read.result.statusCode).toBe(200);
    expect(read.result.body).toMatchObject({
      items: [item],
      branding: { marca: 'Atelie Aurora', logo: logoAsset },
      logoUrl: `https://xlzmclcjdncjfdrjxclt.supabase.co/storage/v1/object/sign/customer-briefing-assets/${logoPath}?token=abc`,
    });
    const signCall = fetchMock.mock.calls.find(([url]) => String(url).includes('/storage/v1/object/sign/'));
    if (!signCall) throw new Error('A assinatura do logo nao foi pedida.');
    expect(String(signCall[0])).toBe(
      `https://xlzmclcjdncjfdrjxclt.supabase.co/storage/v1/object/sign/customer-briefing-assets/${logoPath}`,
    );
    expect(JSON.parse(String((signCall[1] as RequestInit).body))).toEqual({ expiresIn: 600 });
    expect((signCall[1] as RequestInit).headers).toMatchObject({
      apikey: `sb_secret_${'x'.repeat(40)}`,
    });
  });

  it('recusa arquivo fora do bucket ou caminho suspeito sem pedir assinatura', async () => {
    configure();
    for (const locator of [
      { bucket: 'outro-bucket', path: logoPath },
      { bucket: 'customer-briefing-assets', path: '../etc/passwd' },
      { bucket: 'customer-briefing-assets', path: 'curto.png' },
    ]) {
      const fetchMock = logoFetchMock({ locator });
      vi.stubGlobal('fetch', fetchMock);
      const read = responseDouble();
      await handler(request({ action: 'read', token }), read.response);
      expect(read.result.statusCode).toBe(200);
      expect(read.result.body).not.toHaveProperty('logoUrl');
      expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/storage/v1/object/sign/'))).toBe(false);
    }
  });

  it('falha fechado quando a assinatura do storage nao responde', async () => {
    configure();
    vi.stubGlobal('fetch', logoFetchMock({
      locator: { bucket: 'customer-briefing-assets', path: logoPath },
      signStatus: 500,
    }));
    const read = responseDouble();
    await handler(request({ action: 'read', token }), read.response);
    expect(read.result.statusCode).toBe(200);
    expect(read.result.body).not.toHaveProperty('logoUrl');
    expect(JSON.stringify(read.result.body)).not.toContain('logo.png');
  });
});

describe('reação de quem aprova o link (Z-217)', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('grava o aprovo pelo token e devolve quando foi salvo', async () => {
    configure();
    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.includes('/rpc/record_approval_event')) return jsonResponse({ savedAt: '2026-12-25T22:00:00.000Z' }, 200);
      throw new Error(`fetch inesperado: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    const created = responseDouble();

    await handler(request({ action: 'approval-response', token, acao: 'aprovo', nome: '  Ana  ' }), created.response);

    expect(created.result.statusCode).toBe(201);
    expect(created.result.body).toEqual({ savedAt: '2026-12-25T22:00:00.000Z' });
    const call = fetchMock.mock.calls[0];
    expect(String(call?.[0])).toContain('/rest/v1/rpc/record_approval_event');
    expect(JSON.parse(String(call?.[1]?.body))).toEqual({ p_token: token, p_acao: 'aprovo', p_nome_opcional: 'Ana' });
  });

  it('recusa ação fora da lista antes de falar com o banco', async () => {
    configure();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const created = responseDouble();

    await handler(request({ action: 'approval-response', token, acao: 'aprovado' }), created.response);

    expect(created.result.statusCode).toBe(422);
    expect(created.result.body).toMatchObject({ error: 'invalid_approval_action' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('responde 404 quando o link não existe mais', async () => {
    configure();
    vi.stubGlobal('fetch', vi.fn<typeof fetch>(async () => jsonResponse({ code: 'P0002', message: 'unknown_selection' }, 404)));
    const created = responseDouble();

    await handler(request({ action: 'approval-response', token, acao: 'aprovo' }), created.response);

    expect(created.result.statusCode).toBe(404);
    expect(created.result.body).toMatchObject({ error: 'shared_selection_not_found' });
  });

  it('lê quem já respondeu pelo mesmo token', async () => {
    configure();
    const eventos = [{ acao: 'aprovo', nome: 'Ana', em: '2026-12-25T22:00:00.000Z' }];
    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.includes('/rpc/approval_events_for_token')) return jsonResponse({ eventos }, 200);
      throw new Error(`fetch inesperado: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    const created = responseDouble();

    await handler(request({ action: 'approval-responses', token }), created.response);

    expect(created.result.statusCode).toBe(200);
    expect(created.result.body).toEqual({ eventos });
  });
});

describe('de quem é o link (vínculo com o pedido)', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
  const chave = '99999999-9999-4999-8999-999999999999';
  const corpo = { action: 'link-request', requestId: '55555555-5555-4555-8555-555555555555', clientRequestId: 'envio-000001', links: [{ token, managementToken: chave }] };

  it('manda ao banco o hash da chave, nunca a chave, e responde sem contar nada', async () => {
    configure();
    const fetchMock = vi.fn<typeof fetch>(async () => jsonResponse(1, 200));
    vi.stubGlobal('fetch', fetchMock);
    const { response, result } = responseDouble();
    await handler(request(corpo), response);
    expect(result.statusCode).toBe(200);
    expect(result.body).toEqual({ ok: true });
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/rpc/link_site_shared_selections');
    const enviado = String(fetchMock.mock.calls[0]?.[1]?.body);
    expect(enviado).not.toContain(chave);
    expect(JSON.parse(enviado)).toMatchObject({ p_request_id: corpo.requestId, p_client_request_id: 'envio-000001', p_links: [{ token, managementTokenHash: expect.stringMatching(/^[0-9a-f]{64}$/) }] });
  });

  it.each([
    ['sem links', { ...corpo, links: [] }],
    ['chave malformada', { ...corpo, links: [{ token, managementToken: 'x' }] }],
    ['pedido malformado', { ...corpo, requestId: 'x' }],
    ['link nulo', { ...corpo, links: [null] }],
  ])('recusa %s antes de falar com o banco', async (_caso, invalido) => {
    configure();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { response, result } = responseDouble();
    await handler(request(invalido), response);
    expect(result.statusCode).toBe(422);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
