import { normalizeLeadPayload, RequestValidationError, type LeadKind } from './contracts.js';
import { reconcileQuoteItems } from './catalogValidation.js';
import { enforceLeadPreflightRateLimit, persistLead, SiteDatabaseError } from './siteDatabase.js';
import type { ApiRequest, ApiResponse } from './apiTypes.js';
import { deliverQuoteConfirmationsNow, emailChannelConfigured, whatsappChannelConfigured } from '../notifications.js';
import { COMMERCIAL_ALERT_TIMEOUT_MS, deliverCommercialTeamAlertNow } from './commercialTeamAlerts.js';
import { createCorrelationId, errorClass, logServerError, logServerInfo } from './observability.js';
import { allowedSiteOrigins } from './siteOrigin.js';
import { ApiError, sendApiError } from './apiError.js';
import { contractVersionHeaders, resolveContractVersion, type ContractVersion } from './contractVersion.js';

/** Orçamento ponta a ponta abaixo do maxDuration de 30 s da Vercel. */
export const LEAD_TOTAL_TIME_BUDGET_MS = 24_000;
/** A confirmação imediata usa até 7 s; esta folga protege a resposta HTTP. */
export const MIN_CONFIRMATION_WINDOW_MS = 8_000;

// Reexportados para quem ainda importa daqui; a definição mora em apiTypes.ts (E-162).
export type { ApiRequest, ApiResponse } from './apiTypes.js';

function header(request: ApiRequest, name: string): string {
  const value = request.headers[name] ?? request.headers[name.toLowerCase()];
  return Array.isArray(value) ? value[0] || '' : value || '';
}

function invalidJson(): RequestValidationError {
  return new RequestValidationError('O corpo da solicitação não contém JSON válido.', 400, 'invalid_request', [], true);
}

function bodySize(body: unknown): number {
  if (typeof body === 'string') return Buffer.byteLength(body);
  if (Buffer.isBuffer(body)) return body.byteLength;
  try {
    const serialized = JSON.stringify(body ?? null);
    if (typeof serialized !== 'string') throw new Error('unserializable_body');
    return Buffer.byteLength(serialized);
  } catch {
    throw invalidJson();
  }
}

function parseBody(body: unknown): unknown {
  if (Buffer.isBuffer(body)) return parseBody(body.toString('utf8'));
  if (typeof body !== 'string') return body;
  try {
    return JSON.parse(body);
  } catch {
    throw invalidJson();
  }
}

function readRequestBody(request: ApiRequest): unknown {
  try {
    return request.body;
  } catch {
    // A Vercel expõe o corpo JSON por meio de um getter que pode lançar durante
    // o parsing. Convertemos essa falha de entrada em 400 antes que vire 500.
    throw invalidJson();
  }
}

function requestIp(request: ApiRequest): string {
  // Na Vercel, este cabeçalho é inserido pela plataforma. X-Forwarded-For e
  // X-Real-IP podem ser fornecidos pelo próprio cliente e não podem decidir um
  // bucket de rate limit; fora da Vercel, usamos somente o endereço do socket.
  return header(request, 'x-vercel-forwarded-for').split(',')[0]?.trim()
    || request.socket?.remoteAddress
    || 'unknown';
}

function validateOrigin(request: ApiRequest): void {
  const origin = header(request, 'origin');
  const allowedOrigins = allowedSiteOrigins();
  if (!allowedOrigins.size) {
    throw new RequestValidationError('O recebimento online ainda não está configurado.', 503, 'origin_not_configured');
  }
  if (!allowedOrigins.has(origin)) {
    throw new RequestValidationError('Origem não autorizada.', 403, 'origin_not_allowed');
  }
}

