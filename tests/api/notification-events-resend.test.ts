import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHmac } from 'node:crypto';
import handler, { MAX_WEBHOOK_BODY_BYTES } from '../../api/notification-events-resend.js';

const SECRET = `whsec_${Buffer.from('resend-webhook-test-secret-0001').toString('base64')}`;
const DELIVERY_ID = 'a2d52926-96ef-4d72-a5e6-da3d8daed7b4';
// E-026: o handler compara o svix-timestamp com o relógio do processo e não
// expõe `now`. Sem instante fixo, o timestamp calculado na montagem da
// requisição podia envelhecer durante uma execução lenta e virar 401 num teste
// que deveria passar.
const NOW_MS = Date.UTC(2026, 10, 22, 12, 0, 0);
const NOW_SECONDS = Math.floor(NOW_MS / 1000);
const OUTRO_SEGREDO = `whsec_${Buffer.from('outro-segredo-de-webhook-0002').toString('base64')}`;

function svixDigest(id: string, timestamp: string, rawBody: string, secret: string): string {
  const key = Buffer.from(secret.slice('whsec_'.length), 'base64');
  return `v1,${createHmac('sha256', key).update(`${id}.${timestamp}.${rawBody}`).digest('base64')}`;
}

function configureEnv() {
  vi.stubEnv('SITE_SUPABASE_URL', 'https://xlzmclcjdncjfdrjxclt.supabase.co');
  vi.stubEnv('SITE_SUPABASE_SECRET_KEY', `sb_secret_${'x'.repeat(40)}`);
  vi.stubEnv('SITE_REQUEST_HASH_SALT', 'salt-de-testes-com-mais-de-32-caracteres');
  vi.stubEnv('RESEND_WEBHOOK_SECRET', SECRET);
}

function signedRequest(payload: unknown, overrides: { id?: string; timestamp?: string; signature?: string; rawBody?: string; contentLength?: string; version?: string } = {}): Request {
  const rawBody = overrides.rawBody ?? JSON.stringify(payload);
  const id = overrides.id ?? 'msg_test_1';
  const timestamp = overrides.timestamp ?? String(NOW_SECONDS);
  const signature = overrides.signature ?? svixDigest(id, timestamp, rawBody, SECRET);
  return new Request('https://example.test/api/notification-events-resend', {
    method: 'POST',
    headers: {
      'svix-id': id, 'svix-timestamp': timestamp, 'svix-signature': signature, 'content-type': 'application/json',
      ...(overrides.contentLength ? { 'content-length': overrides.contentLength } : {}),
      ...(overrides.version ? { 'x-webhook-version': overrides.version } : {}),
    },
    body: rawBody,
  });
}

