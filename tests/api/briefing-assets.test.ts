import { afterEach, describe, expect, it, vi } from 'vitest';
import handler from '../../api/briefing-assets.js';
import { matchesDeclaredFileSignature, readSignaturePrefix } from '../../api/_lib/fileSignatures.js';
import type { ApiRequest, ApiResponse } from '../../api/_lib/leadHandler.js';

const assetId = '11111111-1111-4111-8111-111111111111';
const path = `22222222-2222-4222-8222-222222222222/${assetId}.png`;

function responseDouble() {
  const result = { headers: new Map<string, string>(), statusCode: 0, body: undefined as unknown };
  const response: ApiResponse = {
    setHeader(name, value) { result.headers.set(name, value); },
    status(code) { result.statusCode = code; return response; },
    json(body) { result.body = body; },
  };
  return { result, response };
}

function request(overrides: Partial<ApiRequest> = {}): ApiRequest {
  return {
    method: 'POST',
    headers: { origin: 'https://promo-brindes-v1.vercel.app', authorization: `Bearer ${'a'.repeat(40)}`, 'content-type': 'application/json' },
    body: { assetId },
    ...overrides,
  };
}

function configure() {
  vi.stubEnv('SITE_PUBLIC_ORIGIN', 'https://promo-brindes-v1.vercel.app');
  vi.stubEnv('SITE_SUPABASE_URL', 'https://xlzmclcjdncjfdrjxclt.supabase.co');
  vi.stubEnv('SITE_SUPABASE_SECRET_KEY', `sb_secret_${'x'.repeat(40)}`);
  vi.stubEnv('SITE_REQUEST_HASH_SALT', 'salt-de-testes-com-mais-de-32-caracteres');
}

function candidate(mimeType = 'image/png') {
  const extension = mimeType === 'application/pdf' ? 'pdf' : 'png';
  return { id: assetId, bucket: 'customer-briefing-assets', path: path.replace(/\.png$/, `.${extension}`), mimeType, sizeBytes: 2048 };
}

