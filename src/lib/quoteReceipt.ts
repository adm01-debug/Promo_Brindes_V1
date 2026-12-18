import type { ConfirmationDeliveryStatus } from './quoteConfirmation';

/** N-141 (equivalente a N-014): o recibo da solicitação, gravado quando o servidor cria o orçamento. */
export interface QuoteReceipt {
  protocol: string;
  contactName: string;
  itemCount: number;
  confirmations?: { email: 'sent' | 'pending' | 'unavailable'; whatsapp: ConfirmationDeliveryStatus };
  /** `ids` só acompanha o estado `pending`: é o que permite a nova tentativa de
   * vínculo na tela de confirmação sem reenviar o briefing (NV-099). */
  assets?: { status: 'attached' | 'pending'; count: number; ids?: string[] };
  feedback?: 'sim' | 'parcial' | 'nao' | 'recusado' | null;
  hasCampaign: boolean;
  createdAt: string;
}

const STORAGE_KEY = 'promo:quote-receipt';
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function storageOrNull(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function receiptPath(protocol: string): string {
  return `/orcamento/enviado/${encodeURIComponent(protocol)}`;
}

function asStatus(value: unknown): 'sent' | 'pending' | 'unavailable' {
  return value === 'sent' || value === 'unavailable' ? value : 'pending';
}

/** Teto local do mesmo valor de `MAX_BRIEFING_ASSETS` em `briefingAssets.ts`;
 * repetido aqui para o recibo não puxar o cliente do banco. */
const MAX_RECEIPT_ASSET_IDS = 10;

/** Os ids viram argumento de RPC na nova tentativa de vínculo, então o que vem
 * do armazenamento passa por forma e tamanho antes de ser aceito. */
function parseAssetIds(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const ids = value.filter((id): id is string => typeof id === 'string' && id.trim().length > 0 && id.length <= 64).slice(0, MAX_RECEIPT_ASSET_IDS);
  return ids.length ? ids : undefined;
}

/** Só aceita o formato que este módulo grava: o conteúdo do armazenamento é
 * entrada não confiável e o recibo é renderizado na tela. */
export function parseQuoteReceipt(value: unknown): QuoteReceipt | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  const protocol = typeof raw.protocol === 'string' ? raw.protocol.trim().slice(0, 80) : '';
  if (!protocol) return null;
  if (typeof raw.createdAt !== 'string' || !Number.isFinite(Date.parse(raw.createdAt))) return null;
  const itemCount = typeof raw.itemCount === 'number' && Number.isFinite(raw.itemCount) ? Math.max(0, Math.trunc(raw.itemCount)) : 0;
  const confirmations = raw.confirmations && typeof raw.confirmations === 'object'
    ? {
      email: asStatus((raw.confirmations as Record<string, unknown>).email),
      whatsapp: asStatus((raw.confirmations as Record<string, unknown>).whatsapp),
    }
    : undefined;
  const assetsRaw = raw.assets as Record<string, unknown> | undefined;
  const assets = assetsRaw && typeof assetsRaw === 'object' && (assetsRaw.status === 'attached' || assetsRaw.status === 'pending')
    ? {
      status: assetsRaw.status as 'attached' | 'pending',
      count: typeof assetsRaw.count === 'number' && Number.isFinite(assetsRaw.count) ? Math.max(0, Math.trunc(assetsRaw.count)) : 0,
      ids: parseAssetIds(assetsRaw.ids),
    }
    : undefined;
  const feedback = raw.feedback === 'sim' || raw.feedback === 'parcial' || raw.feedback === 'nao' || raw.feedback === 'recusado' ? raw.feedback : null;
  return {
    protocol,
    contactName: typeof raw.contactName === 'string' ? raw.contactName.trim().slice(0, 120) : '',
    itemCount,
    confirmations,
    assets,
    feedback,
    hasCampaign: raw.hasCampaign === true,
    createdAt: raw.createdAt,
  };
}

export function loadQuoteReceipt(): QuoteReceipt | null {
  const storage = storageOrNull();
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const receipt = parseQuoteReceipt(JSON.parse(raw));
    if (!receipt) return null;
    // Recibo velho não é confirmação da solicitação atual.
    if (Date.now() - Date.parse(receipt.createdAt) > MAX_AGE_MS) return null;
    return receipt;
  } catch {
    return null;
  }
}

export function saveQuoteReceipt(receipt: QuoteReceipt): void {
  const storage = storageOrNull();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(receipt));
  } catch {
    // Sem armazenamento a tela de confirmação continua funcionando, só não
    // sobrevive a recarregar.
  }
}

export function updateQuoteReceipt(patch: Partial<QuoteReceipt>): QuoteReceipt | null {
  const current = loadQuoteReceipt();
  if (!current) return null;
  const next = { ...current, ...patch };
  saveQuoteReceipt(next);
  return next;
}

export function clearQuoteReceipt(): void {
  const storage = storageOrNull();
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // Nada a fazer.
  }
}
