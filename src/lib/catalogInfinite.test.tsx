import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CatalogProduct } from '../types';
import type { CatalogQuery, CatalogResult } from './catalog';

const fetchCatalog = vi.fn<(query: CatalogQuery, signal?: AbortSignal) => Promise<CatalogResult>>();
vi.mock('./catalog', () => ({
  fetchCatalog: (query: CatalogQuery, signal?: AbortSignal) => fetchCatalog(query, signal),
  fetchCategories: vi.fn(),
  fetchAllCategories: vi.fn(),
  fetchProduct: vi.fn(),
}));

const completeSearchIntent = vi.fn<(query: string) => Promise<{ groups: string[][]; inScope: boolean; source: string; rejected: string[] }>>();
vi.mock('./searchIntentClient', () => ({
  completeSearchIntent: (query: string) => completeSearchIntent(query),
}));

const { useCatalogInfinite } = await import('./catalogInfinite');
const { clearCatalogCache } = await import('./hooks');

// O cache E-126 e do modulo: um teste nao pode herdar a lista do anterior.
beforeEach(() => clearCatalogCache());

function produtos(prefix: string, count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: `${prefix}${index + 1}`,
    name: `${prefix} ${index + 1}`,
    sku: `${prefix}${index + 1}`,
    slug: `${prefix}-${index + 1}`,
    description: '',
    shortDescription: '',
    imageUrl: '',
    images: [],
    categoryId: 'categoria-a',
    mainCategoryId: 'categoria-a',
    brand: null,
    minQuantity: 100,
    isNew: false,
    isFeatured: false,
    isBestseller: false,
    isKit: false,
    allowsPersonalization: false,
    hasCommercialPackaging: false,
    engravingType: null,
    engravingDescription: null,
    packagingInfo: null,
    leadTimeDays: null,
    colors: [],
    materials: ['Metal'],
    dimensions: {},
  }));
}

function pagina(page: number, items: CatalogProduct[], total: number): CatalogResult {
  return { products: items, total, page, pageSize: 12 };
}

