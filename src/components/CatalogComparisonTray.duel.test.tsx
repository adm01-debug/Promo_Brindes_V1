import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CatalogProduct } from '../types';
import { CatalogComparisonTray } from './CatalogComparisonTray';

function product(overrides: Partial<CatalogProduct> = {}): CatalogProduct {
  return {
    id: 'p1', name: 'Caneca A', sku: 'SKU-1', slug: 'caneca-a', description: '', shortDescription: '',
    imageUrl: '/images/product-placeholder.svg', images: [], categoryId: null, mainCategoryId: null,
    brand: null, minQuantity: 50, isNew: false, isFeatured: false, isBestseller: false, isKit: false,
    allowsPersonalization: true, hasCommercialPackaging: false, engravingType: null,
    engravingDescription: null, packagingInfo: null, leadTimeDays: null, colors: [], materials: [],
    dimensions: {}, ...overrides,
  };
}

const renderTray = (comparison: CatalogProduct[]) => render(
  <MemoryRouter>
    <CatalogComparisonTray comparison={comparison} expanded notice="" onToggleExpanded={vi.fn()} onClear={vi.fn()} onRemove={vi.fn()} />
  </MemoryRouter>,
);

afterEach(cleanup);

describe('duelo de brindes no painel de comparação (Z-127)', () => {
  it('anuncia quem leva quando há duas referências', () => {
    renderTray([product(), product({ id: 'p2', name: 'Caneca B', slug: 'caneca-b', minQuantity: 900, allowsPersonalization: false })]);
    expect(screen.getByText(/Caneca A leva para a sua campanha/)).toBeInTheDocument();
    expect(screen.getByText(/tem personalização publicada no catálogo/)).toBeInTheDocument();
  });

  it('não anuncia duelo com uma referência só', () => {
    renderTray([product()]);
    expect(screen.queryByText(/leva para a sua campanha/)).toBeNull();
  });

  it('com duas referências abre a tela do duelo (Z-129)', () => {
    renderTray([product(), product({ id: 'p2', name: 'Caneca B', slug: 'caneca-b' })]);
    const link = screen.getByRole('link', { name: /Abrir o duelo lado a lado/ });
    expect(link).toHaveAttribute('href', '/duelo');
  });

  it('com três referências o duelo usa as duas primeiras e diz isso (Z-129)', () => {
    renderTray([product(), product({ id: 'p2', slug: 'b' }), product({ id: 'p3', slug: 'c' })]);
    expect(screen.getByRole('link', { name: /Abrir o duelo dos dois primeiros/ })).toHaveAttribute('href', '/duelo');
  });

  it('sem duelo possível não há entrada para a tela', () => {
    renderTray([product()]);
    expect(screen.queryByRole('link', { name: /Abrir o duelo/ })).toBeNull();
  });
});
