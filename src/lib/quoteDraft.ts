import { STORAGE_KEYS } from './storageKeys';
import type { QuoteBriefingForm, QuoteContact } from '../types';
import { EMPTY_QUOTE_BRIEFING, quoteBriefingForm } from './quoteBriefing';
import { PHONE_MAX_CHARS } from '../../shared/contactRules';

const STORAGE_KEY = STORAGE_KEYS.quoteDraft.name;
// Z-107: o briefing é trabalho de vários minutos (prazo, verba, referências) e
// desaparecia ao fechar a aba, porque vivia no `sessionStorage`. Passa a viver
// no `localStorage` por sete dias; a decisão e o prazo estão em
// docs/decisoes/2026-12-12-rascunho-de-briefing-7-dias.md.
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1_000;

/** O rascunho vive neste navegador e expira em 7 dias. */
export const QUOTE_DRAFT_RETENTION_LABEL = '7 dias neste navegador';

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

type DraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** O armazenamento declarado em `storageKeys.ts` manda; nada de chave duplicada aqui. */
function draftStorage(): DraftStorage | null {
  if (typeof window === 'undefined') return null;
  try {
    return STORAGE_KEYS.quoteDraft.storage === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

/** Z-107: onde a versão anterior guardava o rascunho (a aba), para migrar uma vez. */
function legacyStorage(): DraftStorage | null {
  if (typeof window === 'undefined') return null;
  try {
    return STORAGE_KEYS.quoteDraft.storage === 'local' ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
}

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
    && (contact.cnpj === undefined || typeof contact.cnpj === 'string')
    && (contact.sector === undefined || typeof contact.sector === 'string')
    && typeof contact.privacyAccepted === 'boolean'
    && (contact.whatsappCopyAccepted === undefined || typeof contact.whatsappCopyAccepted === 'boolean');
}

function normalizeContact(contact: QuoteContact): QuoteContact {
  return {
    name: contact.name.slice(0, 100),
    company: contact.company.slice(0, 150),
    email: contact.email.slice(0, 160),
    phone: contact.phone.slice(0, PHONE_MAX_CHARS),
    city: contact.city.slice(0, 100),
    deadline: contact.deadline.slice(0, 10),
    notes: contact.notes.slice(0, 800),
    privacyAccepted: contact.privacyAccepted,
    whatsappCopyAccepted: Boolean(contact.whatsappCopyAccepted),
    // Z-251: CNPJ e setor são opcionais; rascunho antigo não os tem e continua válido.
    ...(contact.cnpj ? { cnpj: contact.cnpj.slice(0, 14) } : {}),
    ...(contact.sector ? { sector: contact.sector.slice(0, 120) } : {}),
  };
}

/** Lê e valida o que está guardado; rascunho vencido é apagado, nunca reapresentado. */
function readStoredDraft(storage: DraftStorage | null, now: number): StoredQuoteDraft | null {
  if (!storage) return null;
  try {
    const stored = JSON.parse(storage.getItem(STORAGE_KEY) || 'null') as StoredQuoteDraft | null;
    const updatedAt = stored?.updatedAt ? Date.parse(stored.updatedAt) : Number.NaN;
    if (!stored || !isQuoteContact(stored.contact) || !Number.isFinite(updatedAt) || now - updatedAt > MAX_AGE_MS || now < updatedAt) {
      storage.removeItem(STORAGE_KEY);
      return null;
    }
    return stored;
  } catch {
    return null;
  }
}

export function loadQuoteDraft(now = Date.now()): QuoteDraft {
  const storage = draftStorage();
  const legacy = legacyStorage();
  let stored = readStoredDraft(storage, now);
  if (stored) {
    // Z-107: quando o armazenamento novo já tem o rascunho, a cópia que a versão
    // anterior deixou na aba some de vez — nenhum dado pessoal fica para trás.
    legacy?.removeItem(STORAGE_KEY);
  } else {
    // Z-107: o rascunho gravado pela versão anterior (na aba) migra uma vez, para
    // ninguém perder o que digitou antes da atualização chegar.
    stored = readStoredDraft(legacy, now);
    if (stored) {
      try {
        storage?.setItem(STORAGE_KEY, JSON.stringify(stored));
        legacy?.removeItem(STORAGE_KEY);
      } catch {
        // Se o armazenamento novo recusar, o rascunho antigo continua onde está.
      }
    }
  }
  if (!stored) return { contact: EMPTY_QUOTE_CONTACT, briefing: EMPTY_QUOTE_BRIEFING };
  // N-160: a idade sai junto porque o evento de funil a reporta em faixa, e
  // só aqui ela existe sem reabrir o armazenamento.
  const assetIds = normalizeAssetIds(stored.assetIds);
  return {
    contact: normalizeContact(stored.contact),
    briefing: quoteBriefingForm(stored.briefing),
    ageMs: now - Date.parse(stored.updatedAt),
    updatedAt: stored.updatedAt,
    ...(assetIds.length ? { assetIds } : {}),
  };
}

export function saveQuoteDraft(draft: QuoteDraft, now = new Date()): boolean {
  const storage = draftStorage();
  if (!storage) return false;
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
      storage.removeItem(STORAGE_KEY);
      return true;
    }
    storage.setItem(STORAGE_KEY, JSON.stringify({
      contact: normalizedContact,
      briefing: normalizedBriefing,
      ...(assetIds.length ? { assetIds } : {}),
      updatedAt: now.toISOString(),
    } satisfies StoredQuoteDraft));
    return true;
  } catch {
    // Browser storage is an enhancement; the live form remains the source of truth.
    // Devolver o resultado evita que a UI prometa "rascunho salvo" quando o
    // navegador bloqueou o storage.
    return false;
  }
}

export function clearQuoteDraft(): void {
  // Z-107: apaga os dois lados — o rascunho atual e o que a versão anterior deixou na aba.
  for (const storage of [draftStorage(), legacyStorage()]) {
    try {
      storage?.removeItem(STORAGE_KEY);
    } catch {
      // No action is needed when the browser disallows storage access.
    }
  }
}