describe('Z-061: useCatalogInfinite', () => {
  afterEach(() => { fetchCatalog.mockReset(); completeSearchIntent.mockReset(); });

  it('Z-291: busca sem resultado pede a intencao uma unica vez e mostra o que ela achou', async () => {
    fetchCatalog
      .mockResolvedValueOnce(pagina(1, [], 0))
      .mockResolvedValueOnce(pagina(1, produtos('n', 1), 1));
    completeSearchIntent.mockResolvedValue({ groups: [['powerbank'], ['carregador']], inScope: true, source: 'assisted', rejected: [] });

    const { result } = renderHook(() => useCatalogInfinite({ search: 'aquele que carrega o celular' }));
    await waitFor(() => expect(result.current.products).toHaveLength(1));

    expect(completeSearchIntent).toHaveBeenCalledTimes(1);
    expect(completeSearchIntent).toHaveBeenCalledWith('aquele que carrega o celular');
    expect(fetchCatalog.mock.calls[1]?.[0]).toMatchObject({ search: 'powerbank carregador', page: 1 });
    expect(result.current.total).toBe(1);
  });

  it('Z-291: intencao do dicionario nao dispara uma segunda consulta', async () => {
    fetchCatalog.mockResolvedValueOnce(pagina(1, [], 0));
    completeSearchIntent.mockResolvedValue({ groups: [], inScope: true, source: 'dictionary', rejected: [] });

    const { result } = renderHook(() => useCatalogInfinite({ search: 'aquele que carrega o celular' }));
    await waitFor(() => expect(completeSearchIntent).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(fetchCatalog).toHaveBeenCalledTimes(1);
    expect(result.current.products).toHaveLength(0);
  });

  it('carrega 12 no primeiro recorte e anexa o próximo sem repetir item', async () => {
    fetchCatalog
      .mockResolvedValueOnce(pagina(1, produtos('p', 12), 14))
      .mockResolvedValueOnce(pagina(2, [produtos('p', 12)[11]!, ...produtos('q', 2)], 14));

    const { result } = renderHook(() => useCatalogInfinite({ pageSize: 12 }));
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(fetchCatalog.mock.calls[0]?.[0]).toMatchObject({ pageSize: 12, page: 1 });
    expect(result.current.products).toHaveLength(12);
    expect(result.current.hasMore).toBe(true);

    act(() => result.current.fetchNext());
    await waitFor(() => expect(result.current.loadingMore).toBe(false));
    await waitFor(() => expect(result.current.products).toHaveLength(14));

    expect(fetchCatalog.mock.calls[1]?.[0]).toMatchObject({ pageSize: 12, page: 2 });
    // A página 2 repetiu o 12º item; ele não entra duas vezes.
    expect(result.current.products.map((item) => item.id).slice(11)).toEqual(['p12', 'q1', 'q2']);
    expect(result.current.hasMore).toBe(false);
  });

  it('o primeiro render já se declara carregando e o estado não herda o recorte anterior', async () => {
    // Regressão Z-061: começando em loading:false a tela pintava "0 produtos" e o
    // funil registrava catalog_result_viewed antes da primeira resposta.
    let liberar = () => {};
    fetchCatalog.mockImplementationOnce(() => new Promise((resolve) => {
      liberar = () => resolve(pagina(1, produtos('p', 12), 24));
    }));
    const { result } = renderHook(() => useCatalogInfinite({ pageSize: 12 }));
    expect(result.current.loading).toBe(true);
    expect(result.current.products).toHaveLength(0);
    // Nada carregado ainda: a tela mostra o esqueleto. `stale` so vale para uma
    // lista de outro recorte (igual ao useCatalog); o funil depende de `loading`,
    // que ja nasce verdadeiro, por isso o evento nao sai com total 0.
    expect(result.current.stale).toBe(false);
    liberar();
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.products).toHaveLength(12);
  });

  it('troca de recorte marca o estado anterior como desatualizado até a resposta nova', async () => {
    let liberarNova = () => {};
    fetchCatalog
      .mockResolvedValueOnce(pagina(1, produtos('p', 3), 3))
      .mockImplementationOnce(() => new Promise((resolve) => {
        liberarNova = () => resolve(pagina(1, produtos('q', 2), 2));
      }));
    const { result, rerender } = renderHook(({ search }) => useCatalogInfinite({ search, pageSize: 12 }), {
      initialProps: { search: 'caneca' as string },
    });
    await waitFor(() => expect(result.current.loading).toBe(false));
    rerender({ search: 'garrafa' });
    // Enquanto a primeira pagina do recorte novo nao chega, a lista em tela e a
    // anterior e por isso conta como desatualizada.
    await waitFor(() => expect(fetchCatalog).toHaveBeenCalledTimes(2));
    expect(result.current.stale).toBe(true);
    expect(result.current.products.map((item) => item.id)).toEqual(['p1', 'p2', 'p3']);
    liberarNova();
    await waitFor(() => expect(result.current.stale).toBe(false));
    expect(result.current.products.map((item) => item.id)).toEqual(['q1', 'q2']);
  });

  it('pede o próximo recorte a quatro itens do fim e não dispara duas vezes', async () => {
    fetchCatalog
      .mockResolvedValueOnce(pagina(1, produtos('p', 12), 24))
      .mockResolvedValueOnce(pagina(2, produtos('q', 12), 24));

    const { result } = renderHook(() => useCatalogInfinite({ pageSize: 12 }));
    await waitFor(() => expect(result.current.loading).toBe(false));

    act(() => result.current.onItemVisible(5));
    expect(fetchCatalog).toHaveBeenCalledTimes(1);

    act(() => result.current.onItemVisible(8));
    act(() => result.current.onItemVisible(9));
    await waitFor(() => expect(result.current.products).toHaveLength(24));
    expect(fetchCatalog).toHaveBeenCalledTimes(2);
  });

  it('expõe a posição estável do último item carregado', async () => {
    fetchCatalog.mockResolvedValueOnce(pagina(1, produtos('p', 3), 3));
    const { result } = renderHook(() => useCatalogInfinite({ search: 'caneca', pageSize: 12 }));
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.cursor?.id).toBe('p3');
    expect(typeof result.current.cursor?.score).toBe('number');
  });
});