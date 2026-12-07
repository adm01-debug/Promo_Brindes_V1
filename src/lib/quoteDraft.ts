import { STORAGE_KEYS } from './storageKeys';
import type { QuoteBriefingForm, QuoteContact } from '../types';
import { EMPTY_QUOTE_BRIEFING, quoteBriefingForm } from './quoteBriefing';

const STORAGE_KEY = STORAGE_KEYS.quoteDraft.name;
const MAX_AGE_MS = 24 * 60 * 60 * 1_000;

/** O rascunho vive somente nesta aba e expira em 24 horas. */
export const QUOTE_DRAFT_RETENTION_LABEL = '24 horas nesta aba do navegador';

export const EMPTY_QUOTE_CONTACT: QuoteContact = {
  name: '', company: '', email: '', phone: '', city: '', deadline: '', notes: '', privacyAccepted: false, whatsappCopyAccepted: false,
};

export interface QuoteDraft {
  contact: QuoteContact;
  briefing: QuoteBriefingForm;
  /**
   * N-160: idade do rascunho recuperado, em milissegundos. Só existe quando
   * `loadQuoteDraft` de fato restaurou algo — rascunho vazio não tem idade.
   * O evento de funil publica a faixa (`draftAgeBand`), nunca o instante.
   */
  ageMs?: number;
  /** N-139: instante em que o rascunho recuperado foi salvo, para o aviso com data. */
  updatedAt?: string;
  /** N-152: anexos já enviados que o briefing retomado deve continuar usando. */
  assetIds?: string[];
}

interface StoredQuoteDraft {
  contact: QuoteContact;
  briefing?: QuoteBriefingForm;
  assetIds?: string[];
  updatedAt: string;
}

const MAX_DRAFT_ASSETS = 10;

/** N-152: só identificadores de anexo entram no rascunho, nunca o arquivo. */
function normalizeAssetIds(assetIds: string[] | undefined): string[] {
  if (!Array.isArray(assetIds)) return [];
  const vistos = new Set<string>();
  for (const id of assetIds) {
    if (typeof id === 'string' && id.trim() && id.length <= 64) vistos.add(id);
  }
  return [...vistos].slice(0, MAX_DRAFT_ASSETS);
}

function isQuoteContact(value: unknown): value is QuoteContact {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const contact = value as Partial<QuoteContact>;
  return ['name', 'company', 'email', 'phone', 'city', 'deadline', 'notes'].every((key) => typeof contact[key as keyof QuoteContact] === 'string')
    && typeof contact.privacyAccepted === 'boolean'
    && (contact.whatsappCopyAccepted === undefined || typeof contact.whatsappCopyAccepted === 'boolean');
}

function normalizeContact(contact: QuoteContact): QuoteContact {
  return {
    name: contact.name.slice(0, 100),
    company: contact.company.slice(0, 150),
    email: contact.email.slice(0, 160),
    phone: contact.phone.slice(0, 24),
    city: contact.city.slice(0, 100),
    deadline: contact.deadline.slice(0, 10),
    notes: contact.notes.slice(0, 800),
    privacyAccepted: contact.privacyAccepted,
    whatsappCopyAccepted: Boolean(contact.whatsappCopyAccepted),
  };
}

export function loadQuoteDraft(now = Date.now()): QuoteDraft {
  if (typeof window === 'undefined') return { contact: EMPTY_QUOTE_CONTACT, briefing: EMPTY_QUOTE_BRIEFING };
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) || 'null') as StoredQuoteDraft | null;
    const updatedAt = stored?.updatedAt ? Date.parse(stored.updatedAt) : Number.NaN;
    if (!stored || !isQuoteContact(stored.contact) || !Number.isFinite(updatedAt) || now - updatedAt > MAX_AGE_MS || now < updatedAt) {
      window.sessionStorage.removeItem(STORAGE_KEY);
      return { contact: EMPTY_QUOTE_CONTACT, briefing: EMPTY_QUOTE_BRIEFING };
    }
    // N-160: a idade sai junto porque o evento de funil a reporta em faixa, e
    // só aqui ela existe sem reabrir o sessionStorage.
    const assetIds = normalizeAssetIds(stored.assetIds);
    return { contact: normalizeContact(stored.contact), briefing: quoteBriefingForm(stored.briefing), ageMs: now - updatedAt, updatedAt: stored.updatedAt, ...(assetIds.length ? { assetIds } : {}) };
  } catch {
    return { contact: EMPTY_QUOTE_CONTACT, briefing: EMPTY_QUOTE_BRIEFING };
  }
}

export function saveQuoteDraft(draft: QuoteDraft, now = new Date()): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const normalizedContact = normalizeContact(draft.contact);
    const normalizedBriefing = quoteBriefingForm(draft.briefing);
    const assetIds = normalizeAssetIds(draft.assetIds);
    const hasContent = assetIds.length > 0
      || Object.values(normalizedContact).some((value) => typeof value === 'string' && Boolean(value.trim()))
      || normalizedContact.privacyAccepted
      || normalizedContact.whatsappCopyAccepted
      || Object.values(normalizedBriefing).some((value) => typeof value === 'string' && Boolean(value.trim()));
    if (!hasContent) {
      window.sessionStorage.removeItem(STORAGE_KEY);
      return true;
    }
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
      contact: normalizedContact,
      briefing: normalizedBriefing,
      ...(assetIds.length ? { assetIds } : {}),
      updatedAt: now.toISOString(),
    } satisfies StoredQuoteDraft));
    return true;
  } catch {
    // Session storage is an enhancement; the live form remains the source of truth.
    // Devolver o resultado evita que a UI prometa "rascunho salvo" quando o
    // navegador bloqueou o storage.
    return false;
  }
}

export function clearQuoteDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // No action is needed when the browser disallows storage access.
  }
}
