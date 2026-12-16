import { STORAGE_KEYS } from './storageKeys';
import { kitBoxes, kitTemplates, type KitTemplate } from './kitBuilder';
import type { CatalogProduct } from '../types';

const STORAGE_KEY = STORAGE_KEYS.kitDraft.name;
const MAX_AGE_MS = 24 * 60 * 60 * 1_000;

/**
 * N-142: montar um kit leva minutos; o mesmo rascunho de sessão do briefing
 * guarda a composição por 24 h nesta aba. Nada disso vai para o servidor.
 */
export interface KitDraftComponent {
  productId: string;
  sku: string;
  name: string;
  imageUrl?: string;
  minQuantity: number;
  unitsPerKit: number;
}

export interface KitDraft {
  templateId: string;
  activeSlotId: string;
  selected: Record<string, KitDraftComponent>;
  kitName: string;
  kitQuantity: number;
  /** Z-174: a escolha de caixa, o recado e a embalagem também sobrevivem à aba. */
  kitBoxId?: string;
  kitMessage?: string;
  kitCustomPackaging?: boolean;
  updatedAt?: string;
  ageMs?: number;
}

export interface KitTemplateOption {
  id: string;
  slots: readonly { id: string }[];
}

type StoredKitDraft = Omit<KitDraft, 'ageMs'>;

export function kitDraftFromState(state: {
  templateId: string;
  activeSlotId: string;
  selected: Record<string, { product: CatalogProduct; unitsPerKit: number }>;
  kitName: string;
  kitQuantity: number;
  kitBoxId?: string;
  kitMessage?: string;
  kitCustomPackaging?: boolean;
}, now = new Date()): KitDraft {
  const selected: Record<string, KitDraftComponent> = {};
  for (const [slotId, item] of Object.entries(state.selected)) {
    if (!item?.product) continue;
    selected[slotId] = {
      productId: item.product.id,
      sku: item.product.sku,
      name: item.product.name,
      imageUrl: item.product.imageUrl || undefined,
      minQuantity: item.product.minQuantity ?? 1,
      unitsPerKit: item.unitsPerKit,
    };
  }
  return {
    templateId: state.templateId,
    activeSlotId: state.activeSlotId,
    selected,
    kitName: state.kitName,
    kitQuantity: state.kitQuantity,
    ...(state.kitBoxId ? { kitBoxId: state.kitBoxId } : {}),
    ...(state.kitMessage?.trim() ? { kitMessage: state.kitMessage.slice(0, 140) } : {}),
    ...(state.kitCustomPackaging ? { kitCustomPackaging: true } : {}),
    updatedAt: now.toISOString(),
  };
}

export function hasKitContent(draft: KitDraft): boolean {
  return Object.keys(draft.selected).length > 0;
}

export function saveKitDraft(draft: KitDraft, now = new Date()): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (!hasKitContent(draft)) {
      window.sessionStorage.removeItem(STORAGE_KEY);
      return true;
    }
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
      templateId: draft.templateId,
      activeSlotId: draft.activeSlotId,
      selected: draft.selected,
      kitName: draft.kitName,
      kitQuantity: draft.kitQuantity,
      ...(draft.kitBoxId ? { kitBoxId: draft.kitBoxId } : {}),
      ...(draft.kitMessage?.trim() ? { kitMessage: draft.kitMessage.trim().slice(0, 140) } : {}),
      ...(draft.kitCustomPackaging ? { kitCustomPackaging: true } : {}),
      updatedAt: now.toISOString(),
    } satisfies StoredKitDraft));
    return true;
  } catch {
    // O armazenamento é extra; a tela continua sendo a fonte da verdade.
    return false;
  }
}

export function loadKitDraft(now = Date.now(), templates: KitTemplateOption[] = kitTemplates as KitTemplate[]): KitDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) || 'null') as StoredKitDraft | null;
    const updatedAt = stored?.updatedAt ? Date.parse(stored.updatedAt) : Number.NaN;
    if (!stored || !Number.isFinite(updatedAt) || now - updatedAt > MAX_AGE_MS || now < updatedAt) {
      window.sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    const template = templates.find((item) => item.id === stored.templateId);
    if (!template) {
      window.sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    const slotIds = new Set(template.slots.map((slot) => slot.id));
    const selected: Record<string, KitDraftComponent> = {};
    for (const [slotId, item] of Object.entries(stored.selected || {})) {
      if (!slotIds.has(slotId) || !item || typeof item.productId !== 'string') continue;
      selected[slotId] = item;
    }
    const activeSlotId = slotIds.has(stored.activeSlotId) ? stored.activeSlotId : (template.slots[0]?.id ?? '');
    return {
      templateId: template.id,
      activeSlotId,
      selected,
      kitName: typeof stored.kitName === 'string' && stored.kitName.trim() ? stored.kitName.slice(0, 80) : 'Minha composição',
      kitQuantity: Number.isFinite(stored.kitQuantity) && (stored.kitQuantity as number) > 0 ? Math.floor(stored.kitQuantity as number) : 100,
      kitBoxId: typeof stored.kitBoxId === 'string'
        && (stored.kitBoxId === 'auto' || kitBoxes.some((box) => box.id === stored.kitBoxId))
        ? stored.kitBoxId : 'auto',
      kitMessage: typeof stored.kitMessage === 'string' ? stored.kitMessage.slice(0, 140) : '',
      kitCustomPackaging: stored.kitCustomPackaging === true,
      updatedAt: stored.updatedAt,
      ageMs: now - updatedAt,
    };
  } catch {
    return null;
  }
}

export function clearKitDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Navegador com storage bloqueado não tem o que limpar.
  }
}

/**
 * O aviso de retomada é por carregamento de tela: navegar para o kit e voltar
 * não repete o recado já visto.
 */
export function markKitDraftNoticeSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(NOTICE_KEY, '1');
  } catch {
    // Sem armazenamento o aviso simplesmente aparece.
  }
}

export function hasSeenKitDraftNotice(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(NOTICE_KEY) === '1';
  } catch {
    return false;
  }
}

const NOTICE_KEY = `${STORAGE_KEY}:notice-seen`;
