/**
 * Transporte dos provedores de notificação (e-mail e WhatsApp) e a política de
 * canais configurados. Extraído de api/notifications.ts no E-176: o handler e a
 * fila ficam lá; aqui só mora a conversa com o mundo externo.
 */
import type { NotificationBriefing, NotificationCampaign, NotificationItem, NotificationJob } from './notificationTypes.js';
import { BUSINESS_TIME_ZONE, isBusinessTime } from '../../shared/businessHours.js';
import { firstReplyPromise } from './replyPromise.js';

export type { NotificationJob };

export function safeText(value: unknown, max: number): string {
  return typeof value === 'string' ? value.replace(/[\r\n]+/g, ' ').trim().slice(0, max) : '';
}

/** Como `safeText`, mas mantém as linhas: é o recado da caixa do kit, que o cliente escreve com Enter. */
export function safeMultilineText(value: unknown, max: number): string {
  return typeof value === 'string' ? value.replace(/\r\n?/g, '\n').trim().slice(0, max) : '';
}

export function safeDate(value: unknown): string | undefined {
  const date = safeText(value, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return undefined;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date ? undefined : date;
}

export class ProviderDeliveryError extends Error {
  constructor(code: string, readonly retryAfterSeconds: number | null, readonly definitiveRejection = true) {
    super(code);
  }
}

function retryAfterSeconds(response: Response): number | null {
  if (response.status !== 429 && response.status !== 503) return null;
  const value = response.headers.get('Retry-After')?.trim();
  if (!value || value.length > 128) return null;
  let seconds: number;
  if (/^\d{1,10}$/.test(value)) seconds = Number(value);
  else {
    const date = Date.parse(value);
    if (!Number.isFinite(date)) return null;
    seconds = Math.ceil((date - Date.now()) / 1_000);
  }
  return Math.min(86_400, Math.max(0, seconds));
}

function html(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] || character);
}

function publicAccountUrl(): string {
  const origin = process.env.SITE_PUBLIC_ORIGIN?.trim() || '';
  try { return `${new URL(origin).origin}/minha-conta`; } catch { return ''; }
}

function localizedDate(value?: string | null): string | undefined {
  const valid = safeDate(value);
  return valid ? new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', dateStyle: 'long' }).format(new Date(`${valid}T12:00:00.000Z`)) : undefined;
}

const campaignLabels = {
  moment: { onboarding: 'Onboarding', evento: 'Evento', relacionamento: 'Relacionamento', reconhecimento: 'Reconhecimento', sazonal: 'Data especial' },
  audience: { clientes: 'Clientes', colaboradores: 'Colaboradores', lideranca: 'Liderança', parceiros: 'Parceiros', 'publico-evento': 'Público de evento' },
  scale: { 'ate-50': 'Até 50 pessoas', '51-200': '51–200 pessoas', '201-500': '201–500 pessoas', '500-mais': '500+ pessoas' },
  mood: { util: 'Útil', premium: 'Premium', sustentavel: 'Sustentável', tech: 'Tech', afetivo: 'Afetivo', divertido: 'Divertido' },
} as const;

const briefingLabels = {
  budgetRange: { 'ate-25': 'Até R$ 25', '26-50': 'De R$ 26 a R$ 50', '51-100': 'De R$ 51 a R$ 100', '101-200': 'De R$ 101 a R$ 200', 'acima-200': 'Acima de R$ 200', 'a-definir': 'Verba a definir' },
  budgetScope: { 'por-pessoa': 'por pessoa', total: 'no total da ação' },
  deadlineFlexibility: { flexivel: 'Recebimento com data flexível', 'data-fixa': 'Recebimento em data fixa' },
  responseChannel: { whatsapp: 'Contato por WhatsApp', email: 'Contato por e-mail', telefone: 'Contato por telefone', 'sem-preferencia': 'Sem preferência de contato' },
  brandAssetStatus: { 'logo-pronto': 'Logo pronto para compartilhar', 'identidade-em-criacao': 'Identidade visual em criação', 'preciso-de-ajuda': 'Preciso de ajuda com o direcionamento visual' },
} as const;

export function safeEnum<Value extends string>(value: unknown, values: readonly Value[]): Value | undefined {
  return typeof value === 'string' && values.includes(value as Value) ? value as Value : undefined;
}