describe('inspeção server-side de anexos privados', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('estouro do limite devolve 429, não "arquivo não encontrado"', async () => {
    configure();
    // P0001 de site_private.consume_rate_limit em
    // get_my_briefing_asset_verification, como o PostgREST o devolve.
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ code: 'P0001', message: 'rate_limit_exceeded' }), { status: 400 }));
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await handler(request(), response);
    expect(result.statusCode).toBe(429);
    expect(result.body).toMatchObject({ error: 'briefing_asset_rate_limited' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('sessão que expira entre o upload e a verificação devolve 401, não "arquivo não encontrado"', async () => {
    configure();
    // O JWT era válido quando o anexo subiu e expirou antes desta chamada; o
    // PostgREST recusa a RPC do titular com 401, e o 403 aparece quando a RLS
    // nega depois de uma troca de sessão. Responder 404 aqui mandaria o cliente
    // reenviar um arquivo que já está no bucket, e o 503 esconderia a causa.
    for (const status of [401, 403]) {
      const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ code: 'PGRST301', message: 'JWT expired' }), { status }));
      vi.stubGlobal('fetch', fetchMock);
      const current = responseDouble();
      await handler(request(), current.response);
      expect(current.result.statusCode).toBe(401);
      expect(current.result.body).toMatchObject({ error: 'authentication_required' });
      // E nada é lido no Storage com a credencial de serviço depois de uma
      // sessão recusada.
      expect(fetchMock).toHaveBeenCalledTimes(1);
    }
  });

  it('confirma um PNG somente depois de ler a assinatura no Storage privado', async () => {
    configure();
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(candidate()), { status: 200 }))
      .mockResolvedValueOnce(new Response(png, { status: 206 }))
      .mockResolvedValueOnce(new Response(JSON.stringify('2026-09-22T12:00:00.000Z'), { status: 200 }))
      .mockResolvedValueOnce(new Response(png, { status: 206 }));
    vi.stubGlobal('fetch', fetchMock);
    const current = responseDouble();
    await handler(request(), current.response);
    expect(current.result.statusCode).toBe(200);
    expect(current.result.body).toEqual({ verifiedAt: '2026-09-22T12:00:00.000Z' });
    expect(fetchMock.mock.calls[1]?.[0]).toContain('/storage/v1/object/authenticated/customer-briefing-assets/');
    expect((fetchMock.mock.calls[1]?.[1] as RequestInit).headers).toMatchObject({ Range: 'bytes=0-1023' });
    expect(JSON.parse(String((fetchMock.mock.calls[2]?.[1] as RequestInit).body))).toMatchObject({ p_id: assetId, p_storage_path: path });
    expect(fetchMock.mock.calls[3]?.[0]).toBe(fetchMock.mock.calls[1]?.[0]);
  });

  it('E-060: a consulta com o JWT do titular manda a chave publicavel como apikey, nao a credencial de servico', async () => {
    configure();
    const publishable = `sb_publishable_${'p'.repeat(40)}`;
    vi.stubEnv('VITE_SITE_SUPABASE_PUBLISHABLE_KEY', publishable);
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(candidate()), { status: 200 }))
      .mockResolvedValueOnce(new Response(png, { status: 206 }))
      .mockResolvedValueOnce(new Response(JSON.stringify('2026-09-22T12:00:00.000Z'), { status: 200 }))
      .mockResolvedValueOnce(new Response(png, { status: 206 }));
    vi.stubGlobal('fetch', fetchMock);
    const current = responseDouble();
    await handler(request(), current.response);
    expect(current.result.statusCode).toBe(200);
    const lookupHeaders = (fetchMock.mock.calls[0]?.[1] as RequestInit).headers as Record<string, string>;
    expect(lookupHeaders.apikey).toBe(publishable);
    expect(lookupHeaders.apikey).not.toContain('sb_secret_');
    // O papel vem do JWT do titular: get_my_briefing_asset_verification e
    // grant ... to authenticated, nao a site_api nem a service_role.
    expect(lookupHeaders.Authorization).toBe(`Bearer ${'a'.repeat(40)}`);
    // A confirmacao server-side (chamada 2) continua administrativa.
    expect((fetchMock.mock.calls[2]?.[1] as RequestInit).headers).toMatchObject({ apikey: `sb_secret_${'x'.repeat(40)}` });
  });

  it('E-060: sem a chave publicavel publicada, recua para a credencial de servico e avisa', async () => {
    configure();
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(candidate()), { status: 200 }))
      .mockResolvedValueOnce(new Response(png, { status: 206 }))
      .mockResolvedValueOnce(new Response(JSON.stringify('2026-09-22T12:00:00.000Z'), { status: 200 }))
      .mockResolvedValueOnce(new Response(png, { status: 206 }));
    vi.stubGlobal('fetch', fetchMock);
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const current = responseDouble();
    await handler(request(), current.response);
    expect(current.result.statusCode).toBe(200);
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).headers).toMatchObject({ apikey: `sb_secret_${'x'.repeat(40)}` });
    expect(warnSpy).toHaveBeenCalledWith('site_user_call_without_publishable_key', { endpoint: 'briefing-assets' });
  });

  it('remove blob e metadado pelo caminho server-side quando o conteúdo contradiz o MIME declarado', async () => {
    configure();
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(candidate()), { status: 200 }))
      .mockResolvedValueOnce(new Response('<svg onload="alert(1)"></svg>', { status: 206 }))
      .mockResolvedValueOnce(new Response('true', { status: 200 }))
      .mockResolvedValueOnce(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const current = responseDouble();
    await handler(request(), current.response);
    expect(current.result.statusCode).toBe(422);
    expect(current.result.body).toMatchObject({ error: 'briefing_asset_signature_mismatch' });
    expect(fetchMock.mock.calls[2]?.[0]).toContain('/rpc/reject_site_briefing_asset_verification');
    expect(JSON.parse(String((fetchMock.mock.calls[2]?.[1] as RequestInit).body))).toEqual({ p_id: assetId, p_storage_path: path });
    expect(fetchMock.mock.calls[3]?.[0]).toBe('https://xlzmclcjdncjfdrjxclt.supabase.co/storage/v1/object/customer-briefing-assets');
    expect((fetchMock.mock.calls[3]?.[1] as RequestInit).method).toBe('DELETE');
  });

  it('descarta uma reserva PDF legada sem sequer interpretar o conteúdo', async () => {
    configure();
    const legacy = candidate('application/pdf');
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(legacy), { status: 200 }))
      .mockResolvedValueOnce(new Response('true', { status: 200 }))
      .mockResolvedValueOnce(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const current = responseDouble();

    await handler(request(), current.response);

    expect(current.result.statusCode).toBe(422);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[1]?.[0]).toContain('/rpc/reject_site_briefing_asset_verification');
    expect(JSON.parse(String((fetchMock.mock.calls[1]?.[1] as RequestInit).body))).toEqual({ p_id: assetId, p_storage_path: legacy.path });
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/storage/v1/object/authenticated/'))).toBe(false);
  });

  it.each([
    ['origem de fora', () => request({ headers: { origin: 'https://evil.test', authorization: `Bearer ${'a'.repeat(40)}`, 'content-type': 'application/json' } }), 403, 'origin_not_allowed'],
    ['sem sessão', () => request({ headers: { origin: 'https://promo-brindes-v1.vercel.app', 'content-type': 'application/json' } }), 401, 'authentication_required'],
    ['ID com caminho', () => request({ body: { assetId: '../objeto' } }), 422, 'invalid_briefing_asset'],
    ['ID numérico', () => request({ body: { assetId: 42 } }), 422, 'invalid_briefing_asset'],
    ['conteúdo text/plain', () => request({ headers: { origin: 'https://promo-brindes-v1.vercel.app', authorization: `Bearer ${'a'.repeat(40)}`, 'content-type': 'text/plain' } }), 415, 'unsupported_media_type'],
    ['corpo acima do limite', () => request({ body: { assetId, padding: 'x'.repeat(20_000) } }), 413, 'payload_too_large'],
  ] as const)('%s responde status e código exatos antes de acessar o banco (E-009/E-030)', async (_label, build, status, error) => {
    configure();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const current = responseDouble();
    await handler(build(), current.response);
    expect(current.result.statusCode).toBe(status);
    expect(current.result.body).toMatchObject({ error });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('não confirma arquivo ausente nem caminho forjado retornado pelo backend', async () => {
    configure();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ ...candidate(), path: '../forjado.png' }), { status: 200 })));
    const current = responseDouble();
    await handler(request(), current.response);
    expect(current.result.statusCode).toBe(404);
  });

  it('é idempotente e não relê o blob quando a inspeção já foi confirmada', async () => {
    configure();
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({
      ...candidate(), verifiedAt: '2026-09-22T12:00:00.000Z',
    }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const current = responseDouble();
    await handler(request(), current.response);
    expect(current.result.statusCode).toBe(200);
    expect(current.result.body).toEqual({ verifiedAt: '2026-09-22T12:00:00.000Z' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('descarta uma substituição ocorrida entre a leitura e o bloqueio do objeto', async () => {
    configure();
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(candidate()), { status: 200 }))
      .mockResolvedValueOnce(new Response(png, { status: 206 }))
      .mockResolvedValueOnce(new Response(JSON.stringify('2026-09-22T12:00:00.000Z'), { status: 200 }))
      .mockResolvedValueOnce(new Response('<svg onload="alert(1)"></svg>', { status: 206 }))
      .mockResolvedValueOnce(new Response('true', { status: 200 }))
      .mockResolvedValueOnce(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const current = responseDouble();

    await handler(request(), current.response);

    expect(current.result.statusCode).toBe(422);
    expect(current.result.body).toMatchObject({ error: 'briefing_asset_signature_mismatch' });
    expect(fetchMock.mock.calls[4]?.[0]).toContain('/rpc/reject_site_briefing_asset_verification');
    expect(fetchMock.mock.calls[5]?.[0]).toContain('/storage/v1/object/customer-briefing-assets');
  });

  it('falha fechada quando não consegue remover a reserva inválida', async () => {
    configure();
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(candidate()), { status: 200 }))
      .mockResolvedValueOnce(new Response('<svg onload="alert(1)"></svg>', { status: 206 }))
      .mockResolvedValueOnce(new Response('false', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const current = responseDouble();

    await handler(request(), current.response);

    expect(current.result.statusCode).toBe(503);
    expect(current.result.body).toMatchObject({ error: 'briefing_asset_verification_unavailable' });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});

describe('assinaturas de arquivo', () => {
  it.each([
    ['image/png', new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
    ['image/jpeg', new Uint8Array([0xff, 0xd8, 0xff, 0xe0])],
    ['image/webp', new TextEncoder().encode('RIFF0000WEBP')],
  ])('reconhece %s', (mimeType, bytes) => {
    expect(matchesDeclaredFileSignature(mimeType, bytes)).toBe(true);
  });

  it('recusa PDF até existir análise estrutural isolada', () => {
    const polyglot = new TextEncoder().encode('<script>alert(1)</script>\n%PDF-1.7');
    expect(matchesDeclaredFileSignature('application/pdf', polyglot)).toBe(false);
    expect(matchesDeclaredFileSignature('application/pdf', new TextEncoder().encode('%PDF-1.7'))).toBe(false);
    expect(matchesDeclaredFileSignature('application/pdf', new TextEncoder().encode('%PDF-1.7\n/Open#41ction'))).toBe(false);
  });

  it('limita a leitura a 1 KiB mesmo quando a resposta é maior', async () => {
    const bytes = await readSignaturePrefix(new Response(new Uint8Array(4096).fill(65)));
    expect(bytes).toHaveLength(1024);
  });
});
