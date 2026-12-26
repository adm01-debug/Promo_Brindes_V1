import { afterEach, describe, expect, it, vi } from 'vitest';
import { createHmac } from 'node:crypto';
import handler, { MAX_CONCURRENT_STATUS_RPCS, MAX_WEBHOOK_BODY_BYTES } from '../../api/notification-events-whatsapp.js';

const APP_SECRET = 'whatsapp-webhook-test-app-secret';
const VERIFY_TOKEN = 'verify-token-de-testes-0001';
const DELIVERY_ID = 'a2d52926-96ef-4d72-a5e6-da3d8daed7b4';

function configureEnv() {
  vi.stubEnv('SITE_SUPABASE_URL', 'https://xlzmclcjdncjfdrjxclt.supabase.co');
  vi.stubEnv('SITE_SUPABASE_SECRET_KEY', `sb_secret_${'x'.repeat(40)}`);
  vi.stubEnv('SITE_REQUEST_HASH_SALT', 'salt-de-testes-com-mais-de-32-caracteres');
  vi.stubEnv('WHATSAPP_APP_SECRET', APP_SECRET);
  vi.stubEnv('WHATSAPP_WEBHOOK_VERIFY_TOKEN', VERIFY_TOKEN);
}

function signedPostRequest(payload: unknown, overrides: { rawBody?: string; signature?: string; contentLength?: string; version?: string } = {}): Request {
  const rawBody = overrides.rawBody ?? JSON.stringify(payload);
  const signature = overrides.signature ?? `sha256=${createHmac('sha256', APP_SECRET).update(rawBody).digest('hex')}`;
  return new Request('https://example.test/api/notification-events-whatsapp', {
    method: 'POST',
    headers: {
      'x-hub-signature-256': signature, 'content-type': 'application/json',
      ...(overrides.contentLength ? { 'content-length': overrides.contentLength } : {}),
      ...(overrides.version ? { 'x-webhook-version': overrides.version } : {}),
    },
    body: rawBody,
  });
}

function statusPayload(statuses: Array<Record<string, unknown>>): unknown {
  return { entry: [{ changes: [{ value: { statuses } }] }] };
}

