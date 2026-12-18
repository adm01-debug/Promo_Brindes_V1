import type { CampaignBrief, QuoteBriefingDetails } from '../types';
import type { ShareLandingOrigin } from './analytics';
import { campaignBriefFieldLabels, normalizeCampaignBrief } from './campaignBrief';
import { localizedDate, normalizeQuoteBriefing, quoteBriefingLabels } from './quoteBriefing';

/**
 * Z-224 · nota compacta que acompanha o briefing até o vendedor
 *
 * O contrato da API só tem `contact.notes` (até 800 caracteres) e ele continua
 * sendo o texto do visitante. Aqui o front acrescenta, no mesmo campo, um bloco
 * curto com o que já foi escolhido em outras telas — origem, campanha, ideia,
 * resultado do quiz, link da seleção — e a linha "responder por:". O vendedor
 * recebe o pedido com contexto sem precisar perguntar de novo.
 */

/**
 * Z-224/W10: a mesma allowlist do link compartilhado (`share_landing`) mais a
 * ideia gerada pela IA, que não nasce de link e por isso não tem `?o=`.
 */
export type LeadOrigin = ShareLandingOrigin | 'ideia-ia';

export const LEAD_ORIGIN_LABELS: Record<LeadOrigin, string> = {
  feed: 'feed',
  quiz: 'quiz',
  swipe: 'swipe',
  revista: 'revista',
  aprovacao: 'aprovação',
  presente: 'presente',
  reels: 'reels',
  tiktok: 'tiktok',
  'ideia-ia': 'ideia IA',
};

const LEAD_ORIGINS = Object.keys(LEAD_ORIGIN_LABELS) as LeadOrigin[];

/** Mesmo teto de `contact.notes` em `api/_lib/contracts.ts` (0-800). */
export const LEAD_NOTES_MAX_LENGTH = 800;

const RESPONSE_CHANNEL_NOTES: Record<NonNullable<QuoteBriefingDetails['responseChannel']>, string> = {
  whatsapp: 'WhatsApp',
  email: 'e-mail',
  telefone: 'pode ligar',
  'sem-preferencia': 'sem preferência',
};

const DEADLINE_FLEXIBILITY_NOTES: Record<NonNullable<QuoteBriefingDetails['deadlineFlexibility']>, string> = {
  flexivel: 'flexível',
  'data-fixa': 'data fixa',
};

export interface LeadNotesInput {
  origin?: LeadOrigin | null;
  campaign?: CampaignBrief;
  briefing?: QuoteBriefingDetails;
  /** `contact.deadline` (AAAA-MM-DD): quando a pessoa precisa receber. */
  deadline?: string;
  /** Nome da campanha: o que a pessoa escreveu no briefing ou o título da seleção. */
  campaignName?: string;
  /** Ideia curta da seleção (capa) ou a ideia da IA. */
  idea?: string;
  /** Nome sugerido pelo quiz quando a campanha ainda carrega as respostas dele. */
  quizResult?: string;
  freeNotes?: string;
  /** Link que reabre a seleção ou a revista (H11), já completo. */
  selectionUrl?: string | null;
}

function oneLine(value: string | undefined | null): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function dateLabel(value: string | undefined): string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const date = new Date(`${value}T12:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? '' : localizedDate(value);
}

function deadlineText(deadline: string | undefined, briefing: QuoteBriefingDetails | undefined): string {
  const receive = dateLabel(deadline);
  const event = dateLabel(briefing?.eventDate);
  const flexibility = briefing?.deadlineFlexibility ? DEADLINE_FLEXIBILITY_NOTES[briefing.deadlineFlexibility] : '';
  const parts: string[] = [];
  if (receive) parts.push(`${receive}${flexibility ? ` (${flexibility})` : ''}`);
  if (event) parts.push(`evento em ${event}`);
  return parts.join('; ');
}

function fitLeadNotes(entries: Array<{ text: string; url?: boolean }>, max: number): string {
  const kept: string[] = [];
  let used = 0;
  for (const entry of entries) {
    const separator = kept.length ? 1 : 0;
    const room = max - used - separator;
    if (entry.text.length <= room) {
      kept.push(entry.text);
      used += separator + entry.text.length;
      continue;
    }
    // URL cortada não abre: o link só entra inteiro e a observação seguinte assume o espaço.
    if (entry.url) continue;
    if (room > 1) kept.push(`${entry.text.slice(0, room - 1).trimEnd()}…`);
    else if (kept.length) {
      const last = kept[kept.length - 1] ?? '';
      kept[kept.length - 1] = `${last.slice(0, Math.max(1, last.length - 1)).trimEnd()}…`;
    }
    return kept.join('\n');
  }
  return kept.join('\n');
}

/**
 * Monta a nota na ordem de utilidade para o vendedor: origem, nome, público,
 * verba, prazo, ideia, estilo, resultado do quiz, canal de resposta, link e,
 * por último, as observações livres. Se nada contextual existir, devolve só o
 * texto livre — sem cabeçalho inventado.
 */
export function buildLeadNotes(input: LeadNotesInput): string {
  const campaign = normalizeCampaignBrief(input.campaign);
  const briefing = normalizeQuoteBriefing(input.briefing);
  const origin = input.origin && LEAD_ORIGINS.includes(input.origin) ? input.origin : null;
  const campaignName = oneLine(input.campaignName) || oneLine(briefing?.actionName);
  const audience = oneLine(campaign?.audience ? campaignBriefFieldLabels.audience[campaign.audience] : '');
  const scale = oneLine(campaign?.scale ? campaignBriefFieldLabels.scale[campaign.scale] : '');
  const budget = briefing?.budgetRange
    ? `${quoteBriefingLabels.budgetRange[briefing.budgetRange]}${briefing.budgetScope ? ` ${quoteBriefingLabels.budgetScope[briefing.budgetScope]}` : ''}`
    : '';
  const deadline = deadlineText(input.deadline, briefing);
  const idea = oneLine(input.idea);
  const mood = oneLine(campaign?.mood ? campaignBriefFieldLabels.mood[campaign.mood] : '');
  const quiz = oneLine(input.quizResult);
  const answer = briefing?.responseChannel ? RESPONSE_CHANNEL_NOTES[briefing.responseChannel] : 'sem preferência';
  const url = typeof input.selectionUrl === 'string' ? input.selectionUrl.trim() : '';
  const free = oneLine(input.freeNotes);

  const lines: string[] = [];
  if (origin) lines.push(`veio de: ${LEAD_ORIGIN_LABELS[origin]}`);
  if (campaignName) lines.push(`nome da campanha: ${campaignName}`);
  if (audience || scale) lines.push(`público: ${[audience, scale ? `(${scale})` : ''].filter(Boolean).join(' ')}`);
  if (budget) lines.push(`verba: ${budget}`);
  if (deadline) lines.push(`prazo: ${deadline}`);
  if (idea) lines.push(`ideia: ${idea}`);
  if (mood) lines.push(`estilo: ${mood}`);
  if (quiz) lines.push(`resultado do quiz: ${quiz}`);

  if (!lines.length && !url) return free.slice(0, LEAD_NOTES_MAX_LENGTH);

  lines.push(`responder por: ${answer}`);
  const entries: Array<{ text: string; url?: boolean }> = lines.map((text) => ({ text }));
  if (url) entries.push({ text: `seleção: ${url}`, url: true });
  if (free) entries.push({ text: `observações: ${free}` });
  return fitLeadNotes(entries, LEAD_NOTES_MAX_LENGTH);
}
