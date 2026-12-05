// PF-120: `first_selection_made` estava declarado no contrato de analytics
// (src/lib/analytics.ts), com faixa própria e teste de unidade, mas nenhum
// chamador de produção — o funil nunca recebeu o evento. Estas asserções
// cobrem o disparo e, principalmente, os dois casos em que ele NÃO pode sair.
import { act, render } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const trackMock = vi.hoisted(() => vi.fn());
vi.mock('../lib/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/analytics')>()),
  trackFunnelEvent: trackMock,
}));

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

function firstSelectionCalls() {
  return trackMock.mock.calls.filter(([name]) => name === 'first_selection_made');
}

describe('first_selection_made (PF-120)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    trackMock.mockClear();
    window.localStorage.removeItem(STORAGE_KEY);
  });
  afterEach(() => { vi.useRealTimers(); window.localStorage.removeItem(STORAGE_KEY); api = null; });

  it('sai na primeira seleção da visita, com a faixa do tempo decorrido', () => {
    render(<QuoteCartProvider><Probe /></QuoteCartProvider>);
    act(() => { vi.advanceTimersByTime(45_000); });
    act(() => api!.addProduct(product(1)));
    expect(firstSelectionCalls()).toEqual([['first_selection_made', { elapsed_band: 'ate-2min' }]]);
  });

  it('não repete na segunda seleção da mesma visita', () => {
    render(<QuoteCartProvider><Probe /></QuoteCartProvider>);
    act(() => api!.addProduct(product(1)));
    act(() => { vi.advanceTimersByTime(5 * 60_000); });
    act(() => api!.addProduct(product(2)));
    expect(firstSelectionCalls()).toEqual([['first_selection_made', { elapsed_band: 'ate-30s' }]]);
  });

  it('não sai quando o carrinho veio restaurado: a primeira seleção foi em outra visita', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ items: [{
      key: `${id(7)}::sem-cor`, productId: id(7), slug: 'produto-7', name: 'Produto 7', sku: 'SKU-7',
      imageUrl: '/images/product-placeholder.svg', minQuantity: 1, quantity: 10,
    }] }));
    render(<QuoteCartProvider><Probe /></QuoteCartProvider>);
    act(() => api!.addProduct(product(8)));
    expect(firstSelectionCalls()).toEqual([]);
  });
});
