// N-031: adicionar produto não abre o painel de seleção a cada clique. O painel
// interrompe só no primeiro item da seleção e no limite; nos demais casos o
// visitante recebe uma confirmação discreta (`lastAdded`) que o rodapé exibe.
import { act, render } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { QuoteCartProvider } from './QuoteCartContext';
import { useQuoteCart } from './quoteCart';
import type { CatalogProduct } from '../types';

const STORAGE_KEY = 'promo-brindes:quote-selection:v1';
let api: ReturnType<typeof useQuoteCart> | null = null;

function Probe() {
  const cart = useQuoteCart();
  useEffect(() => { api = cart; });
  return <p>{cart.itemCount} itens</p>;
}

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const product = (n: number) => ({
  id: id(n), slug: `produto-${n}`, name: `Produto ${n}`, sku: `SKU-${n}`,
  imageUrl: '/images/product-placeholder.svg', minQuantity: 1,
} as unknown as CatalogProduct);

describe('confirmação de produto adicionado (N-031)', () => {
  beforeEach(() => {
    window.localStorage.removeItem(STORAGE_KEY);
  });
  afterEach(() => { window.localStorage.removeItem(STORAGE_KEY); api = null; });

  it('abre o painel só no primeiro item e registra o aviso', () => {
    render(<QuoteCartProvider><Probe /></QuoteCartProvider>);
    act(() => api!.addProduct(product(1)));
    expect(api!.drawerOpen).toBe(true);
    expect(api!.lastAdded).toEqual({ name: 'Produto 1', count: 1 });
  });

  it('no segundo item não abre o painel, mas confirma o produto e a contagem', () => {
    render(<QuoteCartProvider><Probe /></QuoteCartProvider>);
    act(() => api!.addProduct(product(1)));
    act(() => api!.setDrawerOpen(false));
    act(() => api!.addProduct(product(2)));
    expect(api!.drawerOpen).toBe(false);
    expect(api!.lastAdded).toEqual({ name: 'Produto 2', count: 2 });
  });

  it('fechar a confirmação limpa o aviso', () => {
    render(<QuoteCartProvider><Probe /></QuoteCartProvider>);
    act(() => api!.addProduct(product(1)));
    act(() => api!.setDrawerOpen(false));
    act(() => api!.addProduct(product(2)));
    act(() => api!.dismissLastAdded());
    expect(api!.lastAdded).toBeNull();
  });

  it('seleção retomada do navegador conta como já iniciada: não reabre o painel', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ items: [{
      key: `${id(7)}::sem-cor`, productId: id(7), slug: 'produto-7', name: 'Produto 7', sku: 'SKU-7',
      imageUrl: '/images/product-placeholder.svg', minQuantity: 1, quantity: 10,
    }] }));
    render(<QuoteCartProvider><Probe /></QuoteCartProvider>);
    act(() => api!.addProduct(product(8)));
    expect(api!.drawerOpen).toBe(false);
    expect(api!.lastAdded).toEqual({ name: 'Produto 8', count: 2 });
  });
});
