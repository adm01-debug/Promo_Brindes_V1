import { requestSiteRpc } from './siteDatabase.js';
import type { SiteRpcArgs, SiteRpcName } from './siteRpcContract.js';
import { errorClass, logServerError, logServerWarning, logServerInfo } from './observability.js';
import { UUID_PATTERN } from './identifiers.js';
import { internalEmail } from './internalEmail.js';
import { briefingContextLines, safeBriefing, safeCampaign } from './notificationProviders.js';
import type { NotificationBriefing, NotificationCampaign } from './notificationTypes.js';
import { FIRST_REPLY_SLA_BUSINESS_HOURS, businessHoursElapsed } from '../../shared/businessHours.js';

/**
 * Alerta comercial (PF-01): quando um lead submete orçamento, o time vende
 * precisa ser notificado. O job comercial enfileirado pelo banco
 * (audience 'commercial_team') é entregue aqui, direto ou pelo cron
 * /api/commercial-alerts, por webhook HTTPS do time quando ele existe
 * (COMMERCIAL_TEAM_WEBHOOK_URL) e por e-mail interno como alternativa: sem
 * destino nenhum o lead fica anos na fila sem ninguém ser avisado.
 *
 * Orçamento de uma tentativa síncrona, com folga sobre o maxDuration de 30s
 * das rotas de lead (vercel.json). Exportado para o gate de CI
 * tests/api/maxDuration.test.ts.
 */
export const COMMERCIAL_ALERT_TIMEOUT_MS = 7_000;

export type CommercialAlertChannel = 'webhook' | 'email';

/** Canal que vai entregar o alerta. Webhook do time quando configurado; e-mail
 * interno quando há provedor transacional (RESEND_API_KEY + SITE_EMAIL_FROM);
 * null quando não há destino — nesse caso a rodada não reivindica job. */
export function commercialAlertChannel(): CommercialAlertChannel | null {
  if (process.env.COMMERCIAL_TEAM_WEBHOOK_URL?.trim()) return 'webhook';
  if (process.env.RESEND_API_KEY?.trim() && process.env.SITE_EMAIL_FROM?.trim()) return 'email';
  return null;
}

let missingChannelReported = false;

/** Loga uma vez por instância que a rodada seguiu sem destino comercial --
 * o lead continua na fila e ninguém foi avisado. Sem este aviso operacional,
 * o silêncio do cron parecia saúde. Exportado para o teste que zera o flag. */
export function resetCommercialAlertWarnings(): void {
  missingChannelReported = false;
}

function reportMissingChannel(surface: 'sync' | 'cron'): void {
  if (missingChannelReported) return;
  missingChannelReported = true;
  logServerWarning('commercial_alert_channel_missing', {
    surface,
    reason: 'commercial_team_webhook_url_or_email_provider_not_configured',
    preview: process.env.VERCEL_ENV === 'preview',
  });
}

/** Alerta comercial real só em produção; preview/dev não notificam o time.
 * Mesmo critério do guard de preview das confirmações (api/notifications.ts
 * configuredChannels). Sem esta trava, um deploy preview reivindicaria job e
 * dispararia alerta comercial real com payload de teste. Avaliada em runtime
 * (RPC/entrega) para ler o env do momento. */
export function commercialAlertsEnabled(surface: 'sync' | 'cron' = 'sync'): boolean {
  const enabled = process.env.VERCEL_ENV !== 'preview' && commercialAlertChannel() !== null;
  if (!enabled) reportMissingChannel(surface);
  return enabled;
}


