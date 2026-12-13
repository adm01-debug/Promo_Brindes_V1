import { describe, expect, it } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useCatalogContinuity } from './useCatalogContinuity';
import type { CatalogProduct } from '../types';

function produto(id: string): CatalogProduct {
  return { id, name: `Produto ${id}` } as CatalogProduct;
}

describe('lista continua do catalogo (Z-060)', () => {
  it('empilha as paginas visitadas na ordem e sem repetir produto', () => {
    const { result, rerender } = renderHook(
      ({ page, products, loading }) => useCatalogContinuity({ queryKey: 'q=', page, products, loading }),
      { initialProps: { page: 1, products: [produto('a'), produto('b')], loading: false } },
    );
    expect(result.current.products.map((item) => item.id)).toEqual(['a', 'b']);

    rerender({ page: 2, products: [produto('c'), produto('d')], loading: true });
    // Enquanto a proxima pagina carrega, a lista nao pode encolher.
    expect(result.current.products.map((item) => item.id)).toEqual(['a', 'b']);

    rerender({ page: 2, products: [produto('b'), produto('d')], loading: false });
    expect(result.current.products.map((item) => item.id)).toEqual(['a', 'b', 'd']);
    expect(result.current.pageCount).toBe(2);
  });

  it('comeca lista nova quando o recorte muda (filtro, busca ou ordem)', () => {
    const { result, rerender } = renderHook(
      ({ queryKey, page, products }) => useCatalogContinuity({ queryKey, page, products, loading: false }),
      { initialProps: { queryKey: 'q=', page: 2, products: [produto('c')] } },
    );
    expect(result.current.products.map((item) => item.id)).toEqual(['c']);

    rerender({ queryKey: 'q=camiseta', page: 1, products: [produto('z')] });
    expect(result.current.products.map((item) => item.id)).toEqual(['z']);
    expect(result.current.pageCount).toBe(1);
  });

  it('voltar de pagina troca a posicao em vez de duplicar', () => {
    const { result, rerender } = renderHook(
      ({ page, products }) => useCatalogContinuity({ queryKey: 'q=', page, products, loading: false }),
      { initialProps: { page: 1, products: [produto('a')] } },
    );
    rerender({ page: 2, products: [produto('b')] });
    rerender({ page: 1, products: [produto('a')] });
    expect(result.current.products.map((item) => item.id)).toEqual(['a', 'b']);
    expect(result.current.pageCount).toBe(2);
  });
});
