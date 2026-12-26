// Etapa 30 (R07): webhook de entrega/devolução da Meta (WhatsApp Cloud API).
//
// Mesmo racional de api/notification-events-resend.ts para o estilo
// Request/Response (Web API): verificação de assinatura exige os bytes
// BRUTOS do corpo, e os helpers clássicos só desligam por env var de
// projeto inteiro. Ver o comentário completo naquele arquivo.

import { timingSafeEqual } from 'node:crypto';
import { verifyMetaSignature } from './_lib/webhookSignature.js';
import { SiteDatabaseError, callSiteRpc, parseProviderEventApplyResponse } from './_lib/siteDatabase.js';
import { errorClass, logServerError, logServerInfo } from './_lib/observability.js';
import { readRawBodyWithLimit } from './_lib/httpRequest.js';
import {
  UNSUPPORTED_WEBHOOK_VERSION_MESSAGE,
  resolveWebhookVersion,
  webhookVersionHeaders,
  type WebhookEventVersion,
} from './_lib/webhookVersion.js';
import { whatsappBounceTitle, whatsappEventSchema, whatsappStatuses, type WhatsAppEvent } from './_lib/schemas/whatsappEvent.js';

export const REQUEST_TIMEOUT_MS = 10_000;
export const MAX_WEBHOOK_BODY_BYTES = 256 * 1024;
export const MAX_STATUSES_PER_WEBHOOK = 100;
// E-057: um webhook legítimo da Meta chega com até MAX_STATUSES_PER_WEBHOOK
// status, e cada um faz a sua própria RPC. Disparar todos de uma vez abria até
// 100 chamadas simultâneas contra o banco isolado por requisição.
export const MAX_CONCURRENT_STATUS_RPCS = 10;

type WhatsAppEventType = 'delivered' | 'bounced';

/** Campos vêm de fora: tipos são conferidos em `applyStatus`, nunca presumidos (E-012). */
interface WhatsAppStatus {
  id?: unknown;
  status?: unknown;
  timestamp?: unknown;
  errors?: unknown;
}

// E-012: a forma do envelope é declarada em Zod; os campos de cada status
// seguem sendo tolerantes (ignorados) em `applyStatus`.
function parsePayload(value: unknown): WhatsAppEvent | undefined {
  const parsed = whatsappEventSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

function json(status: number, body: unknown, extraHeaders?: Record<string, string>): Response {
  // E-056: resposta de webhook nunca deve ser guardada em cache intermediário.
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extraHeaders } });
}

function timingSafeStringEqual(expected: string, received: string): boolean {
  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(received);
  return expectedBuffer.length === receivedBuffer.length && timingSafeEqual(expectedBuffer, receivedBuffer);
}

function eventTypeFor(status: string): WhatsAppEventType | null {
  if (status === 'delivered') return 'delivered';
  // 'failed' pós-aceite (número não está no WhatsApp, opt-out, etc.) é
  // conceitualmente uma devolução — diferente do nosso status='failed'
  // interno, que é rejeição síncrona no momento do envio.
  if (status === 'failed') return 'bounced';
  // 'sent' já é capturado por record_site_notification_provider_acceptance;
  // 'read' está fora do escopo desta etapa (aceite → entrega → devolução).
  return null;
}

function handleVerification(request: Request): Response {
  const verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN?.trim();
  if (!verifyToken) return json(503, { error: 'webhook_not_configured' });

  const url = new URL(request.url);
  const mode = url.searchParams.get('hub.mode') || '';
  const token = url.searchParams.get('hub.verify_token') || '';
  const challenge = url.searchParams.get('hub.challenge') || '';

  if (mode !== 'subscribe' || !challenge || !timingSafeStringEqual(verifyToken, token)) {
    return json(403, { error: 'verification_failed' });
  }
  return new Response(challenge, { status: 200, headers: { 'Content-Type': 'text/plain' } });
}

