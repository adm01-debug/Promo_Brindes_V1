import { logServerInfo } from './observability.js';

/**
 * E-042: versão do formato de evento de cada provedor de webhook.
 *
 * - **v1**: o formato histórico. Defeito permanente do payload (formato fora do
 *   contrato do provedor, carimbo de hora inválido) é recusado com 400.
 * - **v2**: mesmo evento, mesma assinatura, mesmo limite de corpo; muda só o que
 *   se faz com defeito **permanente** — a resposta é 200 com
 *   `{ ok: true, applied: false, reason }`. O provedor para de reentregar algo
 *   que nunca vai passar (Svix e Meta reentregam qualquer resposta fora de 2xx
 *   em backoff, para sempre). Falha transitória continua 5xx, que pede
 *   reentrega, e assinatura inválida continua 401 antes de tudo.
 */
export type WebhookEventVersion = 'v1' | 'v2';

export const WEBHOOK_VERSION_HEADER = 'x-webhook-version';

/**
 * Apelidos aceitos no cabeçalho, um lugar só. Cabeçalho ausente ou vazio
 * continua sendo v1, o formato histórico — é o que mantém em pé todo provedor
 * já configurado, que não manda este cabeçalho.
 */
const VERSION_ALIASES: Readonly<Record<string, WebhookEventVersion>> = {
  '': 'v1',
  v1: 'v1',
  1: 'v1',
  v2: 'v2',
  2: 'v2',
};

/** Mensagem única da recusa de versão, para não divergir entre os handlers. */
export const UNSUPPORTED_WEBHOOK_VERSION_MESSAGE = 'Versão de webhook não suportada. Use v1 ou v2.';

/**
 * Descontinuação da v1 de webhook, no mesmo mecanismo da v1 do contrato de
 * entrada (`api/_lib/contractVersion.ts`): a v1 continua funcionando e só
 * avisa quem a usa que há sucessora.
 * `@1798761600` (RFC 9745) = 2027-01-01T00:00:00Z.
 * `Sunset` (RFC 8594) = 2027-07-01, prazo mais longo que o do contrato de
 * entrada porque mudar a versão depende do provedor externo, não do site.
 * Data confirmada pelo dono em 26/12/2026
 * (`docs/decisoes/2026-12-26-sunset-v1-webhooks-de-entrada.md`); mudá-la de novo
 * é decisão dele, não do agente. Desligar a v1 é PR própria, depois de conferir
 * no log `site_webhook_version_used` que nenhum provedor ainda a usa.
 */
const V1_DEPRECATION = '@1798761600';
const V1_SUNSET = 'Thu, 01 Jul 2027 00:00:00 GMT';

/** Cabeçalhos de descontinuação. A v2 é a corrente: não leva nenhum. */
export function webhookVersionHeaders(version: WebhookEventVersion): Record<string, string> {
  if (version !== 'v1') return {};
  return { Deprecation: V1_DEPRECATION, Sunset: V1_SUNSET };
}

/**
 * Versão declarada no cabeçalho. Ausente ou vazia = v1, o formato histórico;
 * qualquer outro valor é `null` — o handler responde 400 e não chama RPC.
 */
export function resolveWebhookVersion(headers: Headers, provider: string): WebhookEventVersion | null {
  const value = (headers.get(WEBHOOK_VERSION_HEADER) || '').trim().toLowerCase();
  const version: WebhookEventVersion | null = (Object.hasOwn(VERSION_ALIASES, value) ? VERSION_ALIASES[value] : null) ?? null;
  logServerInfo('site_webhook_version_used', { provider, version: version ?? 'unsupported' });
  return version;
}
