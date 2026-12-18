import type { CampaignBrief, QuoteBriefingDetails, QuoteItem } from '../types';
import { normalizeCampaignBrief } from './campaignBrief';
import { normalizeQuoteBriefing } from './quoteBriefing';
import { STORAGE_KEYS } from './storageKeys';

/**
 * Z-224/H08 · aviso de briefing repetido
 *
 * Se a pessoa clicar em enviar duas vezes (ou refizer o mesmo pedido), o
 * formulário avisa que já recebeu algo igual há poucos minutos — sem bloquear:
 * o envio continua. A impressão digital vai para o `sessionStorage` (só hash,
 * nenhum dado pessoal) e vale por uma hora.
 */

export const SIMILAR_BRIEFING_WINDOW_MS = 60 * 60 * 1_000;

export interface QuoteBriefingFingerprintInput {
  email: string;
  notes: string;
  items: readonly QuoteItem[];
  campaign?: CampaignBrief;
  briefing?: QuoteBriefingDetails;
}

interface StoredBriefing {
  fingerprint: string;
  sentAt: number;
}

function fnv1a(text: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function quoteBriefingFingerprint(input: QuoteBriefingFingerprintInput): string {
  const items = input.items
    .map((item) => [
      item.productId, item.sku, item.quantity, item.colorName ?? '', item.decisionGroup ?? '',
      item.kitGroupId ?? '', item.kitQuantity ?? '', item.unitsPerKit ?? '', item.kitBoxName ?? '',
      item.kitCustomPackaging ? 1 : 0, item.kitMessage ?? '',
    ].join('|'))
    .sort();
  const canonical = JSON.stringify({
    email: input.email.trim().toLowerCase(),
    notes: input.notes.trim(),
    campaign: normalizeCampaignBrief(input.campaign) ?? null,
    briefing: normalizeQuoteBriefing(input.briefing) ?? null,
    items,
  });
  return fnv1a(canonical);
}

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function rememberSentBriefing(fingerprint: string, sentAt = Date.now()): void {
  const target = storage();
  if (!target || !/^[0-9a-f]{8}$/.test(fingerprint)) return;
  try {
    target.setItem(STORAGE_KEYS.lastSentBriefing.name, JSON.stringify({ fingerprint, sentAt } satisfies StoredBriefing));
  } catch {
    // sem armazenamento o aviso some; o envio segue normal
  }
}

export function readLastSentBriefing(): StoredBriefing | null {
  const target = storage();
  if (!target) return null;
  try {
    const raw = target.getItem(STORAGE_KEYS.lastSentBriefing.name);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const { fingerprint, sentAt } = parsed as { fingerprint?: unknown; sentAt?: unknown };
    if (typeof fingerprint !== 'string' || !/^[0-9a-f]{8}$/.test(fingerprint) || typeof sentAt !== 'number' || !Number.isFinite(sentAt)) return null;
    return { fingerprint, sentAt };
  } catch {
    return null;
  }
}

/** Minutos desde o último envio com a mesma impressão digital, ou `null` se não há aviso. */
export function similarSentBriefingMinutes(fingerprint: string, now = Date.now()): number | null {
  const last = readLastSentBriefing();
  if (!last || last.fingerprint !== fingerprint) return null;
  const age = now - last.sentAt;
  if (!Number.isFinite(age) || age < 0 || age > SIMILAR_BRIEFING_WINDOW_MS) return null;
  return Math.floor(age / 60_000);
}

export function similarBriefingNotice(minutes: number): string {
  if (minutes < 1) return 'Você enviou um briefing parecido há menos de 1 minuto.';
  return `Você enviou um briefing parecido há ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}.`;
}
