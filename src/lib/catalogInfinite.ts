import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchCatalog, type CatalogQuery } from './catalog';
import { appendCatalogPage, catalogCursorOf, rankCatalogProducts, type CatalogCursor } from './catalogRanking';
import { errorMessage, peekCatalog, rememberCatalog } from './hooks';
import { completeSearchIntent } from './searchIntentClient';
import type { CatalogProduct } from '../types';

export interface CatalogInfiniteOptions {
  /** Itens por recorte. O catalogo do celular usa 12 (Z-061). */
  pageSize?: number;
  /** A quantos itens do fim a proxima pagina ja e pedida. */
  prefetchDistance?: number;
  enabled?: boolean;
  refreshKey?: number;
}

export interface CatalogInfiniteState {
  products: CatalogProduct[];
  total: number;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  stale: boolean;
  hasMore: boolean;
  /** Posicao estavel do ultimo item carregado (pontuacao, id). */
  cursor: CatalogCursor | null;
  fetchNext: () => void;
  onItemVisible: (index: number) => void;
}

interface InfiniteInternalState {
  products: CatalogProduct[];
  total: number;
  page: number;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  /** Consulta que este estado descreve; alimenta `stale` como no useCatalog. */
  queryKey: string;
  /** Z-291: a IA já completou a intenção desta consulta (só tenta uma vez). */
  intentTried: string;
}

function emptyState(queryKey: string, loading = false): InfiniteInternalState {
  return { products: [], total: 0, page: 0, loading, loadingMore: false, error: null, queryKey, intentTried: '' };
}

/**
 * Z-061: rolagem continua do catalogo. O chamador nao escolhe pagina: pede o
 * proximo recorte e o hook decide o deslocamento, acumulando sem repetir item.
 * A posicao estavel (cursor composto) fica exposta para retomadas e diagnostico.
 */
