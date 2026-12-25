import { useEffect, useState } from 'react';
import { fetchAllCategories, fetchCatalog, fetchCategories, fetchProduct, type CatalogQuery, type CatalogResult } from './catalog';
import { rankCatalogProducts } from './catalogRanking';
import type { CatalogProduct, Category } from '../types';

interface AsyncState<T> {
  data: T;
  loading: boolean;
  error: string | null;
}

/**
 * D29: o visitante nunca vê mensagem técnica. O valor devolvido aqui é o único
 * que chega à tela — `CatalogError` o imprime como está, na home, no catálogo,
 * na landing de ideias, no montar-kit e na ficha —, então devolver
 * `error.message` colocava "Failed to fetch" na frente de quem usa o site.
 * A falha continua observável: `CatalogError` emite `load_failed`.
 */
export function errorMessage(error: unknown): string {
  const bruto = error instanceof Error ? error.message : '';
  // Sem rede a pessoa precisa agir na conexão; nos demais casos, só tentar de novo.
  if (/failed to fetch|networkerror|network request failed|load failed|conexão|connection/i.test(bruto)) {
    return 'A conexão caiu no meio do caminho. Confira sua internet e tente de novo.';
  }
  return 'Não conseguimos carregar o catálogo agora. Tente de novo em instantes.';
}

// E-126: últimos resultados por chave de consulta. Voltar da ficha para o
// catálogo mostra a lista guardada na hora (a rolagem tem onde se restaurar)
// e revalida em segundo plano. Limitado para não crescer com a navegação.
const CATALOG_CACHE_LIMIT = 30;
const catalogCache = new Map<string, CatalogResult>();

/** E-126: leitura do cache pelo catalogo continuo do celular. */
export function peekCatalog(queryKey: string): CatalogResult | undefined {
  return catalogCache.get(queryKey);
}

export function rememberCatalog(queryKey: string, data: CatalogResult) {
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
        // A curadoria da lista continua (Z-291) so mexe em busca textual com
        // pagina cheia; sem termo o resultado ja vem na ordem da API.
        const ranked = query.search?.trim() && data.products.every((item) => item.materials)
          ? { ...data, products: rankCatalogProducts(data.products, { query: query.search }) }
          : data;
        // O cache guarda a resposta da API como veio; a curadoria e so de exibicao.
        rememberCatalog(queryKey, ranked);
        setState({ data: ranked, loading: false, error: null, queryKey });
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