export interface CommercialAlertJob {
  id: string;
  leaseToken: string;
  existingProvider: string | null;
  existingProviderMessageId: string | null;
  requestId: string;
  /** 'quote' | 'contact'. Jobs de orçamento já reivindicados antes deste
   * deploy não trazem o campo e o parse os normaliza como 'quote'. */
  requestKind: 'quote' | 'contact' | 'adjustment';
  /** Só no ajuste: orçamento dono e quantos ajustes seguem em aberto nele. */
  quoteRequestId: string;
  pendingAdjustments: number;
  attempt: number;
  protocol: string;
  recipientEmail: string;
  recipientPhone: string;
  contactName: string;
  company: string;
  submittedAt: string;
  /** Data de recebimento que o cliente pediu (AAAA-MM-DD); vazia quando não informou. */
  desiredDeadline: string;
  /** E262: contexto da ação, só no orçamento. Texto livre (observações, nome da ação) não entra:
   * vai a indicação `hasFreeText`, pela mesma minimização do recado do kit. */
  city: string;
  campaign?: NotificationCampaign;
  briefing?: NotificationBriefing;
  hasFreeText: boolean;
  items: Array<{
    name: string; sku: string; quantity: number; colorName: string | null;
    /** Z-174: a personalização do kit. O TEXTO do recado não entra no envelope
     * (minimização da migration 20261117010000, igual à mensagem do contato):
     * vai só o ponteiro `kitHasMessage`, e o comercial lê o recado na fila do
     * back-office. */
    kitBoxName?: string;
    kitHasMessage?: boolean;
    kitCustomPackaging?: boolean;
  }>;
  /** Só no contato: o orçamento não tem canal preferido nem página de origem
   * no envelope. O texto livre da mensagem fica fora, por minimização
   * (migration 20261117010000). */
  preferredChannel: string;
  pageUrl: string;
}

function safeText(value: unknown, max: number): string {
  return typeof value === 'string' ? value.replace(/[\r\n]+/g, ' ').trim().slice(0, max) : '';
}

/** O payload reivindicado vem do banco e é JSON não confiável em runtime;
 * valida a forma mínima antes de usar, no mesmo espírito do parseJobs das
 * confirmações (api/notifications.ts). */
export function parseCommercialAlertJob(value: unknown): CommercialAlertJob | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const job = value as Record<string, unknown>;
  if (!UUID_PATTERN.test(String(job.id)) || !UUID_PATTERN.test(String(job.leaseToken))
    || !UUID_PATTERN.test(String(job.requestId))
    || !Number.isInteger(job.attempt) || Number(job.attempt) < 1 || Number(job.attempt) > 5) {
    return null;
  }
  const items: CommercialAlertJob['items'] = [];
  if (Array.isArray(job.items)) {
    for (const rawItem of job.items.slice(0, 50)) {
      if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) return null;
      const item = rawItem as Record<string, unknown>;
      if (!Number.isInteger(item.quantity) || Number(item.quantity) < 1) return null;
      const kitBoxName = safeText(item.kitBoxName, 60);
      items.push({
        name: safeText(item.name, 240),
        sku: safeText(item.sku, 120),
        quantity: Number(item.quantity),
        colorName: safeText(item.colorName, 120) || null,
        ...(kitBoxName ? { kitBoxName } : {}),
        ...(item.kitHasMessage === true ? { kitHasMessage: true } : {}),
        ...(item.kitCustomPackaging === true ? { kitCustomPackaging: true } : {}),
      });
    }
  }
  return {
    id: String(job.id),
    leaseToken: String(job.leaseToken),
    existingProvider: safeText(job.existingProvider, 80) || null,
    existingProviderMessageId: safeText(job.existingProviderMessageId, 240) || null,
    requestId: String(job.requestId),
    requestKind: job.requestKind === 'contact' ? 'contact'
      : job.requestKind === 'adjustment' ? 'adjustment' : 'quote',
    attempt: Number(job.attempt),
    quoteRequestId: safeText(job.quoteRequestId, 40),
    pendingAdjustments: Number.isInteger(job.pendingAdjustments) && Number(job.pendingAdjustments) >= 0
      ? Number(job.pendingAdjustments) : 0,
    protocol: safeText(job.protocol, 40),
    recipientEmail: safeText(job.recipientEmail, 160).toLowerCase(),
    recipientPhone: safeText(job.recipientPhone, 24),
    contactName: safeText(job.contactName, 100),
    company: safeText(job.company, 150),
    submittedAt: safeText(job.submittedAt, 50),
    desiredDeadline: /^\d{4}-\d{2}-\d{2}$/.test(String(job.desiredDeadline)) ? String(job.desiredDeadline) : '',
    city: safeText(job.city, 120),
    campaign: safeCampaign(job.campaign),
    briefing: safeBriefing(job.briefing),
    hasFreeText: job.hasFreeText === true,
    items,
    preferredChannel: safeText(job.preferredChannel, 20),
    pageUrl: safeText(job.pageUrl, 500),
  };
}