export function useCatalogInfinite(query: CatalogQuery = {}, options: CatalogInfiniteOptions = {}): CatalogInfiniteState {
  const pageSize = Math.min(48, Math.max(1, options.pageSize ?? 12));
  const prefetchDistance = Math.max(0, options.prefetchDistance ?? 4);
  const enabled = options.enabled ?? true;
  const refreshKey = options.refreshKey ?? 0;
  // query e literal novo a cada render: a chave estavel evita refazer a consulta.
  const queryKey = JSON.stringify({ ...query, pageSize });
  // Z-061 (correcao): o primeiro render precisa ja dizer que esta carregando.
  // Sem isso a tela pintava "0 produtos" e o funil registrava
  // `catalog_result_viewed` com total 0 antes da primeira resposta.
  const [state, setState] = useState<InfiniteInternalState>(() => {
    // E-126: voltar da ficha para o catalogo no celular mostra na hora a lista
    // que ja estava carregada (o useCatalog faz o mesmo pelo cache).
    const cached = enabled ? peekCatalog(queryKey) : undefined;
    return cached
      ? { products: cached.products, total: cached.total, page: 1, loading: false, loadingMore: false, error: null, queryKey, intentTried: '' }
      : emptyState(queryKey, enabled);
  });
  const stateRef = useRef(state);
  stateRef.current = state;
  const busyRef = useRef(false);
  const loadedQueryKeyRef = useRef('');

  const load = useCallback((nextPage: number, target: { append: boolean }, signal?: AbortSignal, override: Partial<CatalogQuery> = {}) => {
    busyRef.current = true;
    setState((current) => (target.append
      ? { ...current, loadingMore: true, error: null }
      : { ...current, loading: true, loadingMore: false, error: null }));
    void fetchCatalog({ ...query, ...override, pageSize, page: nextPage }, signal)
      .then((data) => {
        busyRef.current = false;
        loadedQueryKeyRef.current = queryKey;
        // A ordem da IA não chega pronta: ela amplia a intenção, mas quem ordena a
        // primeira página é a curadoria da casa, como na busca por palavra. A
        // rolagem só anexa — reordenar a cada página repetiria o que já apareceu.
        setState((current) => ({
          products: target.append || !query.search?.trim() || !data.products.every((item) => item.materials)
            ? appendCatalogPage(current.products, data.products)
            : rankCatalogProducts(data.products, { query: query.search }),
          total: data.total,
          page: nextPage,
          loading: false,
          loadingMore: false,
          error: null,
          queryKey,
          intentTried: current.intentTried,
        }));
        if (!target.append) rememberCatalog(queryKey, data);
      })
      .catch((error: unknown) => {
        busyRef.current = false;
        if (signal?.aborted) return;
        // Falha no meio da rolagem nao apaga o que ja esta na tela.
        setState((current) => ({ ...current, loading: false, loadingMore: false, error: errorMessage(error), queryKey }));
      });
    // query entra por closure junto da chave estavel, como no useCatalog.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageSize, queryKey]);

  useEffect(() => {
    if (!enabled) {
      busyRef.current = false;
      setState(emptyState(queryKey));
      return;
    }
    const controller = new AbortController();
    // Z-061: a tela so volta ao esqueleto quando nao ha nada para mostrar; num
    // recorte novo a lista anterior continua ate a primeira pagina chegar, e
    // `stale` avisa quem consome que ela ainda descreve o recorte antigo.
    setState((current) => (current.products.length > 0 ? current : emptyState(queryKey, true)));
    load(1, { append: false }, controller.signal);
    return () => controller.abort();
  }, [enabled, load, queryKey, refreshKey]);

  // Z-291: quando a busca por palavra não achou nada, a frase pode estar só
  // fora do vocabulário ("aquele que carrega o celular na viagem"). A IA traduz
  // a intenção, mas só uma vez por consulta — sem laço de chamadas.
  useEffect(() => {
    const search = (query.search ?? '').trim();
    if (!enabled || state.queryKey !== queryKey || state.loading || state.loadingMore || state.error) return;
    if (!search || state.total > 0 || state.intentTried === queryKey) return;
    const controller = new AbortController();
    setState((current) => (current.queryKey === queryKey ? { ...current, intentTried: queryKey } : current));
    void completeSearchIntent(search, { signal: controller.signal }).then((intent) => {
      if (controller.signal.aborted || intent.source === 'dictionary' || !intent.groups.length) return;
      const words = [...new Set(intent.groups.flat())].filter(Boolean);
      if (!words.length) return;
      setState((current) => (current.queryKey === queryKey
        ? { ...current, products: [], total: 0, page: 0, loading: true, loadingMore: false, error: null, intentTried: queryKey }
        : current));
      load(1, { append: false }, controller.signal, { search: words.slice(0, 6).join(' ') });
    });
    return () => controller.abort();
    // `load` já carrega a chave estável da consulta e a consulta entra por closure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, queryKey, state.queryKey, state.loading, state.loadingMore, state.total, state.error, state.intentTried]);

  const fetchNext = useCallback(() => {
    const current = stateRef.current;
    if (!enabled || busyRef.current || current.loading) return;
    if (current.total > 0 && current.products.length >= current.total) return;
    load(current.page + 1, { append: true });
  }, [enabled, load]);

  const onItemVisible = useCallback((index: number) => {
    const loaded = stateRef.current.products.length;
    if (loaded === 0) return;
    if (index >= loaded - prefetchDistance) fetchNext();
  }, [fetchNext, prefetchDistance]);

  const cursor = useMemo(() => {
    if (loadedQueryKeyRef.current !== queryKey || state.products.length === 0) return null;
    return catalogCursorOf(state.products[state.products.length - 1]!, { query: query.search });
    // query entra por closure junto da chave estavel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey, state.products]);

  return {
    products: state.products,
    total: state.total,
    loading: state.loading,
    loadingMore: state.loadingMore,
    error: state.error,
    // Z-061: `stale` tem o mesmo sentido do useCatalog - a lista em tela ainda
    // descreve a consulta anterior. Semeada do cache, ela ja descreve a consulta
    // atual e a revalidacao em segundo plano nao a marca como velha.
    stale: state.queryKey !== queryKey,
    hasMore: state.total > 0 && state.products.length < state.total,
    cursor,
    fetchNext,
    onItemVisible,
  };
}
