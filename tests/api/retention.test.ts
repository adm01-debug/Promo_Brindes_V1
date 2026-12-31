import { afterEach, describe, expect, it, vi } from 'vitest';
import handler from '../../api/retention.js';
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

function request(authorization = ''): ApiRequest {
  return { method: 'GET', headers: { authorization } };
}

function configure() {
  vi.stubEnv('SITE_SUPABASE_URL', 'https://xlzmclcjdncjfdrjxclt.supabase.co');
  vi.stubEnv('SITE_SUPABASE_SECRET_KEY', `sb_secret_${'x'.repeat(40)}`);
  vi.stubEnv('SITE_REQUEST_HASH_SALT', 'salt-de-testes-com-mais-de-32-caracteres');
  vi.stubEnv('CRON_SECRET', 'cron-secret-de-testes-com-mais-de-32-caracteres');
}

/**
 * A gravacao de heartbeat (F-87) e best-effort e acontece em toda rodada; os
 * testes de retencao contam apenas as chamadas que fazem parte da tarefa.
 */
function businessCalls(fetchMock: { mock: { calls: unknown[][] } }) {
  return fetchMock.mock.calls.filter(([url]) => !String(url).includes('/record_cron_heartbeat'));
}

describe('tarefa de retenção', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('recusa chamadas sem o segredo da tarefa agendada', async () => {
    configure();
    const { result, response } = responseDouble();
    await handler(request('Bearer outra-chave'), response);
    expect(result.statusCode).toBe(401);
  });

  // E140: o 401 precisa virar heartbeat de falha; senao o vigia le "sem atividade"
  // e nao distingue credencial divergida de agendador parado.
  it('grava heartbeat de falha com detalhe unauthorized quando a credencial diverge', async () => {
    configure();
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await handler(request('Bearer outra-chave'), response);
    expect(result.statusCode).toBe(401);
    const heartbeat = fetchMock.mock.calls.find(([url]) => String(url).includes('/record_cron_heartbeat'));
    expect(heartbeat).toBeDefined();
    expect(JSON.parse(String((heartbeat?.[1] as RequestInit).body))).toEqual({ p_name: 'retention', p_ok: false, p_detail: 'unauthorized' });
  });

  it('lote cheio sinaliza resíduo e alerta o canal operacional', async () => {
    configure();
    vi.stubEnv('OPERATIONS_ALERT_WEBHOOK_URL', 'https://alertas.test/hook');
    // 100 = RETENTION_BATCH_SIZE: o lote voltou cheio, logo sobrou trabalho.
    const quoteIds = Array.from({ length: 100 }, (_, index) => `${String(index).padStart(8, '0')}-1111-4111-8111-111111111111`);
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      void init;
      if (url.includes('/get_site_data_retention_candidates')) return new Response(JSON.stringify({ quoteIds, storagePaths: [] }), { status: 200 });
      if (url.includes('/finalize_site_data_retention')) return new Response(JSON.stringify({ quotesDeleted: 100 }), { status: 200 });
      if (url.includes('/purge_archived_customer_selections')) return new Response('0', { status: 200 });
      if (url.includes('/get_briefing_asset_retention_candidates')) return new Response(JSON.stringify({ objects: [] }), { status: 200 });
      if (url.includes('/finalize_site_storage_retention')) return new Response('{}', { status: 200 });
      if (url.includes('/purge_site_admin_audit_logs')) return new Response('{}', { status: 200 });
      if (url.includes('/purge_site_pii_read_audit_log')) return new Response('{}', { status: 200 });
      if (url.includes('/reconcile_site_notification_provider_events')) return new Response(JSON.stringify({ linked: 0, appliedToDeliveryState: 0, unmatched: 0, unmatchedEventIds: [] }), { status: 200 });
      if (url.includes('/purge_site_notification_provider_events')) return new Response(JSON.stringify({ orphanEventsDeleted: 0 }), { status: 200 });
      if (url === 'https://alertas.test/hook') return new Response(null, { status: 204 });
      return new Response('{}', { status: 500 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const erro = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { result, response } = responseDouble();
    await handler(request(`Bearer ${process.env.CRON_SECRET}`), response);
    expect(result.statusCode).toBe(200);
    // O mock devolve lote cheio em toda passada: o laco esgota MAX_RETENTION_PASSES
    // e reporta o motivo, em vez de parar na primeira e esconder o residuo.
    expect(result.body).toEqual({ ok: true, passes: 5, stopReason: 'max_passes', backlogSaturated: ['quote_retention'] });
    expect(erro).toHaveBeenCalledWith('site_retention_backlog_saturated', expect.objectContaining({ stages: ['quote_retention'] }));
    const alerta = businessCalls(fetchMock).find(([url]) => String(url) === 'https://alertas.test/hook');
    expect(alerta).toBeDefined();
    expect(String((alerta?.[1] as RequestInit | undefined)?.body)).toContain('retention_backlog_saturated');
    erro.mockRestore();
  });

  it('lote cheio de contatos vencidos sinaliza resíduo mesmo sem orçamento vencido', async () => {
    configure();
    vi.stubEnv('OPERATIONS_ALERT_WEBHOOK_URL', 'https://alertas.test/hook');
    // Contatos têm lote próprio dentro da mesma RPC: 250 vencidos apagam 100 e
    // deixam 150, sem nenhum orçamento vencido. Antes, isso reportava zero.
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('/get_site_data_retention_candidates')) return new Response(JSON.stringify({ quoteIds: [], storagePaths: [] }), { status: 200 });
      if (url.includes('/finalize_site_data_retention')) return new Response(JSON.stringify({ quotesDeleted: 0, contactsDeleted: 100 }), { status: 200 });
      if (url.includes('/purge_archived_customer_selections')) return new Response('0', { status: 200 });
      if (url.includes('/get_briefing_asset_retention_candidates')) return new Response(JSON.stringify({ objects: [] }), { status: 200 });
      if (url.includes('/finalize_site_storage_retention')) return new Response('{}', { status: 200 });
      if (url.includes('/purge_site_admin_audit_logs')) return new Response('{}', { status: 200 });
      if (url.includes('/purge_site_pii_read_audit_log')) return new Response('{}', { status: 200 });
      if (url.includes('/reconcile_site_notification_provider_events')) return new Response(JSON.stringify({ linked: 0, appliedToDeliveryState: 0, unmatched: 0, unmatchedEventIds: [] }), { status: 200 });
      if (url.includes('/purge_site_notification_provider_events')) return new Response(JSON.stringify({ orphanEventsDeleted: 0 }), { status: 200 });
      if (url === 'https://alertas.test/hook') return new Response(null, { status: 204 });
      return new Response('{}', { status: 500 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const erro = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { result, response } = responseDouble();
    await handler(request(`Bearer ${process.env.CRON_SECRET}`), response);
    expect(result.body).toEqual({ ok: true, passes: 5, stopReason: 'max_passes', backlogSaturated: ['contact_retention'] });
    expect(businessCalls(fetchMock).some(([url]) => String(url) === 'https://alertas.test/hook')).toBe(true);
    erro.mockRestore();
  });

  it('99 contatos vencidos ficam abaixo do lote e não sinalizam resíduo', async () => {
    configure();
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('/get_site_data_retention_candidates')) return new Response(JSON.stringify({ quoteIds: [], storagePaths: [] }), { status: 200 });
      if (url.includes('/finalize_site_data_retention')) return new Response(JSON.stringify({ quotesDeleted: 0, contactsDeleted: 99 }), { status: 200 });
      if (url.includes('/purge_archived_customer_selections')) return new Response('0', { status: 200 });
      if (url.includes('/get_briefing_asset_retention_candidates')) return new Response(JSON.stringify({ objects: [] }), { status: 200 });
      if (url.includes('/finalize_site_storage_retention')) return new Response('{}', { status: 200 });
      if (url.includes('/purge_site_admin_audit_logs')) return new Response('{}', { status: 200 });
      if (url.includes('/purge_site_pii_read_audit_log')) return new Response('{}', { status: 200 });
      if (url.includes('/reconcile_site_notification_provider_events')) return new Response(JSON.stringify({ linked: 0, appliedToDeliveryState: 0, unmatched: 0, unmatchedEventIds: [] }), { status: 200 });
      if (url.includes('/purge_site_notification_provider_events')) return new Response(JSON.stringify({ orphanEventsDeleted: 0 }), { status: 200 });
      return new Response('{}', { status: 500 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await handler(request(`Bearer ${process.env.CRON_SECRET}`), response);
    expect(result.body).toEqual({ ok: true, passes: 1, stopReason: 'drained', backlogSaturated: [] });
  });

  it('dreno repete a passada e para quando o lote volta vazio, sem alertar', async () => {
    configure();
    vi.stubEnv('OPERATIONS_ALERT_WEBHOOK_URL', 'https://alertas.test/hook');
    const quoteIds = Array.from({ length: 100 }, (_, index) => `${String(index).padStart(8, '0')}-1111-4111-8111-111111111111`);
    let candidatos = 0;
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      void init;
      if (url.includes('/get_site_data_retention_candidates')) {
        candidatos += 1;
        // Primeira passada cheia, segunda vazia: e o caso que a tarefa nao
        // alcancava antes, porque fazia uma passada por dia.
        return new Response(JSON.stringify({ quoteIds: candidatos === 1 ? quoteIds : [], storagePaths: [] }), { status: 200 });
      }
      if (url.includes('/finalize_site_data_retention')) return new Response(JSON.stringify({ quotesDeleted: candidatos === 1 ? 100 : 0 }), { status: 200 });
      if (url.includes('/purge_archived_customer_selections')) return new Response('0', { status: 200 });
      if (url.includes('/get_briefing_asset_retention_candidates')) return new Response(JSON.stringify({ objects: [] }), { status: 200 });
      if (url.includes('/finalize_site_storage_retention')) return new Response('{}', { status: 200 });
      if (url.includes('/purge_site_admin_audit_logs')) return new Response('{}', { status: 200 });
      if (url.includes('/purge_site_pii_read_audit_log')) return new Response('{}', { status: 200 });
      if (url.includes('/reconcile_site_notification_provider_events')) return new Response(JSON.stringify({ linked: 0, appliedToDeliveryState: 0, unmatched: 0, unmatchedEventIds: [] }), { status: 200 });
      if (url.includes('/purge_site_notification_provider_events')) return new Response(JSON.stringify({ orphanEventsDeleted: 0 }), { status: 200 });
      return new Response('{}', { status: 500 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await handler(request(`Bearer ${process.env.CRON_SECRET}`), response);
    expect(result.statusCode).toBe(200);
    expect(result.body).toEqual({ ok: true, passes: 2, stopReason: 'drained', backlogSaturated: [] });
    expect(candidatos).toBe(2);
    // Residuo drenado na mesma execucao nao e incidente: ninguem e acordado.
    expect(businessCalls(fetchMock).some(([url]) => String(url) === 'https://alertas.test/hook')).toBe(false);
  });

  it('lote incompleto não sinaliza resíduo nem alerta', async () => {
    configure();
    vi.stubEnv('OPERATIONS_ALERT_WEBHOOK_URL', 'https://alertas.test/hook');
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('/get_site_data_retention_candidates')) return new Response(JSON.stringify({ quoteIds: ['11111111-1111-4111-8111-111111111111'], storagePaths: [] }), { status: 200 });
      if (url.includes('/finalize_site_data_retention')) return new Response(JSON.stringify({ quotesDeleted: 1 }), { status: 200 });
      if (url.includes('/purge_archived_customer_selections')) return new Response('99', { status: 200 });
      if (url.includes('/get_briefing_asset_retention_candidates')) return new Response(JSON.stringify({ objects: [] }), { status: 200 });
      if (url.includes('/finalize_site_storage_retention')) return new Response('{}', { status: 200 });
      if (url.includes('/purge_site_admin_audit_logs')) return new Response(JSON.stringify({ writesDeleted: 999, ddlDeleted: 0 }), { status: 200 });
      if (url.includes('/purge_site_pii_read_audit_log')) return new Response('{}', { status: 200 });
      if (url.includes('/reconcile_site_notification_provider_events')) return new Response(JSON.stringify({ linked: 0, appliedToDeliveryState: 0, unmatched: 0, unmatchedEventIds: [] }), { status: 200 });
      if (url.includes('/purge_site_notification_provider_events')) return new Response(JSON.stringify({ orphanEventsDeleted: 0 }), { status: 200 });
      return new Response('{}', { status: 500 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await handler(request(`Bearer ${process.env.CRON_SECRET}`), response);
    expect(result.statusCode).toBe(200);
    expect(result.body).toEqual({ ok: true, passes: 1, stopReason: 'drained', backlogSaturated: [] });
    // 99 selecoes e 999 logs ficam um abaixo do lote: nenhum alerta disparado.
    expect(businessCalls(fetchMock).some(([url]) => String(url) === 'https://alertas.test/hook')).toBe(false);
  });

  it('remove blobs pela Storage API e finaliza somente os metadados confirmados', async () => {
    configure();
    const quoteId = '11111111-1111-4111-8111-111111111111';
    const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => {
      if (url.includes('/get_site_data_retention_candidates')) {
        return new Response(JSON.stringify({ quoteIds: [quoteId], storagePaths: ['cliente/proposta.pdf'] }), { status: 200 });
      }
      if (url.includes('/storage/v1/object/customer-proposals')) return new Response('[]', { status: 200 });
      if (url.includes('/finalize_site_data_retention')) return new Response(JSON.stringify({ quotesDeleted: 1, proposalDocumentsDeleted: 1 }), { status: 200 });
      if (url.includes('/purge_archived_customer_selections')) return new Response('0', { status: 200 });
      if (url.includes('/get_briefing_asset_retention_candidates')) return new Response(JSON.stringify({ objects: [] }), { status: 200 });
      if (url.includes('/finalize_site_storage_retention')) return new Response('{}', { status: 200 });
      if (url.includes('/purge_site_admin_audit_logs')) return new Response('{}', { status: 200 });
      if (url.includes('/purge_site_pii_read_audit_log')) return new Response('{}', { status: 200 });
      if (url.includes('/reconcile_site_notification_provider_events')) return new Response(JSON.stringify({ linked: 0, appliedToDeliveryState: 0, unmatched: 0, unmatchedEventIds: [] }), { status: 200 });
      if (url.includes('/purge_site_notification_provider_events')) return new Response(JSON.stringify({ orphanEventsDeleted: 0 }), { status: 200 });
      return new Response('{}', { status: 500 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await handler(request(`Bearer ${process.env.CRON_SECRET}`), response);
    expect(result.statusCode).toBe(200);
    expect(businessCalls(fetchMock)).toHaveLength(10);
    const [candidatesUrl, candidatesInit] = businessCalls(fetchMock)[0] as [string, RequestInit];
    expect(candidatesUrl).toBe('https://xlzmclcjdncjfdrjxclt.supabase.co/rest/v1/rpc/get_site_data_retention_candidates');
    expect(candidatesInit.headers).toMatchObject({ apikey: expect.stringMatching(/^sb_secret_/) });
    expect(candidatesInit.body).toBe('{"p_batch_size":100}');
    const [storageUrl, storageInit] = businessCalls(fetchMock)[1] as [string, RequestInit];
    expect(storageUrl).toBe('https://xlzmclcjdncjfdrjxclt.supabase.co/storage/v1/object/customer-proposals');
    expect(storageInit).toMatchObject({ method: 'DELETE', body: '{"prefixes":["cliente/proposta.pdf"]}' });
    const [finalizeUrl, finalizeInit] = businessCalls(fetchMock)[2] as [string, RequestInit];
    expect(finalizeUrl).toBe('https://xlzmclcjdncjfdrjxclt.supabase.co/rest/v1/rpc/finalize_site_data_retention');
    expect(finalizeInit.body).toBe(`{"p_quote_ids":["${quoteId}"],"p_storage_paths":["cliente/proposta.pdf"],"p_batch_size":100}`);
    expect(String(businessCalls(fetchMock)[3]?.[0])).toContain('/purge_archived_customer_selections');
    expect(String(businessCalls(fetchMock)[4]?.[0])).toContain('/get_briefing_asset_retention_candidates');
    expect(String(businessCalls(fetchMock)[5]?.[0])).toContain('/finalize_site_storage_retention');
    expect((businessCalls(fetchMock)[5]?.[1] as RequestInit).body).toBe('{"p_objects":[],"p_batch_size":100}');
    expect(String(businessCalls(fetchMock)[6]?.[0])).toContain('/purge_site_admin_audit_logs');
    // PF-34: a trilha de leitura de PII passa a ser expurgada na mesma janela da trilha de escritas.
    expect(String(businessCalls(fetchMock)[7]?.[0])).toContain('/purge_site_pii_read_audit_log');
    expect((businessCalls(fetchMock)[7]?.[1] as RequestInit).body).toBe('{"p_retention_days":400,"p_batch_size":1000}');
  });

  it('usa a role limitada para RPC e a chave de Storage separada ao migrar a autenticação', async () => {
    configure();
    const serviceJwt = `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.${Buffer.from(JSON.stringify({ role: 'site_api', ref: 'xlzmclcjdncjfdrjxclt' })).toString('base64url')}.c2lnbmF0dXJl`;
    vi.stubEnv('SITE_SUPABASE_SERVICE_JWT', serviceJwt);
    const storageSecret = process.env.SITE_SUPABASE_SECRET_KEY;
    const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => {
      if (url.includes('/get_site_data_retention_candidates')) {
        return new Response(JSON.stringify({ quoteIds: [], storagePaths: ['cliente/proposta.pdf'] }), { status: 200 });
      }
      if (url.includes('/storage/v1/object/customer-proposals')) return new Response('[]', { status: 200 });
      if (url.includes('/finalize_site_data_retention')) return new Response('{}', { status: 200 });
      if (url.includes('/purge_archived_customer_selections')) return new Response('0', { status: 200 });
      if (url.includes('/get_briefing_asset_retention_candidates')) return new Response(JSON.stringify({ objects: [] }), { status: 200 });
      if (url.includes('/finalize_site_storage_retention')) return new Response('{}', { status: 200 });
      if (url.includes('/purge_site_admin_audit_logs')) return new Response('{}', { status: 200 });
      if (url.includes('/purge_site_pii_read_audit_log')) return new Response('{}', { status: 200 });
      if (url.includes('/reconcile_site_notification_provider_events')) return new Response(JSON.stringify({ linked: 0, appliedToDeliveryState: 0, unmatched: 0, unmatchedEventIds: [] }), { status: 200 });
      if (url.includes('/purge_site_notification_provider_events')) return new Response(JSON.stringify({ orphanEventsDeleted: 0 }), { status: 200 });
      return new Response('{}', { status: 500 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await handler(request(`Bearer ${process.env.CRON_SECRET}`), response);

    expect(result.statusCode).toBe(200);
    const rpcHeaders = (businessCalls(fetchMock)[0]?.[1] as RequestInit).headers;
    const storageHeaders = (businessCalls(fetchMock)[1]?.[1] as RequestInit).headers;
    expect(rpcHeaders).toMatchObject({ Authorization: `Bearer ${serviceJwt}` });
    expect(storageHeaders).toMatchObject({ Authorization: `Bearer ${storageSecret}`, apikey: storageSecret });
    expect((businessCalls(fetchMock)[2]?.[1] as RequestInit).headers).toMatchObject({ Authorization: `Bearer ${serviceJwt}` });
    expect((businessCalls(fetchMock)[3]?.[1] as RequestInit).headers).toMatchObject({ Authorization: `Bearer ${serviceJwt}` });
    expect((businessCalls(fetchMock)[4]?.[1] as RequestInit).headers).toMatchObject({ Authorization: `Bearer ${serviceJwt}` });
    expect((businessCalls(fetchMock)[5]?.[1] as RequestInit).headers).toMatchObject({ Authorization: `Bearer ${serviceJwt}` });
    expect((businessCalls(fetchMock)[6]?.[1] as RequestInit).headers).toMatchObject({ Authorization: `Bearer ${serviceJwt}` });
  });

  it('não finaliza metadados quando falta credencial para apagar um blob existente', async () => {
    configure();
    const serviceJwt = `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.${Buffer.from(JSON.stringify({ role: 'site_api', ref: 'xlzmclcjdncjfdrjxclt' })).toString('base64url')}.c2lnbmF0dXJl`;
    vi.stubEnv('SITE_SUPABASE_SERVICE_JWT', serviceJwt);
    vi.stubEnv('SITE_SUPABASE_SECRET_KEY', '');
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ quoteIds: [], storagePaths: ['cliente/proposta.pdf'] }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await handler(request(`Bearer ${process.env.CRON_SECRET}`), response);

    expect(result.statusCode).toBe(503);
    expect(businessCalls(fetchMock)).toHaveLength(1);
  });

  it('falha fechada e não remove metadados quando a Storage API falha', async () => {
    configure();
    const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => {
      if (url.includes('/get_site_data_retention_candidates')) {
        return new Response(JSON.stringify({ quoteIds: ['11111111-1111-4111-8111-111111111111'], storagePaths: ['cliente/proposta.pdf'] }), { status: 200 });
      }
      return new Response('{}', { status: 500 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await handler(request(`Bearer ${process.env.CRON_SECRET}`), response);
    expect(result.statusCode).toBe(503);
    expect(businessCalls(fetchMock)).toHaveLength(2);
    const storageCall = businessCalls(fetchMock)[1];
    if (!storageCall) throw new Error('A exclusão de Storage esperada não ocorreu.');
    expect(String(storageCall[0])).toContain('/storage/v1/object/customer-proposals');
  });

  it('recusa um caminho de proposta inválido retornado pelo RPC antes de chamar a Storage API', async () => {
    configure();
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('/get_site_data_retention_candidates')) {
        return new Response(JSON.stringify({ quoteIds: [], storagePaths: ['../fora-do-escopo.pdf'] }), { status: 200 });
      }
      return new Response('{}', { status: 500 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await handler(request(`Bearer ${process.env.CRON_SECRET}`), response);

    expect(result.statusCode).toBe(503);
    expect(businessCalls(fetchMock)).toHaveLength(1);
  });

  it('recusa caminho de proposta não textual retornado pelo RPC antes de chamar a Storage API', async () => {
    configure();
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('/get_site_data_retention_candidates')) {
        return new Response(JSON.stringify({ quoteIds: [], storagePaths: [123] }), { status: 200 });
      }
      return new Response('{}', { status: 500 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await handler(request(`Bearer ${process.env.CRON_SECRET}`), response);

    expect(result.statusCode).toBe(503);
    expect(businessCalls(fetchMock)).toHaveLength(1);
  });

  // Etapa 33 do plano de correções: cenário de falha parcial que faltava — Storage
  // removeu o arquivo, mas finalize_site_data_retention falhou antes de apagar os
  // metadados. A próxima execução (replay) precisa concluir sem duplicar nem perder,
  // mesmo com o objeto de Storage já ausente (a API de Storage trata 404 como
  // sucesso para retry — comentário em api/retention.ts, removeProposalObjects).
  it('Storage removeu mas finalize falhou: 503, sem tentar apagar Storage de novo na mesma execução', async () => {
    configure();
    const quoteId = '22222222-2222-4222-8222-222222222222';
    const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => {
      if (url.includes('/get_site_data_retention_candidates')) {
        return new Response(JSON.stringify({ quoteIds: [quoteId], storagePaths: ['cliente/proposta-2.pdf'] }), { status: 200 });
      }
      if (url.includes('/storage/v1/object/customer-proposals')) return new Response('[]', { status: 200 });
      if (url.includes('/finalize_site_data_retention')) return new Response('{}', { status: 500 });
      return new Response('{}', { status: 500 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await handler(request(`Bearer ${process.env.CRON_SECRET}`), response);
    expect(result.statusCode).toBe(503);
    expect(businessCalls(fetchMock)).toHaveLength(3);
  });

  it('replay depois da falha: Storage já ausente (404) é tratado como sucesso, finalize conclui — idempotente', async () => {
    configure();
    const quoteId = '22222222-2222-4222-8222-222222222222';
    const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => {
      if (url.includes('/get_site_data_retention_candidates')) {
        // Mesmo candidato da execução anterior: finalize nunca rodou, então a linha
        // continua elegível — a fonte de verdade é o banco, não o Storage.
        return new Response(JSON.stringify({ quoteIds: [quoteId], storagePaths: ['cliente/proposta-2.pdf'] }), { status: 200 });
      }
      if (url.includes('/storage/v1/object/customer-proposals')) return new Response('{"error":"not_found"}', { status: 404 });
      if (url.includes('/finalize_site_data_retention')) return new Response(JSON.stringify({ quotesDeleted: 1, proposalDocumentsDeleted: 1 }), { status: 200 });
      if (url.includes('/purge_archived_customer_selections')) return new Response('0', { status: 200 });
      if (url.includes('/get_briefing_asset_retention_candidates')) {
        return new Response(JSON.stringify({ objects: [{ bucket: 'customer-briefing-assets', path: 'cliente/referencia.webp' }] }), { status: 200 });
      }
      if (url.includes('/storage/v1/object/customer-briefing-assets')) return new Response('[]', { status: 200 });
      if (url.includes('/finalize_site_storage_retention')) return new Response(JSON.stringify({ assetsDeleted: 1, queueEntriesDeleted: 1 }), { status: 200 });
      if (url.includes('/purge_site_admin_audit_logs')) return new Response('{}', { status: 200 });
      if (url.includes('/purge_site_pii_read_audit_log')) return new Response('{}', { status: 200 });
      if (url.includes('/reconcile_site_notification_provider_events')) return new Response(JSON.stringify({ linked: 0, appliedToDeliveryState: 0, unmatched: 0, unmatchedEventIds: [] }), { status: 200 });
      if (url.includes('/purge_site_notification_provider_events')) return new Response(JSON.stringify({ orphanEventsDeleted: 0 }), { status: 200 });
      return new Response('{}', { status: 500 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await handler(request(`Bearer ${process.env.CRON_SECRET}`), response);
    expect(result.statusCode).toBe(200);
    expect(businessCalls(fetchMock)).toHaveLength(11);
    expect(String(businessCalls(fetchMock)[5]?.[0])).toContain('/storage/v1/object/customer-briefing-assets');
    expect((businessCalls(fetchMock)[5]?.[1] as RequestInit).body).toBe('{"prefixes":["cliente/referencia.webp"]}');
    expect(String(businessCalls(fetchMock)[6]?.[0])).toContain('/finalize_site_storage_retention');
    expect((businessCalls(fetchMock)[6]?.[1] as RequestInit).body).toBe('{"p_objects":[{"bucket":"customer-briefing-assets","path":"cliente/referencia.webp"}],"p_batch_size":100}');
  });

  it('separa por bucket e só finaliza a fila após ambos os blobs serem removidos', async () => {
    configure();
    const objects = [
      { bucket: 'customer-briefing-assets', path: 'cliente/referencia.webp' },
      { bucket: 'customer-proposals', path: 'cliente/proposta-apagada.pdf' },
    ];
    const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => {
      if (url.includes('/get_site_data_retention_candidates')) return new Response(JSON.stringify({ quoteIds: [], storagePaths: [] }), { status: 200 });
      if (url.includes('/finalize_site_data_retention')) return new Response('{}', { status: 200 });
      if (url.includes('/purge_archived_customer_selections')) return new Response('0', { status: 200 });
      if (url.includes('/get_briefing_asset_retention_candidates')) return new Response(JSON.stringify({ objects }), { status: 200 });
      if (url.includes('/storage/v1/object/')) return new Response('[]', { status: 200 });
      if (url.includes('/finalize_site_storage_retention')) return new Response(JSON.stringify({ assetsDeleted: 1, queueEntriesDeleted: 2 }), { status: 200 });
      if (url.includes('/purge_site_admin_audit_logs')) return new Response('{}', { status: 200 });
      if (url.includes('/purge_site_pii_read_audit_log')) return new Response('{}', { status: 200 });
      if (url.includes('/reconcile_site_notification_provider_events')) return new Response(JSON.stringify({ linked: 0, appliedToDeliveryState: 0, unmatched: 0, unmatchedEventIds: [] }), { status: 200 });
      if (url.includes('/purge_site_notification_provider_events')) return new Response(JSON.stringify({ orphanEventsDeleted: 0 }), { status: 200 });
      return new Response('{}', { status: 500 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await handler(request(`Bearer ${process.env.CRON_SECRET}`), response);

    expect(result.statusCode).toBe(200);
    expect(String(businessCalls(fetchMock)[4]?.[0])).toContain('/customer-briefing-assets');
    expect(String(businessCalls(fetchMock)[5]?.[0])).toContain('/customer-proposals');
    expect(String(businessCalls(fetchMock)[6]?.[0])).toContain('/finalize_site_storage_retention');
    expect((businessCalls(fetchMock)[6]?.[1] as RequestInit).body).toBe(JSON.stringify({ p_objects: objects, p_batch_size: 100 }));
  });

  it('não finaliza nenhum bucket quando a remoção do segundo bucket falha', async () => {
    configure();
    const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => {
      if (url.includes('/get_site_data_retention_candidates')) return new Response(JSON.stringify({ quoteIds: [], storagePaths: [] }), { status: 200 });
      if (url.includes('/finalize_site_data_retention')) return new Response('{}', { status: 200 });
      if (url.includes('/purge_archived_customer_selections')) return new Response('0', { status: 200 });
      if (url.includes('/get_briefing_asset_retention_candidates')) return new Response(JSON.stringify({ objects: [
        { bucket: 'customer-briefing-assets', path: 'cliente/referencia.webp' },
        { bucket: 'customer-proposals', path: 'cliente/proposta-apagada.pdf' },
      ] }), { status: 200 });
      if (url.includes('/customer-briefing-assets')) return new Response('[]', { status: 200 });
      if (url.includes('/customer-proposals')) return new Response('{}', { status: 500 });
      return new Response('{}', { status: 500 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await handler(request(`Bearer ${process.env.CRON_SECRET}`), response);

    expect(result.statusCode).toBe(503);
    expect(businessCalls(fetchMock).some(([url]) => String(url).includes('/finalize_site_storage_retention'))).toBe(false);
  });

  it('recusa caminho inválido da fila de briefing antes de apagar qualquer blob', async () => {
    configure();
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('/get_site_data_retention_candidates')) return new Response(JSON.stringify({ quoteIds: [], storagePaths: [] }), { status: 200 });
      if (url.includes('/finalize_site_data_retention')) return new Response('{}', { status: 200 });
      if (url.includes('/purge_archived_customer_selections')) return new Response('0', { status: 200 });
      if (url.includes('/get_briefing_asset_retention_candidates')) {
        return new Response(JSON.stringify({ objects: [{ bucket: 'customer-briefing-assets', path: 'cliente//arquivo.webp' }] }), { status: 200 });
      }
      return new Response('{}', { status: 500 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    await handler(request(`Bearer ${process.env.CRON_SECRET}`), response);

    expect(result.statusCode).toBe(503);
    expect(businessCalls(fetchMock)).toHaveLength(4);
    expect(businessCalls(fetchMock).some(([url]) => String(url).includes('/storage/v1/object/'))).toBe(false);
  });
});