async function rpc<Name extends SiteRpcName, T = unknown>(name: Name, body: SiteRpcArgs<Name>, signal: AbortSignal): Promise<T> {
  return requestSiteRpc(name, body, async (response) => {
    if (!response.ok) throw new Error(`commercial_alert_${name}_failed`);
    return response.json() as Promise<T>;
  }, { signal });
}

function parseBooleanRpc(value: unknown, name: string): boolean {
  if (typeof value !== 'boolean') throw new Error(`commercial_alert_invalid_${name}_response`);
  return value;
}

/** Persiste o aceite do webhook assim que ele responde (R01): se a
 * finalização falhar em seguida, a próxima tentativa vê
 * existingProvider/existingProviderMessageId e apenas finaliza, sem
 * reenviar. Evita duplicar o alerta quando a rede oscila. */
async function recordProviderAcceptance(job: CommercialAlertJob, delivery: { provider: string; id: string }, signal: AbortSignal): Promise<void> {
  try {
    const accepted = parseBooleanRpc(await rpc('record_site_notification_provider_acceptance', {
      p_delivery_id: job.id, p_lease_token: job.leaseToken, p_provider: delivery.provider, p_provider_message_id: delivery.id,
    }, signal), 'record_site_notification_provider_acceptance');
    if (!accepted) {
      logServerWarning('commercial_alert_provider_acceptance_unconfirmed', { requestId: job.requestId, errorClass: 'lease_not_confirmed' });
    }
  } catch (error) {
    logServerWarning('commercial_alert_provider_acceptance_unconfirmed', { requestId: job.requestId, errorClass: errorClass(error) });
  }
}

async function finalize(job: CommercialAlertJob, status: 'sent' | 'failed', signal: AbortSignal, delivery?: { provider: string; id: string }, errorCode?: string): Promise<boolean> {
  try {
    const result = await rpc('finalize_site_notification_delivery', {
      p_delivery_id: job.id,
      p_lease_token: job.leaseToken,
      p_status: status,
      // Omitidos em vez de null, como em notifications.ts: os opcionais têm
      // `default null` na função, então o efeito no banco é o mesmo (E-164).
      p_provider: delivery?.provider || undefined,
      p_provider_message_id: delivery?.id || undefined,
      p_error_code: errorCode?.slice(0, 120) || undefined,
    }, signal);
    return parseBooleanRpc(result, 'finalize_site_notification_delivery');
  } catch {
    return false;
  }
}

/** Corpo do alerta por e-mail: o mesmo envelope do lead em texto puro, com um
 * ponteiro para a fila no back-office. Nada de credencial nem de texto livre do
 * titular — a minimização da migration 20261117010000 vale para os dois canais. */
/** Z-174: caixa e embalagem são do kit inteiro, não de cada componente —
 * aparecem uma vez cada, no mesmo critério do `confirmationContext` da
 * confirmação do cliente (api/_lib/notificationProviders.ts). */
function kitPersonalizationLines(items: CommercialAlertJob['items']): string[] {
  const boxes = [...new Set(items.map((item) => item.kitBoxName).filter((value): value is string => Boolean(value)))];
  const lines = [
    ...boxes.map((box) => `Caixa do kit: ${box}`),
    items.some((item) => item.kitCustomPackaging) ? 'Embalagem personalizada: a combinar com o cliente' : '',
    items.some((item) => item.kitHasMessage) ? 'Recado para a caixa: o cliente escreveu um — o texto está no orçamento no back-office.' : '',
  ].filter((value): value is string => Boolean(value));
  return lines.length > 0 ? ['', ...lines] : [];
}

/** E262: o briefing vai no próprio e-mail, que é o canal que o comercial de fato abre. */
/** Z-222: prazo de primeira resposta visível para quem recebe o alerta. O
 * back-office já mostra a idade em horas úteis (`queueWaitState`); o time que
 * recebe por e-mail ou webhook não tinha como saber quanto ainda restava.
 * Só aparece quando o prazo vale (orçamento recém-submetido), porque a
 * mensagem do cron pode chegar horas depois do lead — aí o texto diria
 * "faltam X" para um prazo já vencido. */
function firstReplyDeadlineLine(job: CommercialAlertJob, nowMs: number): string[] {
  const remaining = firstReplyDeadlineHours(job, nowMs);
  if (remaining === null) return [];
  return [`Primeira resposta até ${formatBusinessHours(remaining)} úteis a partir do envio`];
}