async function applyStatus(status: WhatsAppStatus, version: WebhookEventVersion): Promise<'ignored' | 'applied' | 'failed' | 'rejected'> {
  // A versão é decidida uma vez em `applyWhatsAppEvent`, no nível do lote. A
  // guarda que existia aqui transformava versão não suportada em `'ignored'` →
  // 200 `{ ok: true }`: a Meta marcaria o lote como entregue e nunca o
  // reentregaria. Como só a v1 chega até aqui, o parâmetro fica para o dia em
  // que o despacho por versão descer para o status.
  void version;
  // E-012: status com tipo inesperado é ignorado (200), em vez de virar
  // TypeError → 500 → reentrega infinita da Meta. Os demais da lista seguem.
  if (typeof status.id !== 'string' || typeof status.status !== 'string') return 'ignored';
  if (status.timestamp !== undefined && typeof status.timestamp !== 'string') return 'ignored';
  const eventType = eventTypeFor(status.status);
  if (!eventType || !status.id) return 'ignored';

  let occurredAt = new Date().toISOString();
  const rawTimestamp = status.timestamp;
  if (rawTimestamp !== undefined) {
    if (typeof rawTimestamp !== 'string' || !/^\d{1,12}$/.test(rawTimestamp)) return 'ignored';
    const milliseconds = Number(rawTimestamp) * 1000;
    const parsed = new Date(milliseconds);
    if (!Number.isFinite(milliseconds) || Number.isNaN(parsed.getTime())) return 'ignored';
    occurredAt = parsed.toISOString();
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const rawResult = await callSiteRpc<'apply_site_notification_provider_event', unknown>('apply_site_notification_provider_event', {
      p_provider: 'meta-whatsapp-cloud',
      p_provider_message_id: status.id,
      p_event_type: eventType,
      p_provider_event_id: `${status.id}:${status.status}`,
      p_occurred_at: occurredAt,
      p_bounce_reason: eventType === 'bounced' ? whatsappBounceTitle(status.errors) : undefined,
    }, controller.signal);
    const result = parseProviderEventApplyResponse(rawResult);
    logServerInfo('site_notification_event_applied', { provider: 'meta-whatsapp-cloud', eventType, applied: result.applied, reason: result.reason });
    return 'applied';
  } catch (error) {
    // Persistir o evento é o trabalho deste endpoint. Não escondemos uma
    // falha do banco atrás de 200: provedores de webhook podem reentregar o
    // evento, e a deduplicação no banco torna a reentrega segura.
    // E-055: só a classe do erro. A mensagem da Meta pode trazer o telefone do
    // destinatário (política em api/_lib/observability.ts:3-7).
    // PF-09: argumento recusado pela RPC (22023) é definitivo. A Meta reentrega
    // qualquer resposta fora de 2xx; a recusa fica registrada no log e não vira 5xx.
    const permanent = error instanceof SiteDatabaseError && error.status === 400;
    logServerError('site_notification_event_failed', { provider: 'meta-whatsapp-cloud', eventType, error: errorClass(error), permanent });
    return permanent ? 'rejected' : 'failed';
  } finally {
    clearTimeout(timeout);
  }
}

type StatusOutcome = Awaited<ReturnType<typeof applyStatus>>;

// E-057: fatias de concorrência limitada. A ordem do resultado acompanha a
// ordem dos status, e o orçamento de tempo por chamada (REQUEST_TIMEOUT_MS)
// continua sendo de cada applyStatus, não do lote.
async function applyStatusesWithLimit(statuses: WhatsAppStatus[], limit: number, version: WebhookEventVersion): Promise<StatusOutcome[]> {
  const outcomes: StatusOutcome[] = [];
  for (let start = 0; start < statuses.length; start += limit) {
    const slice = statuses.slice(start, start + limit);
    outcomes.push(...await Promise.all(slice.map((status) => applyStatus(status, version))));
  }
  return outcomes;
}