describe('api/notification-events-resend (Etapa 30)', () => {
  // shouldAdvanceTime mantém os await do handler funcionando com o relógio preso.
  beforeEach(() => { vi.useFakeTimers({ shouldAdvanceTime: true }); vi.setSystemTime(NOW_MS); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('rejeita método diferente de POST', async () => {
    configureEnv();
    const response = await handler.fetch(new Request('https://example.test/api/notification-events-resend', { method: 'GET' }));
    expect(response.status).toBe(405);
    expect(response.headers.get('Allow')).toBe('POST');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });

  it('responde 503 quando o segredo do webhook não está configurado', async () => {
    vi.stubEnv('RESEND_WEBHOOK_SECRET', '');
    const response = await handler.fetch(signedRequest({ type: 'email.delivered', data: { email_id: 'em_1' } }));
    expect(response.status).toBe(503);
  });

  it('rejeita assinatura ausente ou inválida sem chamar o banco', async () => {
    configureEnv();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const response = await handler.fetch(signedRequest({ type: 'email.delivered', data: { email_id: 'em_1' } }, { signature: 'v1,invalido' }));
    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejeita timestamp fora da tolerância de replay', async () => {
    configureEnv();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const staleTimestamp = String(NOW_SECONDS - 600);
    const response = await handler.fetch(signedRequest({ type: 'email.delivered', data: { email_id: 'em_1' } }, { timestamp: staleTimestamp }));
    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('ignora tipos de evento fora de interesse sem chamar o banco', async () => {
    configureEnv();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const response = await handler.fetch(signedRequest({ type: 'email.sent', data: { email_id: 'em_1' } }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, applied: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // E-011: o formato do evento é declarado em Zod; tipo errado em qualquer
  // campo aninhado continua respondendo 400 invalid_payload sem tocar o banco.
  it.each([
    ['type numérico', { type: 42, data: { email_id: 'em_1' } }],
    ['created_at numérico', { type: 'email.sent', created_at: 1, data: { email_id: 'em_1' } }],
    ['data que não é objeto', { type: 'email.sent', data: 'x' }],
    ['email_id numérico', { type: 'email.delivered', data: { email_id: 7 } }],
    ['bounce que não é objeto', { type: 'email.bounced', data: { email_id: 'em_1', bounce: 'x' } }],
    ['bounce.type numérico', { type: 'email.bounced', data: { email_id: 'em_1', bounce: { type: 1 } } }],
  ])('E-011: %s responde 400 invalid_payload sem chamar o banco', async (_label, payload) => {
    configureEnv();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const response = await handler.fetch(signedRequest(payload));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'invalid_payload', message: 'O evento não segue o formato do provedor.' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['email.delivered', 'delivered'],
    ['email.complained', 'complained'],
  ])('%s assinado corretamente chama a RPC com o evento mapeado', async (type, eventType) => {
    configureEnv();
    const fetchMock = vi.fn(async (_url: string | URL, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      expect(body.p_provider).toBe('resend');
      expect(body.p_provider_message_id).toBe('em_42');
      expect(body.p_event_type).toBe(eventType);
      return new Response(JSON.stringify({ applied: true, deliveryId: DELIVERY_ID, reason: null }), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const response = await handler.fetch(signedRequest({ type, data: { email_id: 'em_42' } }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, applied: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  // E-042: o formato do evento é despachado por versão. `v1` explícita entra
  // pelo mesmo caminho de antes; qualquer outro valor é 400 sem tocar o banco.
  it('E-042: cabeçalho x-webhook-version v1 segue o despacho normal', async () => {
    configureEnv();
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ applied: true, deliveryId: DELIVERY_ID, reason: null }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const response = await handler.fetch(signedRequest({ type: 'email.delivered', data: { email_id: 'em_7' } }, { version: 'v1' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, applied: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('E-042: versão de webhook desconhecida responde 400 e não chama a RPC', async () => {
    configureEnv();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const response = await handler.fetch(signedRequest({ type: 'email.delivered', data: { email_id: 'em_7' } }, { version: 'v9' }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'unsupported_webhook_version', message: 'Versão de webhook não suportada. Use v1 ou v2.' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('email.bounced extrai bounce.type como bounce_reason', async () => {
    configureEnv();
    const fetchMock = vi.fn(async (_url: string | URL, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      expect(body.p_event_type).toBe('bounced');
      expect(body.p_bounce_reason).toBe('HardBounce');
      return new Response(JSON.stringify({ applied: true, deliveryId: DELIVERY_ID, reason: null }), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const response = await handler.fetch(signedRequest({ type: 'email.bounced', data: { email_id: 'em_42', bounce: { type: 'HardBounce' } } }));
    expect(response.status).toBe(200);
  });

  it('responde 200 mesmo quando a RPC reporta duplicata ou entrega desconhecida', async () => {
    configureEnv();
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ applied: false, deliveryId: null, reason: 'delivery_not_found' }), { status: 200 })));
    const response = await handler.fetch(signedRequest({ type: 'email.delivered', data: { email_id: 'em_desconhecido' } }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, applied: false });
  });

  it('responde 500 quando a chamada ao banco falha, para o Svix reentregar', async () => {
    configureEnv();
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 500 })));
    const response = await handler.fetch(signedRequest({ type: 'email.delivered', data: { email_id: 'em_42' } }));
    expect(response.status).toBe(500);
  });

  // PF-09: 22023 é a RPC recusando o evento, não banco indisponível. Responder 5xx
  // faria o Svix reentregar o mesmo evento para sempre; a recusa encerra com 200 e
  // o registro fica no log.
  it('PF-09: entrada recusada pela RPC (22023) responde 200 sem aplicar e sem pedir reentrega', async () => {
    configureEnv();
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ code: '22023', message: 'invalid_notification_provider_event_input' }), { status: 400 })));
    const response = await handler.fetch(signedRequest({ type: 'email.delivered', data: { email_id: 'em_42' } }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, applied: false, reason: 'invalid_event' });
  });

  it('solicita reentrega quando a RPC retorna um protocolo 200 malformado', async () => {
    configureEnv();
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ applied: 'true', deliveryId: null, reason: null }), { status: 200 })));
    const response = await handler.fetch(signedRequest({ type: 'email.delivered', data: { email_id: 'em_42' } }));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'apply_failed' });
  });

  it('recusa timestamp de evento inválido sem chamar o banco', async () => {
    configureEnv();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const response = await handler.fetch(signedRequest({
      type: 'email.delivered', created_at: 'não-é-data', data: { email_id: 'em_42' },
    }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'invalid_event_timestamp', message: 'O evento traz um carimbo de hora inválido.' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('recusa corpo acima de 256 KiB antes de verificar assinatura', async () => {
    configureEnv();
    const rawBody = JSON.stringify({ padding: 'x'.repeat(256 * 1024) });
    const response = await handler.fetch(signedRequest({}, { rawBody, signature: 'inválida' }));
    expect(response.status).toBe(413);
  });

  it('E-050: content-length declarado acima do teto vira 413 sem materializar o corpo', async () => {
    configureEnv();
    // O corpo real é pequeno: só a declaração é enorme. A recusa tem de vir do
    // header, antes de request.text() — é o que evita carregar 50 MB na memória.
    const response = await handler.fetch(signedRequest({}, {
      rawBody: '{"type":"email.delivered"}',
      signature: 'inválida',
      contentLength: String(MAX_WEBHOOK_BODY_BYTES + 1),
    }));
    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({ error: 'payload_too_large' });
  });

  it.each(['constructor', '__proto__', 'toString', 'hasOwnProperty'])(
    'E-048: type %s não vira evento — 200 applied:false e nenhuma RPC',
    async (type) => {
      configureEnv();
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      // Sem a guarda de Object.hasOwn, EVENT_TYPE_MAP['constructor'] devolvia a
      // função herdada do prototype: ela passava o `if (!eventType)`, saía do
      // corpo da RPC no JSON.stringify e o endpoint respondia 500 permanente,
      // fazendo o Svix reentregar o mesmo evento para sempre.
      const response = await handler.fetch(signedRequest({ type, data: { email_id: 'em_42' } }));
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ ok: true, applied: false });
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('E-055: a falha do banco é registrada sem a mensagem do provedor', async () => {
    configureEnv();
    const logged: Array<Record<string, unknown>> = [];
    vi.spyOn(console, 'error').mockImplementation((_event: unknown, details: unknown) => {
      logged.push(details as Record<string, unknown>);
    });
    // A mensagem de erro de um provedor de e-mail costuma citar o destinatário.
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new Error('smtp recusou destinatario cliente@example.test');
    }));
    const response = await handler.fetch(signedRequest({ type: 'email.delivered', data: { email_id: 'em_42' } }));
    expect(response.status).toBe(500);
    const failure = logged.find((entry) => entry.provider === 'resend' && 'error' in entry);
    expect(failure).toBeDefined();
    expect(failure!.error).toBe('Error');
    expect(JSON.stringify(failure)).not.toContain('cliente@example.test');
    expect(failure).not.toHaveProperty('message');
  });

  // E-025: os cinco caminhos de recusa de assinatura, no nível do handler. Antes
  // existiam só "assinatura inválida" e "timestamp fora da janela"; faltavam a
  // assinatura de OUTRO segredo, o corpo alterado depois de assinar e a
  // assinatura de tamanho diferente, que é o caminho da comparação em tempo
  // constante — o que estoura ali vira 500 e faz o Svix reentregar para sempre.
  it('E-025: assinatura gerada com outro segredo é recusada sem chamar o banco', async () => {
    configureEnv();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const rawBody = JSON.stringify({ type: 'email.delivered', data: { email_id: 'em_1' } });
    const response = await handler.fetch(signedRequest(null, {
      rawBody,
      signature: svixDigest('msg_test_1', String(NOW_SECONDS), rawBody, OUTRO_SEGREDO),
    }));
    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('E-025: corpo alterado depois de assinar é recusado sem chamar o banco', async () => {
    configureEnv();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const assinado = JSON.stringify({ type: 'email.delivered', data: { email_id: 'em_1' } });
    const alterado = assinado.replace('email.delivered', 'email.bounced');
    const response = await handler.fetch(signedRequest(null, {
      rawBody: alterado,
      signature: svixDigest('msg_test_1', String(NOW_SECONDS), assinado, SECRET),
    }));
    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('E-025: assinatura de tamanho diferente é recusada sem estourar', async () => {
    configureEnv();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    // base64 de 8 bytes contra os 32 do HMAC: timingSafeEqual recusa buffers de
    // tamanhos diferentes com exceção, então o verificador tem de comparar o
    // tamanho antes.
    const curta = `v1,${Buffer.alloc(8, 7).toString('base64')}`;
    const response = await handler.fetch(signedRequest({ type: 'email.delivered', data: { email_id: 'em_1' } }, { signature: curta }));
    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // E-028: os casos que faltavam do contrato do webhook.
  it('E-028: corpo assinado que não é JSON responde 400 invalid_json', async () => {
    configureEnv();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const response = await handler.fetch(signedRequest(null, { rawBody: '{"type":' }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'invalid_json', message: 'Envie um corpo JSON válido.' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('E-028: created_at válido é propagado como p_occurred_at', async () => {
    configureEnv();
    const corpos: Array<Record<string, unknown>> = [];
    vi.stubGlobal('fetch', vi.fn(async (_url: string | URL, init?: RequestInit) => {
      corpos.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
      return new Response(JSON.stringify({ applied: true, deliveryId: DELIVERY_ID, reason: null }), { status: 200 });
    }));
    const response = await handler.fetch(signedRequest({
      type: 'email.delivered', created_at: '2026-11-20T12:34:56.000Z', data: { email_id: 'em_42' },
    }));
    expect(response.status).toBe(200);
    expect(corpos[0]?.p_occurred_at).toBe('2026-11-20T12:34:56.000Z');
  });

  it.each([
    ['type numérico', { type: 42, data: { email_id: 'em_1' } }],
    ['data como texto', { type: 'email.delivered', data: 'não-é-objeto' }],
    ['data como lista', { type: 'email.delivered', data: [] }],
    ['email_id numérico', { type: 'email.delivered', data: { email_id: 7 } }],
    ['bounce como texto', { type: 'email.bounced', data: { email_id: 'em_1', bounce: 'HardBounce' } }],
    ['bounce.type numérico', { type: 'email.bounced', data: { email_id: 'em_1', bounce: { type: 9 } } }],
    ['created_at numérico', { type: 'email.delivered', created_at: 1700000000, data: { email_id: 'em_1' } }],
  ])('E-028: %s responde 400 invalid_payload sem chamar o banco', async (_rotulo, payload) => {
    configureEnv();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const response = await handler.fetch(signedRequest(payload));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'invalid_payload', message: 'O evento não segue o formato do provedor.' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('recusa uma estrutura JSON assinada que não é um evento Resend', async () => {
    configureEnv();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const response = await handler.fetch(signedRequest(null));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'invalid_payload', message: 'O evento não segue o formato do provedor.' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