/** Horas úteis que ainda restam do prazo de primeira resposta, ou `null`
 * quando o prazo não se aplica (contato, ajuste, data inválida) ou já venceu. */
function firstReplyDeadlineHours(job: CommercialAlertJob, nowMs: number): number | null {
  if (job.requestKind !== 'quote' || !job.submittedAt) return null;
  const submitted = Date.parse(job.submittedAt);
  if (Number.isNaN(submitted)) return null;
  const elapsed = businessHoursElapsed(submitted, nowMs);
  if (elapsed >= FIRST_REPLY_SLA_BUSINESS_HOURS) return null;
  return FIRST_REPLY_SLA_BUSINESS_HOURS - elapsed;
}

function formatBusinessHours(hours: number): string {
  // Arredonda para cima: quem corre contra o prazo não pode ler "3 h" quando
  // ainda restam 3 h 48 min.
  const whole = Math.ceil(hours);
  if (whole < 1) return 'menos de 1 h';
  return `${whole} h`;
}

function briefingLines(job: CommercialAlertJob): string[] {
  const lines = [
    ...briefingContextLines(job.campaign, job.briefing),
    ...(job.city ? [`Cidade: ${job.city}`] : []),
    ...(job.hasFreeText ? ['O cliente também escreveu observações: estão no painel de orçamentos.'] : []),
  ];
  return lines.length > 0 ? ['', 'Briefing:', ...lines.map((line) => `- ${line}`)] : [];
}

function commercialAlertEmailBody(job: CommercialAlertJob): string {
  const lines = job.requestKind === 'contact'
    ? [
        'Novo contato pelo site.',
        '',
        `Nome: ${job.contactName || '-'}`,
        `E-mail: ${job.recipientEmail || '-'}`,
        `Telefone: ${job.recipientPhone || '-'}`,
        `Canal preferido: ${job.preferredChannel || '-'}`,
        `Página de origem: ${job.pageUrl || '-'}`,
        `Recebido em: ${job.submittedAt || '-'}`,
      ]
    : job.requestKind === 'adjustment'
      ? [
          'Novo pedido de ajuste em um orçamento.',
          '',
          `Protocolo: ${job.protocol || '-'}`,
          `Empresa: ${job.company || '-'}`,
          `Contato: ${job.contactName || '-'}`,
          `E-mail: ${job.recipientEmail || '-'}`,
          `Telefone: ${job.recipientPhone || '-'}`,
          `Recebido em: ${job.submittedAt || '-'}`,
          `Ajustes em aberto no mesmo orçamento: ${job.pendingAdjustments}`,
          '',
          'O texto do ajuste fica na tela do back-office, junto do orçamento.',
        ]
      : [
        'Novo orçamento pelo site.',
        '',
        `Protocolo: ${job.protocol || '-'}`,
        `Empresa: ${job.company || '-'}`,
        `Contato: ${job.contactName || '-'}`,
        `E-mail: ${job.recipientEmail || '-'}`,
        `Telefone: ${job.recipientPhone || '-'}`,
        `Recebido em: ${job.submittedAt || '-'}`,
        ...firstReplyDeadlineLine(job, Date.now()),
        `Cliente quer receber até: ${job.desiredDeadline ? job.desiredDeadline.split('-').reverse().join('/') : 'não informou'}`,
        '',
        'Itens:',
        ...(job.items.length > 0
          ? job.items.map((item) => `- ${item.quantity}x ${item.name || '-'} (${item.sku || '-'}${item.colorName ? `, ${item.colorName}` : ''})`)
          : ['- (sem itens)']),
        ...kitPersonalizationLines(job.items),
        ...briefingLines(job),
      ];
  const origin = process.env.SITE_PUBLIC_ORIGIN?.trim();
  const queue = origin ? `${origin.replace(/\/+$/, '')}/admin/orcamentos` : '';
  // Contato não aparece no painel de orçamentos (src/pages/BackofficePage.tsx):
  // link para uma lista onde o lead não está só atrasaria o comercial.
  // nem o ajuste têm painel próprio: ambos vivem dentro do orçamento.
  return [...lines, ...(job.requestKind === 'contact' || !queue ? [] : ['', `Briefing completo, fila e status: ${job.requestKind === 'quote' ? `${queue}?pedido=${job.requestId}` : queue}`]), ''].join('\n');
}

