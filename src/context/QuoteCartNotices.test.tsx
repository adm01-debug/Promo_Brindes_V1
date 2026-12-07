import { act, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QuoteCartProvider } from './QuoteCartContext';
import { useQuoteCart } from './quoteCart';
import type { CatalogProduct } from '../types';

const STORAGE_KEY = 'promo-brindes:quote-selection:v1';
let api: ReturnType<typeof useQuoteCart> | null = null;

function Probe() {
  const cart = useQuoteCart();
  useEffect(() => { api = cart; });
  return <p>{cart.canUndoRemoval ? 'aviso visível' : 'sem aviso'}</p>;
}

function ClearProbe() {
  const cart = useQuoteCart();
  useEffect(() => { api = cart; });
  return <p>{cart.canUndoClear ? 'limpeza reversível' : 'sem limpeza pendente'}</p>;
}

describe('avisos de desfazer com pausa e piso de 10 s (N-039)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ items: [{
      key: '11111111-1111-4111-8111-111111111111::sem-cor', productId: '11111111-1111-4111-8111-111111111111',
      slug: 'mochila', name: 'Mochila', sku: 'MO-42', imageUrl: '/images/product-placeholder.svg', minQuantity: 50, quantity: 100,
    }] }));
    render(<QuoteCartProvider><Probe /></QuoteCartProvider>);
    act(() => api!.removeItem('11111111-1111-4111-8111-111111111111::sem-cor'));
  });
  afterEach(() => { vi.useRealTimers(); window.localStorage.removeItem(STORAGE_KEY); api = null; });

  it('fica pelo menos 10 s (antes eram 8)', () => {
    act(() => { vi.advanceTimersByTime(9_000); });
    expect(screen.getByText('aviso visível')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(1_100); });
    expect(screen.getByText('sem aviso')).toBeInTheDocument();
  });

  it('não expira enquanto pausado e recomeça a contagem ao sair', () => {
    act(() => { vi.advanceTimersByTime(5_000); api!.setNoticesPaused(true); });
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(screen.getByText('aviso visível')).toBeInTheDocument();
    act(() => api!.setNoticesPaused(false));
    act(() => { vi.advanceTimersByTime(9_900); });
    expect(screen.getByText('aviso visível')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(200); });
    expect(screen.getByText('sem aviso')).toBeInTheDocument();
  });
});

describe('aviso da limpeza total (N-129)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ items: [{
      key: '11111111-1111-4111-8111-111111111111::sem-cor', productId: '11111111-1111-4111-8111-111111111111',
      slug: 'mochila', name: 'Mochila', sku: 'MO-42', imageUrl: '/images/product-placeholder.svg', minQuantity: 50, quantity: 100,
    }] }));
    render(<QuoteCartProvider><ClearProbe /></QuoteCartProvider>);
    act(() => api!.clear());
  });
  afterEach(() => { vi.useRealTimers(); window.localStorage.removeItem(STORAGE_KEY); api = null; });

  it('continua disponível para desfazer depois de qualquer espera', () => {
    act(() => { vi.advanceTimersByTime(120_000); });
    expect(screen.getByText('limpeza reversível')).toBeInTheDocument();
  });

  it('desaparece só quando a pessoa fecha ou desfaz', () => {
    act(() => { vi.advanceTimersByTime(120_000); api!.dismissLastClear(); });
    expect(screen.getByText('sem limpeza pendente')).toBeInTheDocument();
  });
});

describe('pausa dos avisos quando o aviso some sob o ponteiro', () => {
  const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const item = (n: number) => ({
    key: `${id(n)}::sem-cor`, productId: id(n), slug: `produto-${n}`, name: `Produto ${n}`, sku: `SKU-${n}`,
    imageUrl: '/images/product-placeholder.svg', minQuantity: 1, quantity: 10,
  });
  const extraProduct = { id: id(99), slug: 'produto-99', name: 'Produto 99', sku: 'SKU-99', imageUrl: '/images/product-placeholder.svg', minQuantity: 1 } as unknown as CatalogProduct;

  function LimitProbe() {
    const cart = useQuoteCart();
    useEffect(() => { api = cart; });
    return <p>{cart.selectionLimitReached ? 'limite visível' : 'sem limite'} · {cart.canUndoRemoval ? 'aviso visível' : 'sem aviso'}</p>;
  }

  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ items: Array.from({ length: 50 }, (_, n) => item(n + 1)) }));
    render(<QuoteCartProvider><LimitProbe /></QuoteCartProvider>);
    // Seleção no limite: tentar incluir mais um abre o aviso de limite.
    act(() => api!.addProduct(extraProduct));
    act(() => api!.removeItem(item(1).key));
    // Ponteiro entra no aviso "Produto removido".
    act(() => api!.setNoticesPaused(true));
  });
  afterEach(() => { vi.useRealTimers(); window.localStorage.removeItem(STORAGE_KEY); api = null; });

  it('"Desfazer" desmonta o aviso sem onMouseLeave e não deixa o limite nem os próximos avisos presos', () => {
    act(() => api!.restoreLastRemoval());
    expect(screen.getByText('limite visível · sem aviso')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(10_100); });
    expect(screen.getByText('sem limite · sem aviso')).toBeInTheDocument();

    act(() => api!.removeItem(item(2).key));
    expect(screen.getByText('sem limite · aviso visível')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(10_100); });
    expect(screen.getByText('sem limite · sem aviso')).toBeInTheDocument();
  });

  it('fechar no X com o ponteiro no aviso também libera a pausa', () => {
    act(() => api!.dismissLastRemoval());
    act(() => { vi.advanceTimersByTime(10_100); });
    expect(screen.getByText('sem limite · sem aviso')).toBeInTheDocument();
  });
});