export async function handleLeadRequest(kind: LeadKind, request: ApiRequest, response: ApiResponse) {
  const correlationId = createCorrelationId();
  const deadlineController = new AbortController();
  const deadline = Date.now() + LEAD_TOTAL_TIME_BUDGET_MS;
  const deadlineTimeout = setTimeout(() => deadlineController.abort(), LEAD_TOTAL_TIME_BUDGET_MS);
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('X-Request-Id', correlationId);
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    response.status(405).json({ error: 'method_not_allowed', message: 'Método não permitido.' });
    clearTimeout(deadlineTimeout);
    return;
  }

  let version: ContractVersion | undefined;
  try {
    version = resolveContractVersion(request.headers);
    // E-044: os cabeçalhos de descontinuação saem antes de qualquer falha —
    // quem ainda usa a v1 recebe o aviso também nas respostas de erro. A v2
    // não leva aviso. Versão desconhecida (400) nunca chega aqui: o throw de
    // resolveContractVersion acontece antes desta linha.
    for (const [name, value] of Object.entries(contractVersionHeaders(version))) response.setHeader(name, value);
    const contentType = header(request, 'content-type').split(';', 1)[0]?.trim().toLowerCase();
    if (contentType !== 'application/json') {
      throw new RequestValidationError('Envie o conteúdo como application/json.', 415, 'unsupported_media_type');
    }
    validateOrigin(request);
    // D26: o contador de uso da v1 só deve contar origem permitida — por isso
    // o registro fica depois da checagem acima, nunca antes.
    logServerInfo('site_contract_version_used', { version, endpoint: `${kind}-requests` });
    const requestBody = readRequestBody(request);
    if (bodySize(requestBody) > 64 * 1024) {
      throw new RequestValidationError('A solicitação ultrapassa o limite permitido.', 413, 'payload_too_large');
    }
    const normalizedPayload = normalizeLeadPayload(kind, parseBody(requestBody));
    const idempotencyKey = header(request, 'idempotency-key');
    if (idempotencyKey && idempotencyKey !== normalizedPayload.clientRequestId) {
      throw new RequestValidationError('A chave de idempotência não corresponde à solicitação.', 409, 'idempotency_key_mismatch');
    }
    const metadata = {
      ip: requestIp(request),
      userAgent: header(request, 'user-agent'),
      origin: header(request, 'origin'),
    };
    await enforceLeadPreflightRateLimit(
      kind,
      normalizedPayload.clientRequestId,
      metadata,
      deadlineController.signal,
    );
    const payload = normalizedPayload.source === 'site-promo-brindes'
      ? await reconcileQuoteItems(normalizedPayload, deadlineController.signal)
      : normalizedPayload;
    const result = await persistLead(kind, payload, metadata, deadlineController.signal, normalizedPayload);
    logServerInfo('site_lead_request_persisted', { kind, requestId: result.requestId, duplicate: result.duplicate, correlationId });
    const confirmations = payload.source === 'site-promo-brindes'
      ? result.duplicate || Date.now() > deadline - MIN_CONFIRMATION_WINDOW_MS
        // O atalho nao chama deliverQuoteConfirmationsNow, entao repete aqui a
        // unica pergunta que muda a promessa feita ao visitante: existe
        // provedor de WhatsApp neste ambiente? Sem isto, repeticao idempotente
        // e pouco tempo restante voltavam a exibir "Registrado para envio".
        ? { email: emailChannelConfigured() ? 'pending' as const : 'unavailable' as const, whatsapp: payload.notificationPreferences.whatsappCopy ? (whatsappChannelConfigured() ? 'pending' as const : 'unavailable' as const) : 'not_requested' as const }
        : await deliverQuoteConfirmationsNow(result.requestId, payload.notificationPreferences.whatsappCopy, correlationId)
      : undefined;
    // PF-01: alerta comercial do lead recém-submetido. Só tenta se sobrar
    // tempo confortável dentro do orçamento da requisição (o webhook usa até
    // COMMERCIAL_ALERT_TIMEOUT_MS); sem endpoint configurado devolve 'pending'
    // sem conexão — o cron /api/commercial-alerts drena o backlog.
    // Repetições idempotentes (200) nunca realertam.
    // Vale para os dois tipos de lead: `source` é união fechada de dois
    // valores (contracts.ts:38 e :62) e ambos alertam o comercial.
    const commercialAlert = !result.duplicate
      && Date.now() < deadline - COMMERCIAL_ALERT_TIMEOUT_MS
      ? await deliverCommercialTeamAlertNow(result.requestId, { correlationId, signal: deadlineController.signal })
      : undefined;
    response.status(result.duplicate ? 200 : 201).json({
      ...result,
      ...(confirmations ? { confirmations } : {}),
      ...(commercialAlert !== undefined ? { commercialAlert } : {}),
    });
  } catch (error) {
    if (error instanceof ApiError) {
      // version fica undefined só quando resolveContractVersion recusou o
      // cabeçalho (400 unsupported_contract_version): nenhum aviso de
      // descontinuação é prometido para uma versão que não existe.
      sendApiError(response, error, version ?? 'v2');
      return;
    }
    if (error instanceof SiteDatabaseError) {
      response.status(error.status).json({ error: error.code, message: error.message });
      return;
    }
    if (deadlineController.signal.aborted) {
      response.status(503).json({
        error: 'request_deadline_exceeded',
        message: 'A solicitação demorou mais que o esperado. Tente novamente.',
      });
      return;
    }
    logServerError('site_lead_request_failed', { kind, correlationId, errorClass: errorClass(error) });
    response.status(500).json({ error: 'internal_error', message: 'Não conseguimos processar sua solicitação.' });
  } finally {
    clearTimeout(deadlineTimeout);
  }
}