/** Alerta comercial por e-mail (fallback sem webhook do time): usa o mesmo
 * provedor transacional das confirmações do cliente e o endereço do time. O
 * provider registrado é 'resend' — é ele que o receptor de eventos
 * (api/notification-events-resend.ts) usa para vincular devoluções à entrega. */
async function deliverCommercialAlertByEmail(job: CommercialAlertJob, signal: AbortSignal): Promise<'sent' | 'pending'> {
  const apiKey = process.env.RESEND_API_KEY!.trim();
  const from = process.env.SITE_EMAIL_FROM!.trim();
  const subject = job.requestKind === 'contact'
    ? `Novo contato pelo site — ${job.contactName || 'sem nome'}`
    : job.requestKind === 'adjustment'
      ? `Ajuste pedido no orçamento ${job.protocol || job.requestId} — ${job.company || job.contactName || 'sem empresa'}`
      : `Novo orçamento ${job.protocol || job.requestId} — ${job.company || job.contactName || 'sem empresa'}`;
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        // Chave estável por lead: se a resposta do provedor se perder depois do
        // aceite, a próxima rodada reenviaria o mesmo alerta.
        'Idempotency-Key': `commercial-${job.requestId}-team-email`,
      },
      body: JSON.stringify({
        from,
        to: [internalEmail('COMMERCIAL_TEAM_ALERT_EMAIL')],
        subject: subject.slice(0, 180),
        text: commercialAlertEmailBody(job),
      }),
      signal,
    });
    if (!response.ok) {
      await finalize(job, 'failed', signal, undefined, `commercial_email_${response.status}`);
      return 'pending';
    }
    const payload = (await response.json().catch(() => null)) as { id?: unknown } | null;
    const deliveryId = safeText(payload?.id, 240) || `${job.protocol || job.requestId}`;
    await recordProviderAcceptance(job, { provider: 'resend', id: deliveryId }, signal);
    const finalized = await finalize(job, 'sent', signal, { provider: 'resend', id: deliveryId });
    return finalized ? 'sent' : 'pending';
  } catch (error) {
    logServerWarning('commercial_alert_email_failed', { requestId: job.requestId, errorClass: errorClass(error) });
    return 'pending';
  }
}

/** Entrega o payload do lead (envelope comercial) ao webhook do time. Nada de
 * credencial vai no corpo; o webhook confia no token de Authorization. */
