import type { CampaignBrief, QuoteBriefingDetails, QuoteContact, QuoteItem, QuoteRequestPayload } from '../types';
import { createClientRequestId, postJson } from './http';
import { normalizeQuoteItemsForTransmission } from './quoteItems';
import { localizedDate, normalizeQuoteBriefing, quoteBriefingSummary } from './quoteBriefing';
import { campaignBriefLabels } from './campaignBrief';
import { PRIVACY_NOTICE_VERSION } from '../../shared/privacyNotice';
import type { ConfirmationDeliveryStatus } from './quoteConfirmation';
import { CONTACT_EMAIL } from './contactEmail';

const DEFAULT_CONTACT_EMAIL = CONTACT_EMAIL;

export function sanitizeLeadPageUrl(candidate: string): string {
  try {
    const url = new URL(candidate);
    if (!['http:', 'https:'].includes(url.protocol)) return '';
    url.username = '';
    url.password = '';
    url.search = '';
    url.hash = '';
    return url.href;
  } catch {
    return '';
  }
}

export function buildQuotePayload(
  contact: QuoteContact,
  items: QuoteItem[],
  pageUrl = typeof window === 'undefined' ? '' : window.location.href,
  submittedAt = new Date().toISOString(),
  clientRequestId = createClientRequestId(),
  campaign?: CampaignBrief,
  briefing?: QuoteBriefingDetails,
): QuoteRequestPayload {
  const { privacyAccepted: _privacyAccepted, whatsappCopyAccepted: _whatsappCopyAccepted, ...safeContact } = contact;
  const normalizedBriefing = normalizeQuoteBriefing(briefing);
  return {
    contact: safeContact,
    items: normalizeQuoteItemsForTransmission(items),
    ...(campaign ? { campaign } : {}),
    ...(normalizedBriefing ? { briefing: normalizedBriefing } : {}),
    // E-188: o instante do aceite é carimbado pelo servidor; o front só relata a versão aceita.
    consent: { accepted: contact.privacyAccepted, noticeVersion: PRIVACY_NOTICE_VERSION },
    source: 'site-promo-brindes',
    submittedAt,
    pageUrl: sanitizeLeadPageUrl(pageUrl),
    clientRequestId,
    notificationPreferences: { emailCopy: true, whatsappCopy: contact.whatsappCopyAccepted },
  };
}

// E-190: o prazo sai do campo de data como AAAA-MM-DD; no e-mail vai por extenso.
function deadlineLabel(value: string): string {
  const date = new Date(`${value}T12:00:00.000Z`);
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
  return valid ? localizedDate(value) : value;
}

export function buildEmailHref(payload: QuoteRequestPayload, email = DEFAULT_CONTACT_EMAIL): string {
  const itemLines = payload.items.map(
    (item, index) =>
      `${index + 1}. ${item.name} — cód. ${item.sku} — ${item.quantity.toLocaleString('pt-BR')} un.${item.kitGroupId ? ` — ${item.kitName}: ${item.kitQuantity} kits × ${item.unitsPerKit} un.` : ''}${item.kitBoxName ? ` — caixa: ${item.kitBoxName}` : ''}${item.kitCustomPackaging ? ' — embalagem personalizada a combinar' : ''}${item.kitMessage ? ` — mensagem na caixa: "${item.kitMessage}"` : ''}${item.colorName ? ` — cor: ${item.colorName}` : ''}${item.decisionGroup ? ` — prioridade: ${item.decisionGroup === 'alternative' ? 'alternativa' : 'principal'}` : ''}`,
  );
  const body = [
    'Olá, time de especialistas da Promo Brindes!',
    '',
    'Gostaria de receber um orçamento desta seleção:',
    ...itemLines,
    '',
    `Nome: ${payload.contact.name}`,
    `Empresa: ${payload.contact.company}`,
    payload.contact.cnpj ? `CNPJ: ${payload.contact.cnpj}` : '',
    payload.contact.sector ? `Setor: ${payload.contact.sector}` : '',
    `E-mail: ${payload.contact.email}`,
    `Telefone: ${payload.contact.phone}`,
    payload.contact.city ? `Cidade/UF: ${payload.contact.city}` : '',
    payload.contact.deadline ? `Prazo desejado: ${deadlineLabel(payload.contact.deadline)}` : '',
    ...campaignBriefLabels(payload.campaign).map((label) => `Direção da campanha: ${label}`),
    ...quoteBriefingSummary(payload.briefing),
    payload.contact.notes ? `Observações: ${payload.contact.notes}` : '',
    '',
    'Aguardo o contato. Obrigado!',
  ].filter(Boolean).join('\n');
  const subject = `Solicitação de orçamento — ${payload.contact.company}`;
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export type SubmitResult =
  | { mode: 'endpoint'; requestId?: string; confirmations?: { email: 'sent' | 'pending' | 'unavailable'; whatsapp: ConfirmationDeliveryStatus } }
  | { mode: 'email'; href: string };

function confirmationResult(value: unknown): Extract<SubmitResult, { mode: 'endpoint' }>['confirmations'] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const result = value as Record<string, unknown>;
  const email = result.email === 'sent' || result.email === 'pending' || result.email === 'unavailable' ? result.email : 'pending';
  // `unavailable` precisa sobreviver ao validador: cair no `not_requested`
  // diria que o visitante não pediu a cópia, quando ele marcou a autorização.
  const whatsapp = result.whatsapp === 'sent' || result.whatsapp === 'pending' || result.whatsapp === 'unavailable'
    ? result.whatsapp
    : 'not_requested';
  return { email, whatsapp };
}

export async function submitQuoteRequest(payload: QuoteRequestPayload, signal?: AbortSignal): Promise<SubmitResult> {
  const endpoint = import.meta.env.VITE_QUOTE_REQUEST_ENDPOINT?.trim();
  if (!endpoint) {
    const email = import.meta.env.VITE_CONTACT_EMAIL?.trim() || DEFAULT_CONTACT_EMAIL;
    return { mode: 'email', href: buildEmailHref(payload, email) };
  }
  const data = await postJson(endpoint, payload, 'orçamento', payload.clientRequestId, signal);
  void import('./linkOwnership').then(({ linkSelectionsToRequest }) => linkSelectionsToRequest(data.requestId, payload.clientRequestId)).catch(() => undefined);
  return {
    mode: 'endpoint',
    requestId: data.requestId,
    confirmations: confirmationResult(data.confirmations),
  };
}
