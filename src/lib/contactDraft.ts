import { STORAGE_KEYS } from './storageKeys';
import type { ContactLead } from '../types';
import { PHONE_MAX_CHARS } from '../../shared/contactRules';

const STORAGE_KEY = STORAGE_KEYS.contactDraft.name;
const MAX_AGE_MS = 24 * 60 * 60 * 1_000;

/** N-150 (equivalente a N-048): o rascunho do contato vive somente nesta aba e expira em 24 horas,
 * como o do briefing — mesma política de retenção e mesmo descarte. */
export const CONTACT_DRAFT_RETENTION_LABEL = '24 horas nesta aba do navegador';

export const EMPTY_CONTACT_LEAD: ContactLead = { name: '', email: '', phone: '', message: '', responseChannel: '', privacyAccepted: false };

interface StoredContactDraft {
  lead: ContactLead;
  updatedAt: string;
}

const CHANNELS = ['email', 'telefone', 'whatsapp', 'sem-preferencia'];

function isContactLead(value: unknown): value is ContactLead {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const lead = value as Partial<ContactLead>;
  return ['name', 'email', 'phone', 'message'].every((key) => typeof lead[key as keyof ContactLead] === 'string')
    && (lead.responseChannel === '' || CHANNELS.includes(String(lead.responseChannel)))
    && (lead.privacyAccepted === undefined || typeof lead.privacyAccepted === 'boolean');
}

function normalizeLead(lead: ContactLead): ContactLead {
  return {
    name: lead.name.slice(0, 100),
    email: lead.email.slice(0, 160),
    phone: lead.phone.slice(0, PHONE_MAX_CHARS),
    message: lead.message.slice(0, 800),
    responseChannel: (CHANNELS.includes(String(lead.responseChannel)) ? lead.responseChannel : '') as ContactLead['responseChannel'],
    privacyAccepted: Boolean(lead.privacyAccepted),
  };
}

function hasContent(lead: ContactLead): boolean {
  // A autorização de contato sozinha não representa trabalho a retomar.
  return Boolean(lead.name.trim() || lead.email.trim() || lead.phone.trim() || lead.message.trim() || lead.responseChannel);
}

export function loadContactDraft(now = Date.now()): ContactLead {
  if (typeof window === 'undefined') return EMPTY_CONTACT_LEAD;
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) || 'null') as StoredContactDraft | null;
    const updatedAt = stored?.updatedAt ? Date.parse(stored.updatedAt) : Number.NaN;
    if (!stored || !isContactLead(stored.lead) || !Number.isFinite(updatedAt) || now - updatedAt > MAX_AGE_MS || now < updatedAt) {
      window.sessionStorage.removeItem(STORAGE_KEY);
      return EMPTY_CONTACT_LEAD;
    }
    return normalizeLead(stored.lead);
  } catch {
    return EMPTY_CONTACT_LEAD;
  }
}

export function saveContactDraft(lead: ContactLead, now = new Date()): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const normalized = normalizeLead(lead);
    if (!hasContent(normalized)) {
      window.sessionStorage.removeItem(STORAGE_KEY);
      return true;
    }
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ lead: normalized, updatedAt: now.toISOString() } satisfies StoredContactDraft));
    return true;
  } catch {
    // O armazenamento da aba é um extra: sem ele o formulário continua sendo a fonte da verdade.
    return false;
  }
}

export function clearContactDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nada a fazer quando o navegador bloqueia o armazenamento.
  }
}