export function safeCampaign(value: unknown): NotificationCampaign | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const raw = value as Record<string, unknown>;
  const occasionRaw = raw.occasion;
  const occasion = occasionRaw && typeof occasionRaw === 'object' && !Array.isArray(occasionRaw)
    ? { name: safeText((occasionRaw as Record<string, unknown>).name, 120), date: safeDate((occasionRaw as Record<string, unknown>).date) }
    : undefined;
  const result: NotificationCampaign = {
    moment: safeEnum(raw.moment, ['onboarding', 'evento', 'relacionamento', 'reconhecimento', 'sazonal']),
    audience: safeEnum(raw.audience, ['clientes', 'colaboradores', 'lideranca', 'parceiros', 'publico-evento']),
    scale: safeEnum(raw.scale, ['ate-50', '51-200', '201-500', '500-mais']),
    mood: safeEnum(raw.mood, ['util', 'premium', 'sustentavel', 'tech', 'afetivo', 'divertido']),
    ...(occasion?.name ? { occasion } : {}),
  };
  return Object.keys(result).length ? result : undefined;
}

export function safeBriefing(value: unknown): NotificationBriefing | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const raw = value as Record<string, unknown>;
  const result: NotificationBriefing = {
    actionName: safeText(raw.actionName, 100) || undefined,
    budgetRange: safeEnum(raw.budgetRange, ['ate-25', '26-50', '51-100', '101-200', 'acima-200', 'a-definir']),
    budgetScope: safeEnum(raw.budgetScope, ['por-pessoa', 'total']),
    eventDate: safeDate(raw.eventDate),
    deadlineFlexibility: safeEnum(raw.deadlineFlexibility, ['flexivel', 'data-fixa']),
    responseChannel: safeEnum(raw.responseChannel, ['whatsapp', 'email', 'telefone', 'sem-preferencia']),
    brandAssetStatus: safeEnum(raw.brandAssetStatus, ['logo-pronto', 'identidade-em-criacao', 'preciso-de-ajuda']),
  };
  return Object.values(result).some(Boolean) ? result : undefined;
}

/** Contexto da ação em frases curtas: o mesmo texto na confirmação do cliente e no aviso do comercial. */
export function briefingContextLines(campaign?: NotificationCampaign, briefing?: NotificationBriefing): string[] {
  return [
    campaign?.occasion?.name ? `Data especial: ${campaign.occasion.name}${localizedDate(campaign.occasion.date) ? ` (${localizedDate(campaign.occasion.date)})` : ''}` : '',
    campaign?.moment ? campaignLabels.moment[campaign.moment] : '',
    campaign?.audience ? campaignLabels.audience[campaign.audience] : '',
    campaign?.scale ? campaignLabels.scale[campaign.scale] : '',
    campaign?.mood ? campaignLabels.mood[campaign.mood] : '',
    briefing?.actionName ? `Ação: ${briefing.actionName}` : '',
    briefing?.budgetRange ? `${briefingLabels.budgetRange[briefing.budgetRange]}${briefing.budgetScope ? ` ${briefingLabels.budgetScope[briefing.budgetScope]}` : ''}` : '',
    briefing?.eventDate ? `Evento em ${localizedDate(briefing.eventDate)}` : '',
    briefing?.deadlineFlexibility ? briefingLabels.deadlineFlexibility[briefing.deadlineFlexibility] : '',
    briefing?.responseChannel ? briefingLabels.responseChannel[briefing.responseChannel] : '',
    briefing?.brandAssetStatus ? briefingLabels.brandAssetStatus[briefing.brandAssetStatus] : '',
  ].filter((value): value is string => Boolean(value));
}

export function confirmationContext(job: NotificationJob): string[] {
  // Z-174: o recado da caixa e um por kit, nao um por componente.
  const kitMessages = [...new Set(job.items.map((item) => item.kitMessage).filter((value): value is string => 
Boolean(value)))];
  return [
    ...kitMessages.map((message) => `Mensagem na caixa: "${message}"`),
    job.desiredDeadline ? `Recebimento desejado: ${localizedDate(job.desiredDeadline)}` : '',
    ...briefingContextLines(job.campaign, job.briefing),
  ].filter((value): value is string => Boolean(value));
}

