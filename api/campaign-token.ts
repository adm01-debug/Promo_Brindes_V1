import type { ApiRequest, ApiResponse } from './_lib/apiTypes.js';
import { errorClass, logServerError } from './_lib/observability.js';
import { allowedSiteOrigins } from './_lib/siteOrigin.js';
import { campaignShareSecret } from './_lib/campaignShareSecret.js';
import { signCampaignToken } from '../shared/campaignToken.js';

/**
 * Z-093: assina o resultado do Modo escolha para o link compartilhavel.
 *
 * Sem tabela: o payload vai e volta dentro do proprio token, assinado com
 * HMAC-SHA256. Quem le o link e `api/site-page?page=campanha` (HTML) e
 * `shared/socialImages.ts` (capa social, Z-092) — os tres usam
 * `shared/campaignToken.ts`, entao a checagem e identica.
 */

const MAX_BODY_BYTES = 8 * 1024;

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
        error: serialized ? 'payload_too_large' : 'invalid_campaign',
        message: serialized ? 'A solicitação ultrapassa o limite permitido.' : 'Envie uma campanha válida.',
      });
      return;
    }
    const token = await signCampaignToken(JSON.parse(serialized), campaignShareSecret());
    if (!token) {
      response.status(400).json({ error: 'invalid_campaign', message: 'A campanha precisa de um nome.' });
      return;
    }
    response.status(201).json({ token, path: `/campanha/${token}` });
  } catch (error) {
    const status = (error as { status?: number }).status ?? 400;
    if (status >= 500) logServerError('campaign_token_failed', { errorClass: errorClass(error) });
    response.status(status).json({
      error: (error as { code?: string }).code ?? 'invalid_campaign',
      message: status === 403 ? 'Origem não autorizada.' : 'Não foi possível gerar o link agora.',
    });
  }
}
