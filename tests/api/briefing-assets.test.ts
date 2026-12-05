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
  // O front publica a chave publicável na variável VITE_*: o teste precisa
  // controlá-la, senão herda a do shell e o resultado muda por máquina.
  vi.stubEnv('VITE_SITE_SUPABASE_PUBLISHABLE_KEY', '');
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
    // D11: o objeto e lido INTEIRO, sem Range. O metadado a remover pode estar
    // depois dos 1024 bytes que a assinatura confere.
    expect((fetchMock.mock.calls[1]?.[1] as RequestInit).headers).not.toHaveProperty('Range');
    // Este PNG nao tem metadado nenhum, entao nao houve regravacao: a chamada 2
    // ja e a confirmacao, agora com o tamanho do arquivo saneado.
    expect(fetchMock.mock.calls[2]?.[0]).toContain('/rpc/confirm_site_briefing_asset_sanitized');
    expect(JSON.parse(String((fetchMock.mock.calls[2]?.[1] as RequestInit).body))).toMatchObject({
      p_id: assetId, p_storage_path: path, p_sanitized_size_bytes: png.byteLength,
    });
    expect(fetchMock.mock.calls[3]?.[0]).toBe(fetchMock.mock.calls[1]?.[0]);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('D11: JPEG com GPS e autor e regravado limpo antes de ser marcado como verificado', async () => {
    configure();
    const ASCII = new TextEncoder();
    const join = (...parts: Uint8Array[]) => {
      const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
      let at = 0;
      for (const part of parts) { out.set(part, at); at += part.length; }
      return out;
    };
    const segment = (marker: number, payload: Uint8Array) => join(
      Uint8Array.of(0xff, marker, ((payload.length + 2) >> 8) & 0xff, (payload.length + 2) & 0xff),
      payload,
    );
    // EXIF big-endian com Orientation=6, Artist e ponteiro de GPS.
    const artist = ASCII.encode('Fulano Fotografo\0');
    const ifdBytes = 2 + 3 * 12 + 4;
    const artistOffset = 8 + ifdBytes;
    const exif = join(
      ASCII.encode('Exif\0\0'),
      Uint8Array.of(0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08),
      Uint8Array.of(0x00, 0x03),
      Uint8Array.of(0x01, 0x12, 0x00, 0x03, 0x00, 0x00, 0x00, 0x01, 0x00, 0x06, 0x00, 0x00),
      Uint8Array.of(0x01, 0x3b, 0x00, 0x02, 0x00, 0x00, 0x00, artist.length,
        (artistOffset >>> 24) & 0xff, (artistOffset >>> 16) & 0xff, (artistOffset >>> 8) & 0xff, artistOffset & 0xff),
      Uint8Array.of(0x88, 0x25, 0x00, 0x04, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x7f),
      Uint8Array.of(0x00, 0x00, 0x00, 0x00),
      artist,
    );
    const scan = Uint8Array.of(0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0xaa, 0xff, 0xd9);
    const sujo = join(Uint8Array.of(0xff, 0xd8), segment(0xe1, exif), scan);

    const calls: Array<{ url: string; init?: RequestInit }> = [];
    let armazenado = sujo;
    const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
      const href = String(url);
      calls.push({ url: href, init });
      if (href.includes('/rpc/get_my_briefing_asset_verification')) {
        return new Response(JSON.stringify({ ...candidate('image/jpeg'), path: path.replace(/\.png$/, '.jpg'), sizeBytes: sujo.byteLength }), { status: 200 });
      }
      if (href.includes('/rpc/confirm_site_briefing_asset_sanitized')) {
        return new Response(JSON.stringify('2026-12-02T12:00:00.000Z'), { status: 200 });
      }
      if (init?.method === 'PUT') {
        armazenado = new Uint8Array(init.body as ArrayBuffer);
        return new Response('{}', { status: 200 });
      }
      return new Response(armazenado, { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const current = responseDouble();
    await handler(request(), current.response);
    expect(current.result.statusCode).toBe(200);
    expect(current.result.body).toEqual({ verifiedAt: '2026-12-02T12:00:00.000Z' });

    // O objeto no bucket perdeu o autor e o GPS, e ficou menor.
    expect(Buffer.from(armazenado).includes(Buffer.from('Fulano Fotografo'))).toBe(false);
    expect(armazenado.byteLength).toBeLessThan(sujo.byteLength);
    // A regravacao usou PUT com o Content-Type exato do anexo.
    const put = calls.find((call) => call.init?.method === 'PUT');
    expect(put).toBeDefined();
    expect(put!.init?.headers).toMatchObject({ 'Content-Type': 'image/jpeg' });
    // A confirmacao recebeu o tamanho do arquivo LIMPO, nao o reservado.
    const confirma = calls.find((call) => call.url.includes('/rpc/confirm_site_briefing_asset_sanitized'));
    expect(JSON.parse(String(confirma!.init?.body))).toMatchObject({ p_sanitized_size_bytes: armazenado.byteLength });
    // A regravacao vem ANTES da confirmacao: nunca ha anexo verificado com GPS no bucket.
    expect(calls.indexOf(put!)).toBeLessThan(calls.indexOf(confirma!));
  });

  it('D11: anexo que muda durante a verificacao e descartado pela segunda limpeza', async () => {
    configure();
    const ASCII = new TextEncoder();
    const limpo = Uint8Array.of(0xff, 0xd8, 0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0xaa, 0xff, 0xd9);
    const comComentario = (() => {
      const comment = ASCII.encode('camera Canon EOS');
      const out = new Uint8Array(limpo.length + comment.length + 4);
      out.set(limpo.subarray(0, 2), 0);
      out.set(Uint8Array.of(0xff, 0xfe, ((comment.length + 2) >> 8) & 0xff, (comment.length + 2) & 0xff), 2);
      out.set(comment, 6);
      out.set(limpo.subarray(2), 6 + comment.length);
      return out;
    })();
    let leituras = 0;
    const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
      const href = String(url);
      if (href.includes('/rpc/get_my_briefing_asset_verification')) {
        return new Response(JSON.stringify({ ...candidate('image/jpeg'), path: path.replace(/\.png$/, '.jpg'), sizeBytes: limpo.byteLength }), { status: 200 });
      }
      if (href.includes('/rpc/confirm_site_briefing_asset_sanitized')) return new Response(JSON.stringify('2026-12-02T12:00:00.000Z'), { status: 200 });
      if (href.includes('/rpc/reject_site_briefing_asset_verification')) return new Response('true', { status: 200 });
      if (init?.method === 'PUT' || init?.method === 'DELETE') return new Response('{}', { status: 200 });
      leituras += 1;
      // 1a leitura: limpo (nada a remover). 2a leitura, depois do bloqueio:
      // alguem escreveu metadado no objeto.
      return new Response(leituras === 1 ? limpo : comComentario, { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const current = responseDouble();
    await handler(request(), current.response);
    expect(current.result.statusCode).toBe(422);
    expect(current.result.body).toMatchObject({ error: 'briefing_asset_signature_mismatch' });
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