export function itemDescription(item: NotificationItem): string {
  const details = [
    `${item.quantity.toLocaleString('pt-BR')} un.`,
    item.name,
    `cód. ${item.sku}`,
    item.colorName || '',
    item.decisionGroup === 'alternative' ? 'alternativa para comparar' : '',
    item.kitName && item.kitQuantity && item.unitsPerKit ? `kit ${item.kitName}: ${item.kitQuantity.toLocaleString('pt-BR')} kits × ${item.unitsPerKit} un.` : '',
    item.kitBoxName ? `caixa ${item.kitBoxName}` : '',
    item.kitCustomPackaging ? 'embalagem personalizada a combinar' : '',
  ].filter(Boolean);
  return details.join(' · ');
}

export async function sendEmail(job: NotificationJob, signal: AbortSignal): Promise<{ provider: string; id: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = safeText(process.env.SITE_EMAIL_FROM, 200);
  if (!apiKey || !from || !job.recipientEmail.includes('@')) throw new Error('email_provider_not_configured');
  const itemLines = job.items.map(itemDescription);
  const contextLines = confirmationContext(job);
  const accountUrl = publicAccountUrl();
  const text = [
    `Olá, ${job.contactName}.`, '', `Recebemos a solicitação #${job.protocol} para ${job.company}.`, '',
    ...itemLines.map((line) => `• ${line}`),
    ...(contextLines.length ? ['Contexto registrado:', ...contextLines.map((line) => `• ${line}`)] : []),
    '', 'As observações livres e os dados de contato ficam apenas na área privada para preservar sua privacidade.',
    'Nosso time de especialistas vai analisar o briefing e conversar com você antes de qualquer decisão.',
    firstReplyPromise(Date.now()),
    accountUrl ? `Acompanhe em: ${accountUrl}` : '', '', 'Promo Brindes · Conectando Marcas e Pessoas',
  ].filter(Boolean).join('\n');
  const itemHtml = job.items.map((item) => `<li>${html(itemDescription(item))}</li>`).join('');
  const contextHtml = contextLines.length ? `<h2 style="font-size:18px">Contexto registrado</h2><ul>${contextLines.map((line) => `<li>${html(line).replaceAll('\n', '<br>')}</li>`).join('')}</ul>` : '';
  const emailHtml = `<div style="font-family:Arial,sans-serif;color:#151515;line-height:1.55"><p>Olá, ${html(job.contactName)}.</p><h1 style="font-size:24px">Recebemos sua solicitação.</h1><p>Protocolo <strong>#${html(job.protocol)}</strong> · ${html(job.company)}</p><h2 style="font-size:18px">Seleção enviada</h2><ul>${itemHtml}</ul>${contextHtml}<p>As observações livres e os dados de contato ficam apenas na área privada para preservar sua privacidade.</p><p>Nosso time de especialistas vai analisar o briefing e conversar com você antes de qualquer decisão.</p><p>${html(firstReplyPromise(Date.now()))}</p>${accountUrl ? `<p><a href="${html(accountUrl)}">Acompanhar meus orçamentos</a></p>` : ''}<p><strong>Promo Brindes</strong><br>Conectando Marcas e Pessoas</p></div>`;
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST', signal,
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': `quote-${job.requestId}-customer-email` },
    body: JSON.stringify({ from, to: [job.recipientEmail], subject: `Recebemos sua solicitação #${job.protocol} | Promo Brindes`, text, html: emailHtml }),
  });
  const body = await response.json().catch(() => ({})) as { id?: unknown };
  if (!response.ok || typeof body.id !== 'string') {
    throw new ProviderDeliveryError(`email_provider_${response.status || 'invalid_response'}`, retryAfterSeconds(response));
  }
  return { provider: 'resend', id: body.id.slice(0, 240) };
}

export function whatsappRecipient(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  return digits.length >= 12 && digits.length <= 15 ? digits : '';
}

export interface WhatsAppRequestConfig {
  token: string;
  phoneNumberId: string;
  template: string;
  apiVersion: string;
  to: string;
}

export function whatsappRequestConfig(job: NotificationJob): WhatsAppRequestConfig {
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const template = process.env.WHATSAPP_QUOTE_TEMPLATE?.trim();
  const apiVersion = process.env.WHATSAPP_GRAPH_API_VERSION?.trim();
  const to = whatsappRecipient(job.recipientPhone);
  if (!token || !/^\d{5,30}$/.test(phoneNumberId || '') || !/^[a-z0-9_]{2,120}$/.test(template || '') || !/^v\d{1,2}\.\d{1,2}$/.test(apiVersion || '') || !to) {
    throw new Error('whatsapp_provider_not_configured');
  }
  return { token, phoneNumberId: phoneNumberId || '', template: template || '', apiVersion: apiVersion || '', to };
}

