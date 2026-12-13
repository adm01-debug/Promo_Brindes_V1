import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CatalogProduct } from '../types';
import type { CatalogQuery, CatalogResult } from './catalog';

const fetchCatalog = vi.fn<(query: CatalogQuery, signal?: AbortSignal) => Promise<CatalogResult>>();
vi.mock('./catalog', () => ({
  fetchCatalog: (query: CatalogQuery, signal?: AbortSignal) => fetchCatalog(query, signal),
  fetchCategories: vi.fn(),
  fetchAllCategories: vi.fn(),
  fetchProduct: vi.fn(),
}));

const { useCatalogInfinite } = await import('./catalogInfinite');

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
  afterEach(() => { fetchCatalog.mockReset(); });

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