export async function deliverCommercialAlertJob(job: CommercialAlertJob, signal: AbortSignal): Promise<'sent' | 'pending'> {
  if (!commercialAlertsEnabled()) {
    // Preview/dev ou nenhum destino configurado: não entrega — o job fica
    // disponível para o cron em produção.
    return 'pending';
  }
  // Reconciliação: tentativa anterior obteve aceite mas não concluiu a
  // finalização. Não reenvia — apenas finaliza.
  if (job.existingProvider && job.existingProviderMessageId) {
    const confirmed = await finalize(job, 'sent', signal, { provider: job.existingProvider, id: job.existingProviderMessageId });
    return confirmed ? 'sent' : 'pending';
  }
  if (commercialAlertChannel() === 'email') return deliverCommercialAlertByEmail(job, signal);

  const webhookUrl = process.env.COMMERCIAL_TEAM_WEBHOOK_URL!.trim();
  let url: URL;
  try {
    url = new URL(webhookUrl);
  } catch {
    logServerWarning('commercial_alert_webhook_invalid_url', { requestId: job.requestId });
    return 'pending';
  }
  if (url.protocol !== 'https:') {
    logServerWarning('commercial_alert_webhook_not_https', { requestId: job.requestId });
    return 'pending';
  }

  const token = process.env.COMMERCIAL_TEAM_WEBHOOK_TOKEN?.trim();
  const deliveryId = `${job.protocol || job.requestId}`;
  const envelope = job.requestKind === 'contact'
    ? {
        event: 'contact_request_submitted',
        occurredAt: job.submittedAt || new Date().toISOString(),
        requestId: job.requestId,
        contact: { name: job.contactName, email: job.recipientEmail, phone: job.recipientPhone },
        preferredChannel: job.preferredChannel,
        pageUrl: job.pageUrl,
      }
    : job.requestKind === 'adjustment'
      ? {
          event: 'adjustment_requested',
          occurredAt: job.submittedAt || new Date().toISOString(),
          protocol: job.protocol,
          requestId: job.requestId,
          quoteRequestId: job.quoteRequestId || job.requestId,
          contact: { name: job.contactName, email: job.recipientEmail, phone: job.recipientPhone, company: job.company },
          pendingAdjustments: job.pendingAdjustments,
        }
      : {
        event: 'quote_request_submitted',
        occurredAt: job.submittedAt || new Date().toISOString(),
        protocol: job.protocol,
        requestId: job.requestId,
        contact: { name: job.contactName, email: job.recipientEmail, phone: job.recipientPhone, company: job.company },
        items: job.items,
        // Z-222: prazo de primeira resposta em horas úteis restantes, para o
        // destino do webhook medir o mesmo prazo que o back-office mostra.
        ...(() => {
          const remaining = firstReplyDeadlineHours(job, Date.now());
          return remaining === null ? {} : { firstReplyDeadlineBusinessHours: remaining };
        })(),
        ...(job.city ? { city: job.city } : {}),
        ...(job.campaign ? { campaign: job.campaign } : {}),
        ...(job.briefing ? { briefing: job.briefing } : {}),
        ...(job.hasFreeText ? { hasFreeText: true } : {}),
      };
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Idempotency-Key permite ao destino deduplicar reenvios (ex.: a
        // resposta se perdeu na rede e a tentativa segue pendente).
        'Idempotency-Key': `commercial-${job.requestId}`,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      // E-040: versão do contrato do envelope; campo novo, os demais não mudam.
      body: JSON.stringify({ version: 'v1', ...envelope }),
      signal,
    });
    if (!response.ok) {
      await finalize(job, 'failed', signal, undefined, `commercial_webhook_${response.status}`);
      return 'pending';
    }
    // Aceite gravado antes da finalização — mesma proteção R01/R02 das
    // confirmações do cliente.
    await recordProviderAcceptance(job, { provider: 'commercial-webhook', id: deliveryId }, signal);
    const finalized = await finalize(job, 'sent', signal, { provider: 'commercial-webhook', id: deliveryId });
    return finalized ? 'sent' : 'pending';
  } catch (error) {
    logServerWarning('commercial_alert_webhook_failed', { requestId: job.requestId, errorClass: errorClass(error) });
    return 'pending';
  }
}

export type CommercialAlertResult = 'sent' | 'pending';

export interface CommercialAlertOptions {
  correlationId?: string;
  /** Sinal externo do orçamento da requisição; aborta junto com o timeout
   * próprio do alerta (quem tiver o prazo menor decide). */
  signal?: AbortSignal;
}

/** Dispara o alerta comercial do orçamento recém-submetido (fluxo síncrono do
 * POST /api/quote-requests). Reivindica um único job com o próprio requestId;
 * sem endpoint configurado, devolve 'pending' sem conexão — o cron
 * /api/commercial-alerts drena o backlog depois. */
export async function deliverCommercialTeamAlertNow(requestId: string, options: CommercialAlertOptions = {}): Promise<CommercialAlertResult> {
  if (!UUID_PATTERN.test(requestId)) return 'pending';
  // Sem endpoint configurado ou preview, o claim do job é inútil: o job
  // ficaria reivindicado (attempts+1) e o cron não o recupera nesta janela.
  // Check antes do claim evita consumir tentativas do lead na fila.
  if (!commercialAlertsEnabled()) return 'pending';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), COMMERCIAL_ALERT_TIMEOUT_MS);
  const onExternalAbort = () => controller.abort();
  const externalSignal = options.signal;
  if (externalSignal?.aborted) {
    controller.abort();
  } else if (externalSignal) {
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }
  try {
    const raw = await rpc('claim_site_commercial_team_alert', { p_request_id: requestId }, controller.signal);
    if (!raw) return 'pending';
    const job = parseCommercialAlertJob(raw);
    if (!job) {
      logServerWarning('commercial_alert_invalid_payload', { requestId, correlationId: options.correlationId || null });
      return 'pending';
    }
    const outcome = await deliverCommercialAlertJob(job, controller.signal);
    logServerInfo('commercial_alert_completed', { requestId, correlationId: options.correlationId || null, outcome });
    return outcome;
  } catch (error) {
    logServerError('commercial_alert_failed', { requestId, correlationId: options.correlationId || null, errorClass: errorClass(error) });
    return 'pending';
  } finally {
    clearTimeout(timeout);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}
