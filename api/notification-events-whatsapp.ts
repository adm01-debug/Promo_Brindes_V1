// Etapa 30 (R07): webhook de entrega/devolução da Meta (WhatsApp Cloud API).
//
// Mesmo racional de api/notification-events-resend.ts para o estilo
// Request/Response (Web API): verificação de assinatura exige os bytes
// BRUTOS do corpo, e os helpers clássicos só desligam por env var de
// projeto inteiro. Ver o comentário completo naquele arquivo.

import { timingSafeEqual } from 'node:crypto';
import { verifyMetaSignature } from './_lib/webhookSignature.js';
import { callSiteRpc, parseProviderEventApplyResponse } from './_lib/siteDatabase.js';
import { errorClass, logServerError, logServerInfo } from './_lib/observability.js';
import { readRawBodyWithLimit } from './_lib/httpRequest.js';
import { resolveWebhookVersion, type WebhookEventVersion } from './_lib/webhookVersion.js';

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

/** Motivo da devolução só quando a Meta manda texto; qualquer outro tipo vira ausência de motivo. */
function bounceReason(errors: unknown): string | undefined {
  if (!Array.isArray(errors)) return undefined;
  const first: unknown = errors[0];
  const title = first && typeof first === 'object' ? (first as { title?: unknown }).title : undefined;
  return typeof title === 'string' && title ? title.slice(0, 200) : undefined;
}

interface WhatsAppWebhookPayload {
  entry?: Array<{
    changes?: Array<{
      value?: { statuses?: WhatsAppStatus[] };
    }>;
  }>;
}

function parsePayload(value: unknown): WhatsAppWebhookPayload | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const entry = (value as Record<string, unknown>).entry;
  if (entry === undefined) return {};
  if (!Array.isArray(entry)) return null;
  for (const rawEntry of entry) {
    if (!rawEntry || typeof rawEntry !== 'object' || Array.isArray(rawEntry)) return null;
    const changes = (rawEntry as Record<string, unknown>).changes;
    if (changes === undefined) continue;
    if (!Array.isArray(changes)) return null;
    for (const rawChange of changes) {
      if (!rawChange || typeof rawChange !== 'object' || Array.isArray(rawChange)) return null;
      const valueRecord = (rawChange as Record<string, unknown>).value;
      if (valueRecord === undefined) continue;
      if (!valueRecord || typeof valueRecord !== 'object' || Array.isArray(valueRecord)) return null;
      const statuses = (valueRecord as Record<string, unknown>).statuses;
      if (statuses === undefined) continue;
      if (!Array.isArray(statuses)) return null;
      if (statuses.some((status) => !status || typeof status !== 'object' || Array.isArray(status))) return null;
    }
  }
  return value as WhatsAppWebhookPayload;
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

async function applyStatus(status: WhatsAppStatus, version: WebhookEventVersion): Promise<'ignored' | 'applied' | 'failed'> {
  if (version !== 'v1') return 'ignored';
  // E-012: status com tipo inesperado é ignorado (200), em vez de virar
  // TypeError → 500 → reentrega infinita da Meta. Os demais da lista seguem.
  if (typeof status.id !== 'string' || typeof status.status !== 'string') return 'ignored';
  if (status.timestamp !== undefined && typeof status.timestamp !== 'string') return 'ignored';
  const eventType = eventTypeFor(status.status);
  if (!eventType || !status.id) return 'ignored';

  let occurredAt = new Date().toISOString();
  if (status.timestamp !== undefined) {
    if (!/^\d{1,12}$/.test(status.timestamp)) return 'ignored';
    const milliseconds = Number(status.timestamp) * 1000;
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
      p_bounce_reason: eventType === 'bounced' ? bounceReason(status.errors) : undefined,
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
    logServerError('site_notification_event_failed', { provider: 'meta-whatsapp-cloud', eventType, error: errorClass(error) });
    return 'failed';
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

  let payload: WhatsAppWebhookPayload | null;
  try {
    payload = parsePayload(JSON.parse(rawBody));
  } catch {
    return json(400, { error: 'invalid_json' });
  }
  if (!payload) return json(400, { error: 'invalid_payload' });

  // E-042: versão desconhecida é 400 e nada é aplicado.
  const version = resolveWebhookVersion(request.headers, 'meta-whatsapp-cloud');
  if (!version) return json(400, { error: 'unsupported_webhook_version' });

  return applyWhatsAppEvent(payload, version);
}

/**
 * E-042: aplica os status do lote na versão pedida. Um formato `v2` da Meta vira
 * um caso novo aqui, sem duplicar assinatura, limite de corpo nem concorrência.
 */
async function applyWhatsAppEvent(payload: WhatsAppWebhookPayload, version: WebhookEventVersion): Promise<Response> {
  if (version !== 'v1') return json(400, { error: 'unsupported_webhook_version' });

  const statuses = (payload.entry || [])
    .flatMap((entry) => entry.changes || [])
    .flatMap((change) => change.value?.statuses || []);
  if (statuses.length > MAX_STATUSES_PER_WEBHOOK) return json(413, { error: 'too_many_events' });

  const outcomes = await applyStatusesWithLimit(statuses, MAX_CONCURRENT_STATUS_RPCS, version);
  if (outcomes.includes('failed')) return json(500, { error: 'apply_failed' });

  return json(200, { ok: true });
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method === 'GET') return handleVerification(request);
    if (request.method === 'POST') return handlePost(request);
    return json(405, { error: 'method_not_allowed' }, { Allow: 'GET, POST' });
  },
};
