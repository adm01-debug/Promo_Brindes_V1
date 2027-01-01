import type { ApiRequest, ApiResponse } from './_lib/apiTypes.js';
import { createSharedSelection, linkSharedSelectionsToRequest, readApprovalResponses, readSharedSelection, recordApprovalResponse, recordMagazineOpen, revokeSharedSelection } from './_lib/sharedSelections.js';
import { encryptPresentPayload } from '../shared/presentToken.js';
import { presentTokenSecret } from './_lib/presentTokenSecret.js';
import { errorClass, logServerError } from './_lib/observability.js';
import { SiteDatabaseError, getSiteDatabaseConfig } from './_lib/siteDatabase.js';
import { allowedSiteOrigins } from './_lib/siteOrigin.js';
import type { FieldIssue } from './_lib/apiError.js';
import { fieldsFromZodError } from './_lib/schemas/zodFields.js';
import {
  sharedSelectionActionSchema,
  sharedSelectionCreateSchema,
  sharedSelectionFields,
  type SharedSelectionAction,
} from './_lib/schemas/sharedSelection.js';

// Cinquenta referências válidas com variantes e nomes de kit no limite ocupam
// cerca de 18 KiB. A margem mantém o contrato público sem abrir payload irrestrito.
const MAX_SHARED_SELECTION_BODY_BYTES = 32 * 1024;

function header(request: ApiRequest, name: string): string {
  const value = request.headers[name] ?? request.headers[name.toLowerCase()];
  return Array.isArray(value) ? value[0] || '' : value || '';
}

function requestIp(request: ApiRequest): string {
  return header(request, 'x-vercel-forwarded-for').split(',')[0]?.trim()
    || request.socket?.remoteAddress
    || 'unknown';
}

// Z-196: o vinculo do link e com a PESSOA (Z-198), conferida pelo banco no mesmo
// instante da criacao. O navegador nao prova nada: a prova e o token do titular.
// Falha aqui nunca impede o link; ela so tira a marca de "montado pela conta".
const publicSiteKey = (config: { publishableKey: string | null; serviceCredential: string }) => config.publishableKey || config.serviceCredential;

async function createdWithAccount(request: ApiRequest): Promise<boolean> {
  const authorization = header(request, 'authorization');
  if (!/^Bearer\s+\S/i.test(authorization)) return false;
  try {
    const config = getSiteDatabaseConfig();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5_000);
    try {
      const response = await fetch(`${config.url}/rest/v1/rpc/has_site_customer_session`, {
        method: 'POST',
        headers: { apikey: publicSiteKey(config), Authorization: authorization, 'Content-Type': 'application/json' },
        body: '{}',
        signal: controller.signal,
      });
      if (!response.ok) return false;
      const found = await response.json().catch(() => null);
      return found === true;
    } finally {
      clearTimeout(timeout);
    }
  } catch (error) {
    logServerError('shared_selection_account_check_failed', { errorClass: errorClass(error) });
    return false;
  }
}

function body(request: ApiRequest): Record<string, unknown> {
  if (header(request, 'content-type').split(';', 1)[0]?.trim().toLowerCase() !== 'application/json') {
    throw new SiteDatabaseError('Envie o conteúdo como application/json.', 'unsupported_media_type', 415);
  }
  let parsed: unknown;
  try {
    const serialized = JSON.stringify(request.body ?? null);
    if (!serialized) throw new Error('empty_body');
    if (Buffer.byteLength(serialized) > MAX_SHARED_SELECTION_BODY_BYTES) {
      throw new SiteDatabaseError('A solicitação ultrapassa o limite permitido.', 'payload_too_large', 413);
    }
    parsed = JSON.parse(serialized);
  } catch (error) {
    if (error instanceof SiteDatabaseError) throw error;
    throw new SiteDatabaseError('Envie uma solicitação válida.', 'invalid_shared_selection', 400);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new SiteDatabaseError('Envie uma solicitação válida.', 'invalid_shared_selection', 400);
  }
  return parsed as Record<string, unknown>;
}

function requireOrigin(request: ApiRequest) {
  const allowedOrigins = allowedSiteOrigins();
  if (!allowedOrigins.size || !allowedOrigins.has(header(request, 'origin'))) {
    throw new SiteDatabaseError('Origem não autorizada.', 'origin_not_allowed', 403);
  }
}

