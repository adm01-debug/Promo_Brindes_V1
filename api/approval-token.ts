import type { ApiRequest, ApiResponse } from './_lib/apiTypes.js';
import { errorClass, logServerError } from './_lib/observability.js';
import { allowedSiteOrigins } from './_lib/siteOrigin.js';
import { campaignShareSecret } from './_lib/campaignShareSecret.js';
import { signCampaignToken } from '../shared/campaignToken.js';
import { approvalTokenPayload } from '../shared/approvalToken.js';

/**
 * Z-206: assina a capa da página de aprovação (`/aprovar/:token?c=...`).
 *
 * O token da página continua sendo o da seleção compartilhada; esta capa só
 * carrega o que a pessoa escreveu (nome da campanha, ideia, primeiro nome,
 * versão). Mesmo segredo e mesmo molde do token da campanha, para o verbo de
 * leitura ser um só em `api/site-page?page=aprovar`.
 */

const MAX_BODY_BYTES = 4 * 1024;

function header(request: ApiRequest, name: string): string {
  const value = request.headers[name] ?? request.headers[name.toLowerCase()];
  return Array.isArray(value) ? value[0] || '' : value || '';
}

function requireOrigin(request: ApiRequest) {
  const allowedOrigins = allowedSiteOrigins();
  const origin = header(request, 'origin');
  if (allowedOrigins.size && !allowedOrigins.has(origin)) {
    const error = new Error('Origem não autorizada.') as Error & { status?: number; code?: string };
    error.status = 403;
    error.code = 'origin_not_allowed';
    throw error;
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
  try {
    const contentType = header(request, 'content-type').split(';', 1)[0]?.trim().toLowerCase();
    if (contentType !== 'application/json') {
      response.status(415).json({ error: 'unsupported_media_type', message: 'Envie o conteúdo como application/json.' });
      return;
    }
    requireOrigin(request);
    const serialized = JSON.stringify(request.body ?? null);
    if (!serialized || Buffer.byteLength(serialized) > MAX_BODY_BYTES) {
      response.status(serialized ? 413 : 400).json({
        error: serialized ? 'payload_too_large' : 'invalid_approval',
        message: serialized ? 'A solicitação ultrapassa o limite permitido.' : 'Envie a capa da campanha.',
      });
      return;
    }
    const payload = approvalTokenPayload(JSON.parse(serialized));
    const token = payload
      ? await signCampaignToken({ ...payload, t: Math.floor(Date.now() / 1000) }, campaignShareSecret())
      : null;
    if (!token) {
      response.status(400).json({ error: 'invalid_approval', message: 'A capa precisa do nome da campanha.' });
      return;
    }
    response.status(201).json({ token });
  } catch (error) {
    const status = (error as { status?: number }).status ?? 400;
    if (status >= 500) logServerError('approval_token_failed', { errorClass: errorClass(error) });
    response.status(status).json({
      error: (error as { code?: string }).code ?? 'invalid_approval',
      message: status === 403 ? 'Origem não autorizada.' : 'Não foi possível gerar o resumo agora.',
    });
  }
}
