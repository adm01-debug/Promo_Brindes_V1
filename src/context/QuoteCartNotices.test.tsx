import { act, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QuoteCartProvider } from './QuoteCartContext';
import { useQuoteCart } from './quoteCart';

const STORAGE_KEY = 'promo-brindes:quote-selection:v1';
let api: ReturnType<typeof useQuoteCart> | null = null;

function Probe() {
  const cart = useQuoteCart();
  useEffect(() => { api = cart; });
  return <p>{cart.canUndoRemoval ? 'aviso visível' : 'sem aviso'}</p>;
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
