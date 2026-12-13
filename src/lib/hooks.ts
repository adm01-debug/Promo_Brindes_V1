import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchAllCategories, fetchCatalog, fetchCategories, fetchProduct, type CatalogQuery, type CatalogResult } from './catalog';
import { appendCatalogPage, catalogCursorOf, type CatalogCursor } from './catalogRanking';
import type { CatalogProduct, Category } from '../types';

interface AsyncState<T> {
  data: T;
  loading: boolean;
  error: string | null;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return 'Não foi possível concluir esta consulta.';
}

// E-126: últimos resultados por chave de consulta. Voltar da ficha para o
// catálogo mostra a lista guardada na hora (a rolagem tem onde se restaurar)
// e revalida em segundo plano. Limitado para não crescer com a navegação.
const CATALOG_CACHE_LIMIT = 30;
const catalogCache = new Map<string, CatalogResult>();

function rememberCatalog(queryKey: string, data: CatalogResult) {
  catalogCache.delete(queryKey);
  catalogCache.set(queryKey, data);
  if (catalogCache.size > CATALOG_CACHE_LIMIT) catalogCache.delete(catalogCache.keys().next().value as string);
}

/** Só para testes: esquece os resultados guardados. */
export function clearCatalogCache() {
  catalogCache.clear();
}

export function useCatalog(query: CatalogQuery, refreshKey = 0, enabled = true): AsyncState<CatalogResult> & { stale: boolean } {
  const queryKey = JSON.stringify(query);
  const [state, setState] = useState<AsyncState<CatalogResult> & { queryKey: string }>(() => {
    const cached = enabled ? catalogCache.get(queryKey) : undefined;
    return cached
      ? { data: cached, loading: false, error: null, queryKey }
      : { data: { products: [], total: 0, page: query.page ?? 1, pageSize: query.pageSize ?? 24 }, loading: true, error: null, queryKey };
  });

  useEffect(() => {
    if (!enabled) {
      setState({
        data: { products: [], total: 0, page: query.page ?? 1, pageSize: query.pageSize ?? 24 },
        loading: false,
        error: null,
        queryKey,
      });
      return;
    }
    const controller = new AbortController();
    const cached = catalogCache.get(queryKey);
    setState((current) => (cached
      ? { data: cached, loading: false, error: null, queryKey }
      : { ...current, loading: true, error: null }));
    void fetchCatalog(query, controller.signal)
      .then((data) => {
        rememberCatalog(queryKey, data);
        setState({ data, loading: false, error: null, queryKey });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        // Revalidação de algo já exibido não troca a lista por erro.
        if (cached) return;
        setState((current) => ({ ...current, loading: false, error: errorMessage(error), queryKey }));
      });
    return () => controller.abort();
    // queryKey é a chave estável (JSON.stringify) derivada de query, usada no
    // lugar do objeto para não refazer a consulta a cada render do chamador
    // (query é um literal novo a cada vez). O efeito lê query via closure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, queryKey, refreshKey]);

  // `stale` marca o intervalo em que o estado ainda descreve a consulta
  // anterior: o React só aplica o loading:true no flush seguinte, então um
  // efeito do chamador que rode no mesmo flush da troca de query leria
  // data/loading do conteúdo antigo achando que já são do novo.
  return { data: state.data, loading: state.loading, error: state.error, stale: state.queryKey !== queryKey };
}

export function useCategories(refreshKey = 0): AsyncState<Category[]> {
  const [state, setState] = useState<AsyncState<Category[]>>({ data: [], loading: true, error: null });
  useEffect(() => {
    const controller = new AbortController();
    // E-078: "tentar novamente" após erro volta ao carregamento; categorias já carregadas ficam como estão.
    setState((current) => (current.error ? { data: [], loading: true, error: null } : current));
    void fetchCategories(controller.signal)
      .then((data) => setState({ data, loading: false, error: null }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setState({ data: [], loading: false, error: errorMessage(error) });
      });
    return () => controller.abort();
  }, [refreshKey]);
  return state;
}

export function useAllCategories(refreshKey = 0): AsyncState<Category[]> {
  const [state, setState] = useState<AsyncState<Category[]>>({ data: [], loading: true, error: null });
  useEffect(() => {
    const controller = new AbortController();
    // E-078: "tentar novamente" após erro volta ao carregamento; categorias já carregadas ficam como estão.
    setState((current) => (current.error ? { data: [], loading: true, error: null } : current));
    void fetchAllCategories(controller.signal)
      .then((data) => setState({ data, loading: false, error: null }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setState({ data: [], loading: false, error: errorMessage(error) });
      });
    return () => controller.abort();
  }, [refreshKey]);
  return state;
}

export function useProduct(identifier: string, refreshKey = 0): AsyncState<CatalogProduct | null> {
  const [state, setState] = useState<AsyncState<CatalogProduct | null>>({ data: null, loading: true, error: null });
  useEffect(() => {
    const controller = new AbortController();
    setState({ data: null, loading: true, error: null });
    void fetchProduct(identifier, controller.signal)
      .then((data) => setState({ data, loading: false, error: null }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setState({ data: null, loading: false, error: errorMessage(error) });
      });
    return () => controller.abort();
  }, [identifier, refreshKey]);
  return state;
}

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
}

const EMPTY_INFINITE: InfiniteInternalState = {
  products: [], total: 0, page: 0, loading: false, loadingMore: false, error: null,
};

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
  const [state, setState] = useState<InfiniteInternalState>(EMPTY_INFINITE);
  const stateRef = useRef(state);
  stateRef.current = state;
  const busyRef = useRef(false);
  const loadedQueryKeyRef = useRef('');

  const load = useCallback((nextPage: number, target: { append: boolean }, signal?: AbortSignal) => {
    busyRef.current = true;
    setState((current) => (target.append
      ? { ...current, loadingMore: true, error: null }
      : { ...current, loading: true, loadingMore: false, error: null }));
    void fetchCatalog({ ...query, pageSize, page: nextPage }, signal)
      .then((data) => {
        busyRef.current = false;
        loadedQueryKeyRef.current = queryKey;
        setState((current) => ({
          products: target.append ? appendCatalogPage(current.products, data.products) : data.products,
          total: data.total,
          page: nextPage,
          loading: false,
          loadingMore: false,
          error: null,
        }));
        if (!target.append) rememberCatalog(queryKey, data);
      })
      .catch((error: unknown) => {
        busyRef.current = false;
        if (signal?.aborted) return;
        // Falha no meio da rolagem nao apaga o que ja esta na tela.
        setState((current) => ({ ...current, loading: false, loadingMore: false, error: errorMessage(error) }));
      });
    // query entra por closure junto da chave estavel, como no useCatalog.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageSize, queryKey]);

  useEffect(() => {
    if (!enabled) {
      busyRef.current = false;
      setState(EMPTY_INFINITE);
      return;
    }
    const controller = new AbortController();
    setState(EMPTY_INFINITE);
    load(1, { append: false }, controller.signal);
    return () => controller.abort();
  }, [enabled, load, refreshKey]);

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
    hasMore: state.total > 0 && state.products.length < state.total,
    cursor,
    fetchNext,
    onItemVisible,
  };
}
