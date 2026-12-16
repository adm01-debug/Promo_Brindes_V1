import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../context/quoteCart', () => ({
  useQuoteCart: () => ({
    items: [], addKit: vi.fn(), setDrawerOpen: vi.fn(), setSelectionTitle: vi.fn(), replaceItems: vi.fn(),
  }),
}));
vi.mock('../lib/analytics', () => ({ trackFunnelEvent: vi.fn() }));
// Z-248: o resumo oferece "Guardar na conta"; sem sessao o botao vira link de login.
vi.mock('../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: null }) }));

// E-089: a busca entregava 12 resultados e escondia o resto da lista.
const produtos = Array.from({ length: 30 }, (_, index) => ({
  id: `p${index + 1}`, slug: `kit-${index + 1}`, name: `Produto ${index + 1}`, sku: `KT-${index + 1}`,
  imageUrl: '/x.svg', minQuantity: 10, category: 'mochila', priceFrom: null, tags: [], colors: [], personalizable: false,
}));

vi.mock('../lib/hooks', () => ({
  useCatalog: (query: { pageSize?: number } = {}) => {
    const pageSize = query.pageSize ?? 12;
    return {
      data: { products: produtos.slice(0, pageSize), total: produtos.length, page: 1, pageSize },
      loading: false, error: null, stale: false,
    };
  },
}));

import KitBuilderPage from './KitBuilderPage';

afterEach(cleanup);

describe('busca do kit informa o total e carrega mais (E-089)', () => {
  it('mostra quantas referências existem e entrega a segunda página ao clicar', async () => {
    render(<MemoryRouter initialEntries={['/kit']}><KitBuilderPage /></MemoryRouter>);
    await waitFor(() => expect(document.querySelectorAll('.kit-product-grid button').length).toBe(12));
    expect(screen.getByText('Mostrando 12 de 30 referências')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Carregar mais/ }));

    await waitFor(() => expect(document.querySelectorAll('.kit-product-grid button').length).toBe(24));
    expect(screen.getByText('Mostrando 24 de 30 referências')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Carregar mais/ }));

    await waitFor(() => expect(document.querySelectorAll('.kit-product-grid button').length).toBe(30));
    expect(screen.getByText('Mostrando 30 de 30 referências')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Carregar mais/ })).toBeNull();
  });
});
