import { STORAGE_KEYS } from '../lib/storageKeys';
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { defaultQuoteQuantity } from '../lib/catalog';
import { firstSelectionBand, trackFunnelEvent } from '../lib/analytics';
import { clampQuoteQuantity, MAX_QUOTE_ITEMS, normalizeQuoteItems } from '../lib/quoteItems';
import { normalizeCampaignBrief } from '../lib/campaignBrief';
import type { CatalogProduct, ProductColor } from '../types';
import { QuoteCartContext, type QuoteCartValue } from './quoteCart';
import { cartReducer, loadInitialQuoteCartState, type CartState } from './quoteCartReducer';

/** Piso de exibição dos avisos dispensáveis (N-039). */
export const NOTICE_MIN_DURATION_MS = 10_000;

const STORAGE_KEY = STORAGE_KEYS.quoteSelection.name;

export function QuoteCartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, undefined, loadInitialQuoteCartState);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [lastCleared, setLastCleared] = useState<CartState | null>(null);
  // O undo precisa guardar o estado inteiro: remover um componente pode converter o
  // último componente do kit em item avulso. Guardar só a linha removida tornava essa
  // conversão irreversível e o "Desfazer" deixava de restaurar o kit original.
  const [lastRemoved, setLastRemoved] = useState<CartState | null>(null);
  const [selectionLimitReached, setSelectionLimitReached] = useState(false);
  // N-031: cada produto adicionado gera uma confirmação discreta no rodapé em vez de
  // abrir o painel. O painel só interrompe no primeiro item da seleção e no limite.
  const [lastAdded, setLastAdded] = useState<{ name: string; count: number } | null>(null);
  // N-039 (WCAG 2.2.1): avisos com ação ficam pelo menos 10 s e não expiram
  // enquanto o ponteiro ou o foco estão neles; a contagem recomeça ao sair.
  const [noticesPaused, setNoticesPaused] = useState(false);
  // PF-120: tempo até a primeira seleção desta visita. Carrinho restaurado do
  // localStorage não conta — a primeira seleção aconteceu numa visita anterior,
  // e medi-la de novo inflaria a faixa `ate-30s` com visitante recorrente.
  const visitStartedAtRef = useRef(Date.now());
  const firstSelectionTrackedRef = useRef(state.items.length > 0);

  // Aviso que sai da tela (desfeito, fechado) desmonta sem onMouseLeave/onBlur: a pausa
  // dele não pode prender os demais avisos, mesmo que outro (ex.: limite) siga ativo.
  useEffect(() => {
    if (!lastCleared) setNoticesPaused(false);
  }, [lastCleared]);

  useEffect(() => {
    if (!lastRemoved) setNoticesPaused(false);
  }, [lastRemoved]);

  useEffect(() => {
    if (!selectionLimitReached) setNoticesPaused(false);
  }, [selectionLimitReached]);

  useEffect(() => {
    if (!lastAdded) setNoticesPaused(false);
  }, [lastAdded]);

  useEffect(() => {
    if (!lastAdded || noticesPaused) return;
    const timeout = window.setTimeout(() => setLastAdded(null), NOTICE_MIN_DURATION_MS);
    return () => window.clearTimeout(timeout);
  }, [lastAdded, noticesPaused]);

  useEffect(() => {
    if (!lastCleared || noticesPaused) return;
    const timeout = window.setTimeout(() => setLastCleared(null), NOTICE_MIN_DURATION_MS);
    return () => window.clearTimeout(timeout);
  }, [lastCleared, noticesPaused]);

  useEffect(() => {
    if (!lastRemoved || noticesPaused) return;
    const timeout = window.setTimeout(() => setLastRemoved(null), NOTICE_MIN_DURATION_MS);
    return () => window.clearTimeout(timeout);
  }, [lastRemoved, noticesPaused]);

  useEffect(() => {
    if (!selectionLimitReached || noticesPaused) return;
    const timeout = window.setTimeout(() => setSelectionLimitReached(false), NOTICE_MIN_DURATION_MS);
    return () => window.clearTimeout(timeout);
  }, [selectionLimitReached, noticesPaused]);

  useEffect(() => {
    try {
      if (state.items.length || state.campaign || state.selectionTitle) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Private browsing or a full storage quota must not block the quote journey.
    }
  }, [state]);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      if (!event.newValue) {
        dispatch({ type: 'reset' });
        setLastCleared(null);
        return;
      }
      try {
        const value = JSON.parse(event.newValue) as unknown;
        if (Array.isArray(value)) dispatch({ type: 'replace', items: normalizeQuoteItems(value) });
        else if (value && typeof value === 'object') {
          const stored = value as { items?: unknown; campaign?: unknown; selectionTitle?: unknown };
          dispatch({ type: 'replace', items: normalizeQuoteItems(stored.items) });
          dispatch({ type: 'campaign', campaign: normalizeCampaignBrief(stored.campaign) });
          dispatch({ type: 'selection-title', title: typeof stored.selectionTitle === 'string' ? stored.selectionTitle : undefined });
        }
      } catch {
        // Ignore malformed data from another tab.
      }
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const addProduct = useCallback(
    (product: CatalogProduct, quantity = defaultQuoteQuantity(product), color?: ProductColor) => {
      const colorKey = color?.name.trim().toLocaleLowerCase('pt-BR') || 'sem-cor';
      const key = `${product.id}::${color?.variantId ? `variante-${color.variantId}` : colorKey}`;
      if (!state.items.some((item) => item.key === key) && state.items.length >= MAX_QUOTE_ITEMS) {
        setSelectionLimitReached(true);
        setDrawerOpen(true);
        trackFunnelEvent('selection_limit_reached', { item_count: state.items.length });
        return;
      }
      setSelectionLimitReached(false);
      // N-031: interromper só no primeiro item da seleção desta visita. Carrinho
      // restaurado do localStorage conta como contagem, então o visitante que retoma
      // uma seleção de tamanho 1 já viu o painel antes e não é parado de novo.
      setLastAdded({ name: product.name, count: state.items.length + 1 });
      dispatch({
        type: 'add',
        item: {
          key,
          productId: product.id,
          slug: product.slug,
          name: product.name,
          sku: product.sku,
          imageUrl: color?.imageUrl || product.imageUrl,
          minQuantity: product.minQuantity,
          quantity: clampQuoteQuantity(quantity, product.minQuantity),
          variantId: color?.variantId,
          colorName: color?.name,
          colorHex: color?.hex,
        },
      });
      trackFunnelEvent('product_saved', {
        product_id: product.id,
        category_id: product.mainCategoryId || product.categoryId || 'nao-informada',
        has_color: Boolean(color),
      });
      if (!firstSelectionTrackedRef.current) {
        firstSelectionTrackedRef.current = true;
        trackFunnelEvent('first_selection_made', {
          elapsed_band: firstSelectionBand(Date.now() - visitStartedAtRef.current),
        });
      }
      if (state.items.length === 0) setDrawerOpen(true);
    },
    [state.items],
  );

  const value = useMemo<QuoteCartValue>(
    () => ({
      items: state.items,
      campaign: state.campaign,
      selectionTitle: state.selectionTitle,
      itemCount: state.items.length,
      drawerOpen,
      selectionLimitReached,
      setDrawerOpen,
      dismissSelectionLimit: () => setSelectionLimitReached(false),
      addProduct,
      removeItem: (key) => {
        if (!state.items.some((item) => item.key === key)) return;
        trackFunnelEvent('selection_item_removed', { item_count: state.items.length - 1, via: 'item' });
        setLastRemoved(state);
        dispatch({ type: 'remove', key });
      },
      updateQuantity: (key, quantity) => dispatch({ type: 'quantity', key, quantity }),
      updateKitQuantity: (kitGroupId, quantity) => dispatch({ type: 'kit-quantity', kitGroupId, quantity }),
      setItemDecisionGroup: (key, group) => dispatch({ type: 'decision-group', key, group }),
      replaceItems: (items) => dispatch({ type: 'replace', items }),
      replaceSelection: (items) => dispatch({ type: 'replace-selection', items }),
      restoreSavedSelection: (items, campaign, title) => dispatch({ type: 'restore-saved-selection', items, campaign, title }),
      setCampaign: (campaign) => dispatch({ type: 'campaign', campaign: normalizeCampaignBrief(campaign) }),
      setSelectionTitle: (title) => dispatch({ type: 'selection-title', title }),
      clear: () => {
        if (state.items.length) {
          trackFunnelEvent('selection_item_removed', { item_count: 0, via: 'clear' });
          setLastCleared(state);
        }
        setLastRemoved(null);
        dispatch({ type: 'clear' });
      },
      reset: () => {
        setLastCleared(null);
        dispatch({ type: 'reset' });
      },
      canUndoClear: Boolean(lastCleared),
      restoreLastClear: () => {
        if (!lastCleared) return;
        dispatch({ type: 'restore-selection', state: lastCleared });
        setLastCleared(null);
      },
      dismissLastClear: () => setLastCleared(null),
      canUndoRemoval: Boolean(lastRemoved),
      restoreLastRemoval: () => {
        if (!lastRemoved) return;
        dispatch({ type: 'restore-selection', state: lastRemoved });
        setLastRemoved(null);
      },
      dismissLastRemoval: () => setLastRemoved(null),
      setNoticesPaused,
      lastAdded,
      dismissLastAdded: () => setLastAdded(null),
    }),
    [addProduct, drawerOpen, lastAdded, lastCleared, lastRemoved, selectionLimitReached, state],
  );

  return <QuoteCartContext.Provider value={value}>{children}</QuoteCartContext.Provider>;
}