describe('api/notification-events-whatsapp (Etapa 30)', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('rejeita método diferente de GET/POST com Allow e sem cache (E-022/E-056)', async () => {
    configureEnv();
    const response = await handler.fetch(new Request('https://example.test/api/notification-events-whatsapp', { method: 'DELETE' }));
    expect(response.status).toBe(405);
    expect(response.headers.get('Allow')).toBe('GET, POST');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });

  describe('handshake GET', () => {
    it('responde 503 quando o token de verificação não está configurado', async () => {
      vi.stubEnv('WHATSAPP_WEBHOOK_VERIFY_TOKEN', '');
      const url = `https://example.test/api/notification-events-whatsapp?hub.mode=subscribe&hub.verify_token=${VERIFY_TOKEN}&hub.challenge=abc123`;
      const response = await handler.fetch(new Request(url));
      expect(response.status).toBe(503);
    });

    it('ecoa hub.challenge quando o token e o modo estão corretos', async () => {
      configureEnv();
      const url = `https://example.test/api/notification-events-whatsapp?hub.mode=subscribe&hub.verify_token=${VERIFY_TOKEN}&hub.challenge=abc123`;
      const response = await handler.fetch(new Request(url));
      expect(response.status).toBe(200);
      expect(await response.text()).toBe('abc123');
    });

    it('rejeita token incorreto', async () => {
      configureEnv();
      const url = 'https://example.test/api/notification-events-whatsapp?hub.mode=subscribe&hub.verify_token=token-errado&hub.challenge=abc123';
      const response = await handler.fetch(new Request(url));
      expect(response.status).toBe(403);
    });

    it('rejeita hub.mode diferente de subscribe', async () => {
      configureEnv();
      const url = `https://example.test/api/notification-events-whatsapp?hub.mode=unsubscribe&hub.verify_token=${VERIFY_TOKEN}&hub.challenge=abc123`;
      const response = await handler.fetch(new Request(url));
      expect(response.status).toBe(403);
    });
  });

  describe('POST', () => {
    it('responde 503 quando o app secret não está configurado', async () => {
      vi.stubEnv('WHATSAPP_APP_SECRET', '');
      const response = await handler.fetch(signedPostRequest(statusPayload([{ id: 'wamid.1', status: 'delivered', timestamp: '1700000000' }])));
      expect(response.status).toBe(503);
    });

    // E-042: o lote é despachado por versão do formato do evento.
    it('E-042: versão de webhook desconhecida responde 400 e não chama a RPC', async () => {
      configureEnv();
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const response = await handler.fetch(signedPostRequest(statusPayload([{ id: 'wamid.1', status: 'delivered' }]), { version: 'v9' }));
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: 'unsupported_webhook_version', message: 'Versão de webhook não suportada. Use v1 ou v2.' });
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('rejeita assinatura ausente ou inválida sem chamar o banco', async () => {
      configureEnv();
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const response = await handler.fetch(signedPostRequest(statusPayload([{ id: 'wamid.1', status: 'delivered' }]), { signature: 'sha256=invalido'.padEnd(71, '0') }));
      expect(response.status).toBe(401);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    // E-025: os caminhos de recusa de assinatura que faltavam no nível do
    // handler. O caso acima cobre hex inválido; aqui entram outro segredo,
    // corpo alterado depois de assinar, header ausente e assinatura de tamanho
    // diferente — este último é o caminho da comparação em tempo constante, que
    // estoura se o verificador não conferir o tamanho antes.
    it('E-025: assinatura gerada com outro app secret é recusada sem chamar o banco', async () => {
      configureEnv();
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const rawBody = JSON.stringify(statusPayload([{ id: 'wamid.1', status: 'delivered', timestamp: '1700000000' }]));
      const response = await handler.fetch(signedPostRequest(null, {
        rawBody,
        signature: `sha256=${createHmac('sha256', 'outro-app-secret-qualquer').update(rawBody).digest('hex')}`,
      }));
      expect(response.status).toBe(401);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('E-025: corpo alterado depois de assinar é recusado sem chamar o banco', async () => {
      configureEnv();
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const assinado = JSON.stringify(statusPayload([{ id: 'wamid.1', status: 'delivered', timestamp: '1700000000' }]));
      const alterado = assinado.replace('delivered', 'failed');
      const response = await handler.fetch(signedPostRequest(null, {
        rawBody: alterado,
        signature: `sha256=${createHmac('sha256', APP_SECRET).update(assinado).digest('hex')}`,
      }));
      expect(response.status).toBe(401);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('E-025: requisição sem o header de assinatura é recusada sem chamar o banco', async () => {
      configureEnv();
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const response = await handler.fetch(new Request('https://example.test/api/notification-events-whatsapp', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(statusPayload([{ id: 'wamid.1', status: 'delivered', timestamp: '1700000000' }])),
      }));
      expect(response.status).toBe(401);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('E-025: assinatura hexadecimal de tamanho diferente é recusada sem estourar', async () => {
      configureEnv();
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      // hex válido, mas 8 bytes contra os 32 do HMAC.
      const response = await handler.fetch(signedPostRequest(
        statusPayload([{ id: 'wamid.1', status: 'delivered', timestamp: '1700000000' }]),
        { signature: `sha256=${Buffer.alloc(8, 7).toString('hex')}` },
      ));
      expect(response.status).toBe(401);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    // PF-09: recusa permanente da RPC não pode virar 5xx, senão a Meta reentrega
    // o mesmo lote indefinidamente.
    it('PF-09: status recusado pela RPC (22023) encerra o lote com 200', async () => {
      configureEnv();
      vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ code: '22023', message: 'invalid_notification_provider_event_input' }), { status: 400 })));
      const response = await handler.fetch(signedPostRequest(statusPayload([{ id: 'wamid.1', status: 'delivered', timestamp: '1700000000' }])));
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ ok: true });
    });

    it('chama a RPC apenas para status delivered/failed, ignorando sent/read', async () => {
      configureEnv();
      const calls: Array<Record<string, unknown>> = [];
      const fetchMock = vi.fn(async (_url: string | URL, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
        calls.push(body);
        return new Response(JSON.stringify({ applied: true, deliveryId: DELIVERY_ID, reason: null }), { status: 200 });
      });
      vi.stubGlobal('fetch', fetchMock);

      const response = await handler.fetch(signedPostRequest(statusPayload([
        { id: 'wamid.1', status: 'sent', timestamp: '1700000000' },
        { id: 'wamid.1', status: 'delivered', timestamp: '1700000001' },
        { id: 'wamid.2', status: 'read', timestamp: '1700000002' },
        { id: 'wamid.3', status: 'failed', timestamp: '1700000003', errors: [{ title: 'Recipient opted out' }] },
      ])));

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ ok: true });
      expect(fetchMock).toHaveBeenCalledTimes(2);

      const delivered = calls.find((c) => c.p_provider_message_id === 'wamid.1');
      expect(delivered).toMatchObject({ p_provider: 'meta-whatsapp-cloud', p_event_type: 'delivered', p_provider_event_id: 'wamid.1:delivered' });

      const bounced = calls.find((c) => c.p_provider_message_id === 'wamid.3');
      expect(bounced).toMatchObject({ p_event_type: 'bounced', p_provider_event_id: 'wamid.3:failed', p_bounce_reason: 'Recipient opted out' });
    });

    it('status com tipos inesperados não derruba o lote: aplica o válido e ignora o malformado (E-012)', async () => {
      configureEnv();
      const calls: Array<Record<string, unknown>> = [];
      const fetchMock = vi.fn(async (_url: string | URL, init?: RequestInit) => {
        calls.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
        return new Response(JSON.stringify({ applied: true, deliveryId: DELIVERY_ID, reason: null }), { status: 200 });
      });
      vi.stubGlobal('fetch', fetchMock);

      const response = await handler.fetch(signedPostRequest(statusPayload([
        { id: 'wamid.ok', status: 'failed', timestamp: '1700000003', errors: [{ title: 42 }] },
        { id: 99, status: 'delivered', timestamp: '1700000004' },
        { id: 'wamid.x', status: ['delivered'] },
        { id: 'wamid.y', status: 'delivered', timestamp: 1700000005 },
        { id: 'wamid.z', status: 'failed', errors: 'texto' },
      ])));

      expect(response.status).toBe(200);
      expect(response.headers.get('Cache-Control')).toBe('no-store');
      expect(calls.map((call) => call.p_provider_message_id)).toEqual(['wamid.ok', 'wamid.z']);
      expect(calls[0]).toMatchObject({ p_event_type: 'bounced' });
      expect(calls[0]?.p_bounce_reason).toBeUndefined();
      expect(calls[1]?.p_bounce_reason).toBeUndefined();
    });

    // E-012: o envelope é validado em Zod antes de qualquer leitura. Forma que
    // não é evento da Meta vira 400 invalid_payload sem tocar o banco.
    it.each([
      ['entry que não é lista', { entry: {} }],
      ['changes que não é lista', { entry: [{ changes: 'x' }] }],
      ['value que não é objeto', { entry: [{ changes: [{ value: 3 }] }] }],
      ['statuses que não é lista', { entry: [{ changes: [{ value: { statuses: 'x' } }] }] }],
      ['status que não é objeto', { entry: [{ changes: [{ value: { statuses: ['x'] } }] }] }],
      ['entry com item nulo', { entry: [null] }],
    ])('E-012: envelope com %s responde 400 invalid_payload sem chamar a RPC', async (_label, payload) => {
      configureEnv();
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const response = await handler.fetch(signedPostRequest(payload));
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: 'invalid_payload', message: 'O evento não segue o formato do provedor.' });
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('E-012: o schema aceita envelope vazio e lista mista mantém os status aplicáveis', async () => {
      configureEnv();
      const calls: Array<Record<string, unknown>> = [];
      vi.stubGlobal('fetch', vi.fn(async (_url: string | URL, init?: RequestInit) => {
        calls.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
        return new Response(JSON.stringify({ applied: true, deliveryId: DELIVERY_ID, reason: null }), { status: 200 });
      }));

      const vazio = await handler.fetch(signedPostRequest({ entry: [] }));
      expect(vazio.status).toBe(200);
      expect(calls).toHaveLength(0);

      const misto = await handler.fetch(signedPostRequest(statusPayload([
        { id: 'wamid.a', status: 'delivered' },
        { id: 'wamid.b', status: 'failed', errors: [{ title: 'Número inexistente', code: 131026 }] },
      ])));
      expect(misto.status).toBe(200);
      expect(calls.map((call) => call.p_provider_message_id)).toEqual(['wamid.a', 'wamid.b']);
      expect(calls[1]?.p_bounce_reason).toBe('Número inexistente');
    });

    it('solicita reentrega quando qualquer evento assinado não pôde ser persistido', async () => {
      configureEnv();
      const fetchMock = vi.fn(async (_url: string | URL, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
        if (body.p_provider_message_id === 'wamid.fails') {
          return new Response('{}', { status: 500 });
        }
        return new Response(JSON.stringify({ applied: true, deliveryId: DELIVERY_ID, reason: null }), { status: 200 });
      });
      vi.stubGlobal('fetch', fetchMock);
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const response = await handler.fetch(signedPostRequest(statusPayload([
        { id: 'wamid.fails', status: 'delivered', timestamp: '1700000000' },
        { id: 'wamid.ok', status: 'delivered', timestamp: '1700000001' },
      ])));

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: 'apply_failed' });
      expect(consoleErrorSpy).toHaveBeenCalledWith('site_notification_event_failed', expect.objectContaining({ provider: 'meta-whatsapp-cloud' }));
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('solicita reentrega quando a RPC retorna um protocolo 200 malformado', async () => {
      configureEnv();
      vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ applied: true, deliveryId: null, reason: null }), { status: 200 })));
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const response = await handler.fetch(signedPostRequest(statusPayload([
        { id: 'wamid.bad-contract', status: 'delivered', timestamp: '1700000000' },
      ])));
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: 'apply_failed' });
      expect(consoleErrorSpy).toHaveBeenCalledWith('site_notification_event_failed', expect.objectContaining({ provider: 'meta-whatsapp-cloud' }));
    });

    it('rejeita JSON inválido depois de validar a assinatura', async () => {
      configureEnv();
      const rawBody = '{invalido';
      const signature = `sha256=${createHmac('sha256', APP_SECRET).update(rawBody).digest('hex')}`;
      const response = await handler.fetch(new Request('https://example.test/api/notification-events-whatsapp', {
        method: 'POST',
        headers: { 'x-hub-signature-256': signature, 'content-type': 'application/json' },
        body: rawBody,
      }));
      expect(response.status).toBe(400);
    });

    it('recusa uma estrutura JSON assinada que não é um evento Meta', async () => {
      configureEnv();
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const response = await handler.fetch(signedPostRequest({ entry: {} }));
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: 'invalid_payload', message: 'O evento não segue o formato do provedor.' });
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('ignora timestamp numérico fora do intervalo sem lançar RangeError nem chamar o banco', async () => {
      configureEnv();
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const response = await handler.fetch(signedPostRequest(statusPayload([
        { id: 'wamid.out-of-range', status: 'delivered', timestamp: '9999999999999' },
      ])));
      expect(response.status).toBe(200);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('recusa lotes com mais de cem status sem iniciar chamadas ao banco', async () => {
      configureEnv();
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const response = await handler.fetch(signedPostRequest(statusPayload(
        Array.from({ length: 101 }, (_, index) => ({ id: `wamid.${index}`, status: 'delivered' })),
      )));
      expect(response.status).toBe(413);
      expect(await response.json()).toEqual({ error: 'too_many_events' });
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('E-050: content-length declarado acima do teto vira 413 sem ler o corpo', async () => {
      configureEnv();
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const response = await handler.fetch(signedPostRequest({}, {
        rawBody: '{"object":"whatsapp_business_account"}',
        signature: 'sha256=00',
        contentLength: String(MAX_WEBHOOK_BODY_BYTES + 1),
      }));
      expect(response.status).toBe(413);
      expect(await response.json()).toEqual({ error: 'payload_too_large' });
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('E-057: 40 status nunca abrem mais de 10 chamadas simultaneas ao banco', async () => {
      configureEnv();
      let inFlight = 0;
      let peak = 0;
      const fetchMock = vi.fn(async () => {
        inFlight += 1;
        peak = Math.max(peak, inFlight);
        // Cede o controle: sem o await, cada chamada resolveria antes da
        // proxima comecar e o contador nunca passaria de 1, mesmo com o
        // Promise.all irrestrito de antes.
        await new Promise((resolve) => setTimeout(resolve, 5));
        inFlight -= 1;
        return new Response(JSON.stringify({ applied: true, deliveryId: DELIVERY_ID, reason: null }), { status: 200 });
      });
      vi.stubGlobal('fetch', fetchMock);

      const response = await handler.fetch(signedPostRequest(statusPayload(
        Array.from({ length: 40 }, (_, index) => ({ id: `wamid.${index}`, status: 'delivered', timestamp: '1700000000' })),
      )));

      expect(response.status).toBe(200);
      expect(fetchMock).toHaveBeenCalledTimes(40);
      expect(peak).toBeLessThanOrEqual(MAX_CONCURRENT_STATUS_RPCS);
      expect(peak).toBeGreaterThan(1);
    });

    it('E-055: a falha e registrada sem a mensagem do provedor', async () => {
      configureEnv();
      const logged: Array<Record<string, unknown>> = [];
      vi.spyOn(console, 'error').mockImplementation((_event: unknown, details: unknown) => {
        logged.push(details as Record<string, unknown>);
      });
      // A mensagem de erro da Meta costuma citar o numero do destinatario.
      vi.stubGlobal('fetch', vi.fn(async () => {
        throw new Error('meta recusou o numero 5511999998888');
      }));

      const response = await handler.fetch(signedPostRequest(statusPayload([
        { id: 'wamid.pii', status: 'delivered', timestamp: '1700000000' },
      ])));

      expect(response.status).toBe(500);
      const failure = logged.find((entry) => entry.provider === 'meta-whatsapp-cloud' && 'error' in entry);
      expect(failure).toBeDefined();
      expect(failure!.error).toBe('Error');
      expect(JSON.stringify(failure)).not.toContain('5511999998888');
      expect(failure).not.toHaveProperty('message');
    });

    it('recusa corpo acima de 256 KiB antes de verificar assinatura ou parsear JSON', async () => {
      configureEnv();
      const rawBody = JSON.stringify({ padding: 'x'.repeat(256 * 1024) });
      const response = await handler.fetch(signedPostRequest({}, { rawBody, signature: 'inválida' }));
      expect(response.status).toBe(413);
    });
  });
});
