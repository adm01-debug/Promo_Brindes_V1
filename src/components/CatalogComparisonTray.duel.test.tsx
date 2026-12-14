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
});
