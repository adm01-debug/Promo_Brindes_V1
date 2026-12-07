import { STORAGE_KEYS } from './storageKeys';
import type { CampaignBrief, QuoteBriefingDetails } from '../types';
import { normalizeCampaignBrief } from './campaignBrief';
import { normalizeQuoteBriefing } from './quoteBriefing';

const STORAGE_KEY = STORAGE_KEYS.quoteRepeat.name;
const MAX_AGE_MS = 30 * 60 * 1_000;

export interface QuoteRepeatQuantityChange {
  name: string;
  from: number;
  to: number;
}

export interface QuoteRepeatContext {
  quoteId: string;
  campaign?: CampaignBrief;
  briefing?: QuoteBriefingDetails;
  /** Quantidades que o catálogo atual elevou ao repetir (PF-43). */
  quantityChanges?: QuoteRepeatQuantityChange[];
}

interface StoredQuoteRepeat extends QuoteRepeatContext {
  savedAt: string;
}

function normalizeQuantityChanges(value: unknown): QuoteRepeatQuantityChange[] {
  if (!Array.isArray(value)) return [];
  const changes: QuoteRepeatQuantityChange[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== 'object') continue;
    const candidate = entry as Record<string, unknown>;
    const from = candidate.from;
    const to = candidate.to;
    if (typeof candidate.name !== 'string' || !candidate.name.trim()) continue;
    if (!Number.isInteger(from) || !Number.isInteger(to) || Number(from) < 0 || Number(to) < 0 || from === to) continue;
    changes.push({ name: candidate.name, from: Number(from), to: Number(to) });
  }
  return changes;
}

export function saveQuoteRepeat(context: QuoteRepeatContext): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
      quoteId: context.quoteId,
      campaign: normalizeCampaignBrief(context.campaign),
      briefing: normalizeQuoteBriefing(context.briefing),
      ...(normalizeQuantityChanges(context.quantityChanges).length ? { quantityChanges: normalizeQuantityChanges(context.quantityChanges) } : {}),
      savedAt: new Date().toISOString(),
    } satisfies StoredQuoteRepeat));
  } catch {
    // Repetir um orçamento continua possível só com os itens se a sessão não puder ser usada.
  }
}

export function loadQuoteRepeat(quoteId: string | null): QuoteRepeatContext | null {
  if (typeof window === 'undefined' || !quoteId) return null;
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) || 'null') as StoredQuoteRepeat | null;
    const age = stored?.savedAt ? Date.now() - Date.parse(stored.savedAt) : Number.NaN;
    if (!stored || stored.quoteId !== quoteId || !Number.isFinite(age) || age < 0 || age > MAX_AGE_MS) return null;
    return {
      quoteId: stored.quoteId,
      campaign: normalizeCampaignBrief(stored.campaign),
      briefing: normalizeQuoteBriefing(stored.briefing),
      ...(normalizeQuantityChanges(stored.quantityChanges).length ? { quantityChanges: normalizeQuantityChanges(stored.quantityChanges) } : {}),
    };
  } catch {
    return null;
  }
}

export function clearQuoteRepeat(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing else is required when browser storage is unavailable.
  }
}

/** Rótulos do briefing repetido (N-153): o visitante sabe o que veio do orçamento anterior. */
const ROTULOS_BRIEFING: Record<keyof QuoteBriefingDetails, string> = {
  actionName: 'nome da ação',
  budgetRange: 'verba',
  budgetScope: 'abrangência da verba',
  eventDate: 'data do evento',
  deadlineFlexibility: 'flexibilidade de prazo',
  responseChannel: 'canal de resposta',
  brandAssetStatus: 'material de marca',
};

/**
 * N-153 — lista, em texto, só os campos que o orçamento anterior preencheu.
 * Campo vazio não entra: o aviso não promete o que não foi trazido.
 */
export function repeatBriefingFields(briefing: QuoteBriefingDetails | undefined): string[] {
  if (!briefing) return [];
  return (Object.keys(ROTULOS_BRIEFING) as (keyof QuoteBriefingDetails)[])
    .filter((campo) => typeof briefing[campo] === 'string' && Boolean(briefing[campo]!.trim()))
    .map((campo) => ROTULOS_BRIEFING[campo]);
}