export default async function handler(request: ApiRequest, response: ApiResponse) {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    response.status(405).json({ error: 'method_not_allowed', message: 'Método não permitido.' });
    return;
  }
  // E-004: `fields[]` da recusa. Quando ela vem do schema, os códigos são os de
  // `zodFields`; quando vem de api/_lib/sharedSelections.ts, o `catch` deriva o
  // campo pelo código do erro e pela ação em curso.
  let fields: FieldIssue[] | undefined;
  let action: SharedSelectionAction | null = null;
  try {
    requireOrigin(request);
    const payload = body(request);
    // A ação é a chave do despacho: recusá-la pelo schema distingue `required`
    // (não veio) de `invalid_value` (veio outra), que o `String(... || '')` não
    // conseguia. Status e código seguem os de antes.
    const parsedAction = sharedSelectionActionSchema.safeParse(payload);
    if (!parsedAction.success) {
      fields = fieldsFromZodError(parsedAction.error, payload, 'action');
      throw new SiteDatabaseError('Ação de compartilhamento inválida.', 'invalid_shared_selection_action', 422);
    }
    action = parsedAction.data.action;
    if (action === 'create') {
      // Mesma recusa e mesma mensagem de normalizeSharedSelectionReferences
      // (api/_lib/sharedSelections.ts:92-95), só que aqui o campo sai nomeado.
      const parsedItems = sharedSelectionCreateSchema.safeParse(payload);
      if (!parsedItems.success) {
        fields = fieldsFromZodError(parsedItems.error, payload, 'items');
        throw new SiteDatabaseError('Escolha entre 1 e 50 referências para compartilhar.', 'invalid_shared_selection', 422);
      }
      const result = await createSharedSelection(payload.items, { ip: requestIp(request), userAgent: header(request, 'user-agent'), origin: header(request, 'origin') }, payload.branding, payload.logoConsent === true, await createdWithAccount(request));
      response.status(201).json(result);
      return;
    }
    if (action === 'read') {
      const result = await readSharedSelection(String(payload.token || ''), { ip: requestIp(request), userAgent: header(request, 'user-agent'), origin: header(request, 'origin') });
      // Z-249: abertura de revista e contada pela RPC; sem revista para o token, a RPC nao faz nada.
      if (result) await recordMagazineOpen(String(payload.token || ''));
      response.status(result ? 200 : 404).json(result || { error: 'shared_selection_not_found', message: 'Esta seleção não está disponível.' });
      return;
    }
    if (action === 'revoke') {
      const revoked = await revokeSharedSelection(String(payload.token || ''), String(payload.managementToken || ''), { ip: requestIp(request), userAgent: header(request, 'user-agent'), origin: header(request, 'origin') });
      // E-029: 404 com o mesmo envelope de erro dos demais endpoints (mantém `revoked` por compatibilidade).
      response.status(revoked ? 200 : 404).json(revoked ? { revoked } : { error: 'shared_selection_not_found', message: 'Este link já foi revogado ou expirou.', revoked });
      return;
    }
    if (action === 'approval-response') {
      // Z-217: token invalido ou expirado responde o mesmo 404 da leitura — a
      // RPC usa `unknown_selection` e o link nao revela se existiu.
      const result = await recordApprovalResponse(String(payload.token || ''), payload.acao, payload.nome, payload.recado);
      response.status(201).json(result);
      return;
    }
    if (action === 'approval-responses') {
      const result = await readApprovalResponses(String(payload.token || ''));
      response.status(200).json(result);
      return;
    }
    if (action === 'link-request') {
      // Resposta neutra: não diz se o pedido existe nem quantos links eram dele.
      await linkSharedSelectionsToRequest(payload, { ip: requestIp(request), userAgent: header(request, 'user-agent'), origin: header(request, 'origin') });
      response.status(200).json({ ok: true });
      return;
    }
    if (action === 'present') {
      // Z-290: o QR do kit leva so o que a pagina do presente mostra, dentro de
      // um envelope cifrado. Sem `PRESENT_TOKEN_SECRET` (32+ caracteres) o
      // recurso fica desligado em vez de cair num segredo adivinhado.
      const secret = presentTokenSecret();
      if (!secret) {
        throw new SiteDatabaseError('O QR do presente não está disponível agora.', 'present_token_unavailable', 503);
      }
      const token = await encryptPresentPayload({
        c: payload.campaign,
        m: payload.message,
        i: payload.items,
      }, secret);
      if (!token) {
        throw new SiteDatabaseError('Confira o nome da campanha e as peças do kit.', 'invalid_present_payload', 422);
      }
      response.status(201).json({ token, path: `/presente/${token}` });
      return;
    }
    throw new SiteDatabaseError('Ação de compartilhamento inválida.', 'invalid_shared_selection_action', 422);
  } catch (error) {
    if (error instanceof SiteDatabaseError) {
      const issues = fields ?? sharedSelectionFields(error.code, error.message, action);
      response.status(error.status).json({ error: error.code, message: error.message, ...(issues ? { fields: issues } : {}) });
      return;
    }
    // E-054: o 500 deixa rastro no log (classe do erro, sem dados do visitante).
    logServerError('shared_selection_request_failed', { errorClass: errorClass(error) });
    response.status(500).json({ error: 'internal_error', message: 'Não conseguimos processar este link agora.' });
  }
}
