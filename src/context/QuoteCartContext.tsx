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
import { firstSelectionBand, trackFunnelEvent, type OverlayCloseVia, type OverlayTrigger } from '../lib/analytics';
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
  const [drawerOpen, setDrawerOpenState] = useState(false);
  // N-192: abrir a seleção é a micro-conversão central; o gatilho de origem só
  // pode ser lido no momento da abertura, então o estado e a referência andam juntos.
  const drawerOpenRef = useRef(false);
  const itemCountRef = useRef(state.items.length);
  itemCountRef.current = state.items.length;
  const setDrawerOpen = useCallback((open: boolean, trigger: OverlayTrigger = 'button') => {
    if (open && !drawerOpenRef.current) {
      trackFunnelEvent('selection_opened', { trigger, item_count: itemCountRef.current });
      trackFunnelEvent('overlay_opened', { overlay: 'selection', trigger });
    }
    drawerOpenRef.current = open;
    setDrawerOpenState(open);
  }, []);
  // N-192: a via de fechamento (botão, fundo, Escape, gesto de voltar) só existe
  // no ponto do clique; o provider guarda o estado e o evento.
  const closeDrawer = useCallback((via: OverlayCloseVia = 'action') => {
    if (drawerOpenRef.current) trackFunnelEvent('overlay_closed', { overlay: 'selection', via });
    drawerOpenRef.current = false;
    setDrawerOpenState(false);
  }, []);
  const [lastCleared, setLastCleared] = useState<CartState | null>(null);
  // O undo precisa guardar o estado inteiro: remover um componente pode converter o
  // último componente do kit em item avulso. Guardar só a linha removida tornava essa
  // conversão irreversível e o "Desfazer" deixava de restaurar o kit original.
  const [lastRemoved, setLastRemoved] = useState<CartState | null>(null);
  const [selectionLimitReached, setSelectionLimitReached] = useState(false);
  // N-031: produto adicionado confirma no rodapé em vez de abrir o painel, que só
  // interrompe no primeiro item da seleção e no limite (N-039: expira em 10 s).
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

  // N-129: o aviso de limpeza só tem "Desfazer". Expirá-lo sozinho tirava a única saída
  // de quem lê devagar ou usa teclado; ele agora fica até o fechar explícito ou a próxima
  // ação na seleção (desfazer, adicionar, remover ou limpar de novo).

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
    if (!lastAdded || noticesPaused) return;
    const timeout = window.setTimeout(() => setLastAdded(null), NOTICE_MIN_DURATION_MS);
    return () => window.clearTimeout(timeout);
  }, [lastAdded, noticesPaused]);

  useEffect(() => {
    try {
      if (state.items.length || state.campaign || state.selectionTitle || state.selectionIdea) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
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
          const stored = value as { items?: unknown; campaign?: unknown; selectionTitle?: unknown; selectionIdea?: unknown };
          dispatch({ type: 'replace', items: normalizeQuoteItems(stored.items) });
          dispatch({ type: 'campaign', campaign: normalizeCampaignBrief(stored.campaign) });
          dispatch({ type: 'selection-title', title: typeof stored.selectionTitle === 'string' ? stored.selectionTitle : undefined });
          dispatch({ type: 'selection-idea', idea: typeof stored.selectionIdea === 'string' ? stored.selectionIdea : undefined });
        }
      } catch {
        // Ignore malformed data from another tab.
      }
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const addProduct = useCallback(
    (product: CatalogProduct, quantity = defaultQuoteQuantity(product), color?: ProductColor, options?: { quiet?: boolean }) => {
      const colorKey = color?.name.trim().toLocaleLowerCase('pt-BR') || 'sem-cor';
      const key = `${product.id}::${color?.variantId ? `variante-${color.variantId}` : colorKey}`;
      if (!state.items.some((item) => item.key === key) && state.items.length >= MAX_QUOTE_ITEMS) {
        setSelectionLimitReached(true);
        setDrawerOpen(true, 'auto');
        trackFunnelEvent('selection_limit_reached', { item_count: state.items.length });
        return;
      }
      setSelectionLimitReached(false);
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
          categoryId: product.mainCategoryId || product.categoryId,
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
      // Z-111: guardar no baralho não abre a seleção no meio da pilha.
      if (options?.quiet) return;
      // N-031: abrir o painel a cada produto interrompia quem montava um kit inteiro.
      if (state.items.length === 0) setDrawerOpen(true, 'auto');
      else setLastAdded({ name: product.name, count: state.items.length + 1 });
    },
    [setDrawerOpen, state.items],
  );

  const value = useMemo<QuoteCartValue>(
    () => ({
      items: state.items,
      campaign: state.campaign,
      selectionTitle: state.selectionTitle,
      selectionIdea: state.selectionIdea,
      itemCount: state.items.length,
      drawerOpen,
      selectionLimitReached,
      setDrawerOpen,
      closeDrawer,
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
      setItemReason: (key, motivo) => dispatch({ type: 'reason', key, motivo }),
      moveItem: (key, delta) => dispatch({ type: 'move', key, delta }),
      replaceItems: (items) => dispatch({ type: 'replace', items }),
      replaceSelection: (items) => dispatch({ type: 'replace-selection', items }),
      restoreSavedSelection: (items, campaign, title) => dispatch({ type: 'restore-saved-selection', items, campaign, title }),
      setCampaign: (campaign) => dispatch({ type: 'campaign', campaign: normalizeCampaignBrief(campaign) }),
      setSelectionTitle: (title) => dispatch({ type: 'selection-title', title }),
      setSelectionIdea: (idea) => dispatch({ type: 'selection-idea', idea }),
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
      lastAdded,
      dismissLastAdded: () => setLastAdded(null),
      setNoticesPaused,
    }),
    [addProduct, closeDrawer, drawerOpen, lastAdded, lastCleared, lastRemoved, selectionLimitReached, setDrawerOpen, state],
  );

  return <QuoteCartContext.Provider value={value}>{children}</QuoteCartContext.Provider>;
}
