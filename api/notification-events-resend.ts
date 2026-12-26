// Etapa 30 (R07): webhook de entrega/devolução do Resend.
//
// Este arquivo usa o estilo Request/Response (Web API) da Vercel, diferente
// dos outros endpoints em api/ (estilo clássico (request, response), com
// request.body já parseado). Verificação de assinatura HMAC exige os bytes
// BRUTOS do corpo — reserializar request.body não reproduz o que o provedor
// assinou. Os helpers clássicos só podem ser desligados via NODEJS_HELPERS=0,
// uma env var de projeto inteiro (quebraria os outros 10 endpoints), então
// não é uma opção viável para isolar só este arquivo. `request.text()` no
// estilo Web API dá os bytes brutos garantidos, sem afetar o resto do
// diretório.

import { readRawBodyWithLimit } from './_lib/httpRequest.js';
import { verifySvixSignature } from './_lib/webhookSignature.js';
import { SiteDatabaseError, callSiteRpc, parseProviderEventApplyResponse } from './_lib/siteDatabase.js';
import { errorClass, logServerError, logServerInfo } from './_lib/observability.js';
import {
  UNSUPPORTED_WEBHOOK_VERSION_MESSAGE,
  resolveWebhookVersion,
  webhookVersionHeaders,
  type WebhookEventVersion,
} from './_lib/webhookVersion.js';
import { resendEventSchema } from './_lib/schemas/resendEvent.js';

export const REQUEST_TIMEOUT_MS = 10_000;
export const MAX_WEBHOOK_BODY_BYTES = 256 * 1024;

type ResendEventType = 'delivered' | 'bounced' | 'complained';

const EVENT_TYPE_MAP: Record<string, ResendEventType> = {
  'email.delivered': 'delivered',
  'email.bounced': 'bounced',
  'email.complained': 'complained',
};

interface ResendWebhookPayload {
  type?: string;
  created_at?: string;
  data?: {
    email_id?: string;
    bounce?: { type?: string };
  };
}

// E-011: o formato do evento é declarado em Zod e o parse manual saiu daqui.
function parsePayload(value: unknown): ResendWebhookPayload | undefined {
  const parsed = resendEventSchema.safeParse(value);
  return parsed.success ? (parsed.data as ResendWebhookPayload) : undefined;
}

function json(status: number, body: unknown, extraHeaders?: Record<string, string>): Response {
  // E-056: resposta de webhook nunca deve ser guardada em cache intermediário.
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extraHeaders } });
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') return json(405, { error: 'method_not_allowed' }, { Allow: 'POST' });

    const secret = process.env.RESEND_WEBHOOK_SECRET?.trim();
    if (!secret) return json(503, { error: 'webhook_not_configured' });

    // E-049: o teto é conferido pelo content-length declarado ANTES de materializar
    // os bytes; a medição real continua decidindo quando o cliente não declara ou
    // declara menos do que manda.
    const body = await readRawBodyWithLimit(request, MAX_WEBHOOK_BODY_BYTES);
    if (body.oversized) return json(413, { error: 'payload_too_large' });
    const rawBody = body.rawBody;
    const svixId = request.headers.get('svix-id') || '';
    const svixTimestamp = request.headers.get('svix-timestamp') || '';
    const svixSignature = request.headers.get('svix-signature') || '';

    if (!verifySvixSignature({ id: svixId, timestamp: svixTimestamp, signatureHeader: svixSignature, rawBody, secret })) {
      return json(401, { error: 'invalid_signature' });
    }

    // E-042: a versão é resolvida ANTES do parse. O schema aqui é o da v1; rodá-lo
    // num corpo que o remetente declarou não ser v1 respondia `invalid_payload`
    // onde docs/CONTRATOS_API.md promete `unsupported_webhook_version`.
    const version = resolveWebhookVersion(request.headers, 'resend');
    if (!version) return json(400, { error: 'unsupported_webhook_version', message: UNSUPPORTED_WEBHOOK_VERSION_MESSAGE });
    const versionHeaders = webhookVersionHeaders(version);

    let payload: ResendWebhookPayload | undefined;
    try {
      payload = parsePayload(JSON.parse(rawBody));
    } catch {
      // JSON quebrado é defeito de transporte, não do formato do evento: 400 nas
      // duas versões, porque o próximo envio do mesmo evento pode chegar inteiro.
      return json(400, { error: 'invalid_json', message: 'Envie um corpo JSON válido.' }, versionHeaders);
    }
    if (!payload) return acknowledgePermanentDefect(version, 'invalid_payload', 'O evento não segue o formato do provedor.');

    // E-048: só tipo declarado no próprio mapa vira evento. Sem esta guarda,
    // `type: 'constructor'` devolvia a função herdada do prototype: ela passa o
    // `if (!eventType)` abaixo, JSON.stringify a descarta do corpo da RPC e o
    // endpoint passa a responder 500 permanente para aquele evento — o Svix
    // reentrega em backoff para sempre. Mesmo padrão de api/_lib/fileSignatures.ts:24.
    const declaredType = payload.type || '';
    const eventType = Object.hasOwn(EVENT_TYPE_MAP, declaredType) ? EVENT_TYPE_MAP[declaredType] : undefined;
    const emailId = payload.data?.email_id;
    // O Resend envia tipos que não acompanhamos (email.sent, email.opened,
    // email.clicked, email.delivery_delayed, ...) — não é erro, só não há
    // ação a tomar. Responder 200 evita reentregas desnecessárias.
    if (!eventType || !emailId) {
      logServerInfo('site_notification_event_ignored', { provider: 'resend', type: payload.type || null });
      return json(200, { ok: true, applied: false }, versionHeaders);
    }

    return applyResendEvent(payload, version, eventType, emailId, svixId);
  },
};

