import { logServerInfo } from './observability.js';

/**
 * E-042: versão do formato de evento de cada provedor de webhook. A v1 é o
 * formato que já está em produção; um `v2` do provedor entra como novo valor
 * aqui e como novo caso no despacho, sem duplicar o handler nem a assinatura.
 */
export type WebhookEventVersion = 'v1';

export const WEBHOOK_VERSION_HEADER = 'x-webhook-version';

/**
 * Versão declarada no cabeçalho. Ausente ou vazia = v1, o formato histórico;
 * qualquer outro valor é `null` — o handler responde 400 e não chama RPC.
 */
export function resolveWebhookVersion(headers: Headers, provider: string): WebhookEventVersion | null {
  const value = (headers.get(WEBHOOK_VERSION_HEADER) || '').trim().toLowerCase();
  const version: WebhookEventVersion | null = !value || value === 'v1' || value === '1' ? 'v1' : null;
  logServerInfo('site_webhook_version_used', { provider, version: version ?? 'unsupported' });
  return version;
}
