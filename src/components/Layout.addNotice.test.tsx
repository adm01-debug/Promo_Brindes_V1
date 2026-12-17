import { act, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../lib/hooks', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/hooks')>()),
  useCategories: () => ({ data: [], loading: false, error: null }),
}));

import { Layout } from './Layout';
import { QuoteCartProvider } from '../context/QuoteCartContext';
import { useQuoteCart } from '../context/quoteCart';
import type { CatalogProduct } from '../types';

// Z-250: a gaveta e o feed leem a sessao para saber o nome de quem esta aqui.
vi.mock('../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: null }) }));

let api: ReturnType<typeof useQuoteCart> | null = null;
function Probe() {
  const cart = useQuoteCart();
  useEffect(() => { api = cart; });
  return null;
}

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const product = (n: number) => ({
  id: id(n), slug: `produto-${n}`, name: `Caneca ${n}`, sku: `SKU-${n}`,
  imageUrl: '/images/product-placeholder.svg', minQuantity: 1,
} as unknown as CatalogProduct);

describe('Layout — confirmação nomeada de produto adicionado (N-031)', () => {
  afterEach(() => { window.localStorage.clear(); api = null; });

  it('mostra o nome e a contagem no aviso e anuncia ao leitor de tela', () => {
    render(<MemoryRouter><QuoteCartProvider><Layout><Probe /></Layout></QuoteCartProvider></MemoryRouter>);
    act(() => api!.addProduct(product(1)));
    act(() => api!.setDrawerOpen(false));
    act(() => api!.addProduct(product(2)));

    const aviso = screen.getByRole('region', { name: 'Produto adicionado' });
    expect(aviso).toHaveTextContent('Caneca 2 na seleção · 2');
    expect(screen.getAllByRole('status').some((node) => node.textContent === 'Caneca 2 na seleção.')).toBe(true);
  });
});
