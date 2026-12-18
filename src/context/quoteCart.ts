import { createContext, useContext } from 'react';
import type { OverlayCloseVia, OverlayTrigger } from '../lib/analytics';
import type { CampaignBrief, CatalogProduct, ProductColor, QuoteItem } from '../types';

export interface QuoteCartValue {
  items: QuoteItem[];
  campaign?: CampaignBrief;
  selectionTitle?: string;
  /** Z-207: a ideia da campanha em uma frase (ate 140), guardada na selecao. */
  selectionIdea?: string;
  itemCount: number;
  drawerOpen: boolean;
  selectionLimitReached: boolean;
  /** N-192: o gatilho de origem é gravado no evento de abertura da seleção. */
  setDrawerOpen: (open: boolean, trigger?: OverlayTrigger) => void;
  closeDrawer: (via?: OverlayCloseVia) => void;
  dismissSelectionLimit: () => void;
  /**
   * Z-111: `quiet` guarda sem abrir a seleção — o modo escolha empilha várias
   * cartas seguidas e a gaveta interromperia o gesto.
   */
  addProduct: (product: CatalogProduct, quantity?: number, color?: ProductColor, options?: { quiet?: boolean }) => void;
  removeItem: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  updateKitQuantity: (kitGroupId: string, quantity: number) => void;
  setItemDecisionGroup: (key: string, group: 'primary' | 'alternative') => void;
  /** Z-073: grava (ou apaga) o motivo do item; fica só na seleção local. */
  setItemReason: (key: string, motivo?: string) => void;
  /** Z-193: muda a posicao do item um degrau por vez (G14). */
  moveItem: (key: string, delta: 1 | -1) => void;
  replaceItems: (items: QuoteItem[]) => void;
  replaceSelection: (items: QuoteItem[]) => void;
  restoreSavedSelection: (items: QuoteItem[], campaign?: CampaignBrief, title?: string) => void;
  setCampaign: (campaign?: CampaignBrief) => void;
  setSelectionTitle: (title?: string) => void;
  setSelectionIdea: (idea?: string) => void;
  clear: () => void;
  reset: () => void;
  canUndoClear: boolean;
  restoreLastClear: () => void;
  dismissLastClear: () => void;
  canUndoRemoval: boolean;
  restoreLastRemoval: () => void;
  dismissLastRemoval: () => void;
  /** Pausa a expiração dos avisos enquanto o ponteiro ou o foco estão neles (N-039). */
  setNoticesPaused: (paused: boolean) => void;
  /** Último produto adicionado, para a confirmação discreta do rodapé (N-031). */
  lastAdded: { name: string; count: number } | null;
  dismissLastAdded: () => void;
}

export const QuoteCartContext = createContext<QuoteCartValue | null>(null);

export function useQuoteCart(): QuoteCartValue {
  const value = useContext(QuoteCartContext);
  if (!value) throw new Error('useQuoteCart precisa estar dentro de QuoteCartProvider.');
  return value;
}