export async function sendWhatsApp(job: NotificationJob, signal: AbortSignal, config = whatsappRequestConfig(job)): Promise<{ provider: string; id: string }> {
  const response = await fetch(`https://graph.facebook.com/${config.apiVersion}/${config.phoneNumberId}/messages`, {
    method: 'POST', signal,
    headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp', to: config.to, type: 'template',
      template: {
        name: config.template, language: { code: 'pt_BR' },
        components: [{ type: 'body', parameters: [
          { type: 'text', text: job.contactName }, { type: 'text', text: job.protocol }, { type: 'text', text: job.company },
          { type: 'text', text: primeiraResposta(Date.now()) },
        ] }],
      },
    }),
  });
  const body = await response.json().catch(() => ({})) as { messages?: Array<{ id?: unknown }> };
  const id = body.messages?.[0]?.id;
  if (!response.ok || typeof id !== 'string') {
    // HTTP não-2xx confirma rejeição e permite retry. Já um 2xx sem ID deixa
    // o aceite incerto: reenviar automaticamente poderia duplicar a mensagem.
    throw new ProviderDeliveryError(
      `whatsapp_provider_${response.status || 'invalid_response'}`,
      retryAfterSeconds(response),
      !response.ok,
    );
  }
  return { provider: 'meta-whatsapp-cloud', id: id.slice(0, 240) };
}

// Exportada porque o atalho de api/_lib/leadHandler.ts (repeticao idempotente
// ou pouco tempo restante) monta a resposta sem passar por
// deliverQuoteConfirmationsNow, e sem esta checagem voltaria a prometer envio
// de WhatsApp num ambiente que nao tem provedor.
export function whatsappChannelConfigured(): boolean {
  return configuredChannels().includes('whatsapp');
}

/**
 * Z-221/A15: quando a primeira resposta começa, em São Paulo. Dentro do
 * expediente, é agora. Fora dele, é a próxima abertura útil, que pula fim de
 * semana e feriado nacional (Q07). É o 4º parâmetro do template
 * `WHATSAPP_QUOTE_TEMPLATE`: a Meta recusa o envio quando o template declara
 * um parâmetro a mais e ele não vem.
 */
export function primeiraResposta(agoraMs: number): string {
  const quando = (ms: number) => {
    const partes = new Intl.DateTimeFormat('pt-BR', {
      timeZone: BUSINESS_TIME_ZONE, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
    }).formatToParts(new Date(ms));
    const valor = (tipo: string) => partes.find((parte) => parte.type === tipo)?.value ?? '';
    return `${valor('day')}/${valor('month')} às ${valor('hour')}:${valor('minute')}`;
  };
  if (isBusinessTime(agoraMs)) return `hoje, ${quando(agoraMs)}`;
  // Só precisa atravessar um fim de semana prolongado: 4 dias cobrem feriado + folga.
  for (let minuto = 1; minuto <= 4 * 24 * 60; minuto += 1) {
    const candidato = agoraMs + minuto * 60_000;
    if (isBusinessTime(candidato)) return quando(candidato);
  }
  return 'no próximo dia útil';
}

/** PF-14: mesma pergunta do WhatsApp, para o e-mail não prometer envio sem provedor. */
export function emailChannelConfigured(): boolean {
  return configuredChannels().includes('email');
}

export function configuredChannels(): Array<'email' | 'whatsapp'> {
  // Deploys de Preview nunca disparam mensagens reais, mesmo que herdem
  // acidentalmente credenciais de produção na Vercel.
  if (process.env.VERCEL_ENV === 'preview') return [];
  const channels: Array<'email' | 'whatsapp'> = [];
  if (process.env.RESEND_API_KEY?.trim() && process.env.SITE_EMAIL_FROM?.trim()) channels.push('email');
  if (process.env.WHATSAPP_ACCESS_TOKEN?.trim() && process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
    && process.env.WHATSAPP_QUOTE_TEMPLATE?.trim() && process.env.WHATSAPP_GRAPH_API_VERSION?.trim()) channels.push('whatsapp');
  return channels;
}

/** Finaliza e devolve o boolean real do banco (R01): `false` significa que a
 * linha não foi atualizada (lease expirado ou status já mudou) e nunca deve
 * ser tratado como sucesso. */
