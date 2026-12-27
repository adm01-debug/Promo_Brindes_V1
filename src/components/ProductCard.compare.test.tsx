import type { ComponentProps } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CatalogProduct } from '../types';
import { ProductCard } from './ProductCard';

vi.mock('../context/quoteCart', () => ({
  useQuoteCart: () => ({ addProduct: vi.fn(), setDrawerOpen: vi.fn(), items: [] }),
}));

const produto = {
  id: '11111111-1111-4111-8111-111111111111', name: 'Mochila', slug: 'mochila', sku: 'MO-42',
  imageUrl: '/images/product-placeholder.svg', minQuantity: 50, colors: [], tags: [], category: 'Bolsas',
} as unknown as CatalogProduct;

const renderCard = (comparison: ComponentProps<typeof ProductCard>['comparison']) =>
  render(<MemoryRouter><ProductCard product={produto} comparison={comparison} /></MemoryRouter>);

afterEach(cleanup);

describe('limite de comparacao acessivel (CA 048)', () => {
  it('explica o quarto item em texto ligado ao botao, nao so no title', () => {
    renderCard({ selected: false, disabled: true, controlId: 'comparar-1', onToggle: vi.fn() });
    const botao = screen.getByRole('button', { name: /Comparar Mochila/ });
    // O title nao serve: nao aparece no teclado nem em botao desabilitado.
    expect(botao.getAttribute('title')).toBeNull();
    expect(botao.getAttribute('aria-describedby')).toBe('comparar-1-limit');
    expect(screen.getByText(/comporta at.? tr.s produtos/i)).toBeInTheDocument();
  });

  it('nao polui a descricao quando ainda ha vaga na comparacao', () => {
    renderCard({ selected: false, disabled: false, controlId: 'comparar-2', onToggle: vi.fn() });
    expect(screen.getByRole('button', { name: /Comparar Mochila/ }).getAttribute('aria-describedby')).toBeNull();
    expect(screen.queryByText(/comporta at.? tr.s produtos/i)).toBeNull();
  });

  it('apaga o botão quando o limite foi atingido, sem desabilitá-lo', () => {
    renderCard({ selected: false, disabled: true, controlId: 'comparar-3', onToggle: vi.fn() });
    const botao = screen.getByRole('button', { name: /Comparar Mochila/ });
    expect(botao).toHaveClass('is-limit');
    expect(botao).toBeEnabled();
  });
});