/**
 * E-042: defeito **permanente** do payload. Na v1 vira 400, e o Svix reentrega
 * em backoff para sempre um corpo que nunca vai passar. Na v2 vira 200 com
 * `applied: false` e o motivo: o provedor marca como entregue e para, e o
 * defeito fica no log em vez de na fila de reentrega.
 */
function acknowledgePermanentDefect(version: WebhookEventVersion, reason: string, message: string): Response {
  const headers = webhookVersionHeaders(version);
  logServerInfo('site_notification_event_rejected', { provider: 'resend', version, reason });
  if (version === 'v2') return json(200, { ok: true, applied: false, reason }, headers);
  return json(400, { error: reason, message }, headers);
}

/**
 * E-042: aplica o evento na versão pedida. O corpo do despacho fica fora do
 * `fetch` para que um formato novo do provedor vire um caso novo aqui, sem
 * tocar em assinatura, limite de corpo nem resposta HTTP.
 */
async function applyResendEvent(
  payload: ResendWebhookPayload,
  version: WebhookEventVersion,
  eventType: ResendEventType,
  emailId: string,
  providerEventId: string,
): Promise<Response> {
  // `switch` com `default` em vez de `version !== 'v1'`: no dia em que a união
  // `WebhookEventVersion` crescer, o compilador aponta o caso faltante aqui em
  // vez de deixar um v2 cair silenciosamente no 400.
  switch (version) {
    case 'v1':
    case 'v2':
      // O evento é o mesmo nas duas; só a resposta a defeito permanente muda,
      // e isso é decidido em `acknowledgePermanentDefect`.
      return applyResendEventV1(payload, eventType, emailId, providerEventId, version);
    default:
      return json(400, { error: 'unsupported_webhook_version', message: UNSUPPORTED_WEBHOOK_VERSION_MESSAGE });
  }
}

async function applyResendEventV1(
  payload: ResendWebhookPayload,
  eventType: ResendEventType,
  emailId: string,
  providerEventId: string,
  version: WebhookEventVersion,
): Promise<Response> {
  let occurredAt = new Date().toISOString();
  if (payload.created_at !== undefined) {
    const parsed = new Date(payload.created_at);
    // Carimbo de hora que não é data é defeito permanente: o mesmo corpo vai
    // falhar em toda reentrega.
    if (Number.isNaN(parsed.getTime())) {
      return acknowledgePermanentDefect(version, 'invalid_event_timestamp', 'O evento traz um carimbo de hora inválido.');
    }
    occurredAt = parsed.toISOString();
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const rawResult = await callSiteRpc<'apply_site_notification_provider_event', unknown>('apply_site_notification_provider_event', {
      p_provider: 'resend',
      p_provider_message_id: emailId,
      p_event_type: eventType,
      p_provider_event_id: providerEventId,
      p_occurred_at: occurredAt,
      p_bounce_reason: eventType === 'bounced' ? ((payload.data?.bounce?.type || '').slice(0, 200) || undefined) : undefined,
    }, controller.signal);
    const result = parseProviderEventApplyResponse(rawResult);
    logServerInfo('site_notification_event_applied', { provider: 'resend', eventType, applied: result.applied, reason: result.reason });
    return json(200, { ok: true, applied: result.applied }, webhookVersionHeaders(version));
  } catch (error) {
    // Ao contrário do padrão best-effort da Etapa 29 (onde havia trabalho
    // já concluído a proteger), aqui persistir o evento É o trabalho — um
    // 500 propositalmente aciona a reentrega em backoff do Svix.
    // E-055: só a classe do erro. A mensagem do provedor pode trazer o e-mail
    // do destinatário, e o log da Vercel não é lugar de dado pessoal
    // (política em api/_lib/observability.ts:3-7).
    // PF-09: argumento recusado pela RPC (22023) é definitivo. O Svix reentrega
    // qualquer resposta fora de 2xx, então a recusa encerra aqui com 200 e fica
    // registrada no log; só a falha transitória mantém o 500 que pede reentrega.
    const permanent = error instanceof SiteDatabaseError && error.status === 400;
    logServerError('site_notification_event_failed', { provider: 'resend', eventType, error: errorClass(error), permanent });
    return permanent
      ? json(200, { ok: true, applied: false, reason: 'invalid_event' }, webhookVersionHeaders(version))
      : json(500, { error: 'apply_failed' }, webhookVersionHeaders(version));
  } finally {
    clearTimeout(timeout);
  }
}