async function handlePost(request: Request): Promise<Response> {
  const appSecret = process.env.WHATSAPP_APP_SECRET?.trim();
  if (!appSecret) return json(503, { error: 'webhook_not_configured' });

  // E-049: o teto é conferido pelo content-length declarado ANTES de materializar
  // os bytes; a medição real continua decidindo quando o cliente não declara ou
  // declara menos do que manda.
  const body = await readRawBodyWithLimit(request, MAX_WEBHOOK_BODY_BYTES);
  if (body.oversized) return json(413, { error: 'payload_too_large' });
  const rawBody = body.rawBody;
  const signatureHeader = request.headers.get('x-hub-signature-256') || '';
  if (!verifyMetaSignature({ rawBody, signatureHeader, appSecret })) {
    return json(401, { error: 'invalid_signature' });
  }

  // E-042: a versão é resolvida ANTES do parse, pelo mesmo motivo do gêmeo
  // `api/notification-events-resend.ts`: o schema aqui é o da v1, e rodá-lo num
  // corpo declarado como outra versão respondia `invalid_payload` onde
  // docs/CONTRATOS_API.md promete `unsupported_webhook_version`.
  const version = resolveWebhookVersion(request.headers, 'meta-whatsapp-cloud');
  if (!version) return json(400, { error: 'unsupported_webhook_version', message: UNSUPPORTED_WEBHOOK_VERSION_MESSAGE });
  const versionHeaders = webhookVersionHeaders(version);

  let payload: WhatsAppEvent | undefined;
  try {
    payload = parsePayload(JSON.parse(rawBody));
  } catch {
    // Defeito de transporte: 400 nas duas versões (ver o gêmeo do Resend).
    return json(400, { error: 'invalid_json', message: 'Envie um corpo JSON válido.' }, versionHeaders);
  }
  if (!payload) return acknowledgePermanentDefect(version, 'invalid_payload', 'O evento não segue o formato do provedor.');

  return applyWhatsAppEvent(payload, version);
}

/**
 * E-042: defeito **permanente** do lote. Na v1 vira 400 e a Meta reentrega em
 * backoff para sempre; na v2 vira 200 com `applied: false` e o motivo, e o
 * defeito fica no log. Gêmeo de `api/notification-events-resend.ts`.
 */
function acknowledgePermanentDefect(version: WebhookEventVersion, reason: string, message: string): Response {
  const headers = webhookVersionHeaders(version);
  logServerInfo('site_notification_event_rejected', { provider: 'meta-whatsapp-cloud', version, reason });
  if (version === 'v2') return json(200, { ok: true, applied: false, reason }, headers);
  return json(400, { error: reason, message }, headers);
}

/**
 * E-042: aplica os status do lote na versão pedida. Um formato novo da Meta vira
 * um caso novo aqui, sem duplicar assinatura, limite de corpo nem concorrência.
 */
async function applyWhatsAppEvent(payload: WhatsAppEvent, version: WebhookEventVersion): Promise<Response> {
  // `switch` com `default` em vez de `version !== 'v1'`: quando a união
  // `WebhookEventVersion` crescer, o compilador aponta o caso faltante aqui.
  switch (version) {
    case 'v1':
    case 'v2':
      // O lote é aplicado igual nas duas; só a resposta a defeito permanente
      // muda, e isso é decidido em `acknowledgePermanentDefect`.
      break;
    default:
      return json(400, { error: 'unsupported_webhook_version', message: UNSUPPORTED_WEBHOOK_VERSION_MESSAGE });
  }
  const versionHeaders = webhookVersionHeaders(version);

  const statuses = whatsappStatuses(payload);
  if (statuses.length > MAX_STATUSES_PER_WEBHOOK) return json(413, { error: 'too_many_events' }, versionHeaders);

  const outcomes = await applyStatusesWithLimit(statuses, MAX_CONCURRENT_STATUS_RPCS, version);
  // Só a falha transitória pede reentrega; status recusado pela RPC sai do lote.
  if (outcomes.includes('failed')) return json(500, { error: 'apply_failed' }, versionHeaders);

  return json(200, { ok: true }, versionHeaders);
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method === 'GET') return handleVerification(request);
    if (request.method === 'POST') return handlePost(request);
    return json(405, { error: 'method_not_allowed' }, { Allow: 'GET, POST' });
  },
};
