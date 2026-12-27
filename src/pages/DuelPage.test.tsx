import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CatalogProduct } from '../types';

const pair = vi.hoisted(() => [] as CatalogProduct[]);

vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../context/quoteCart', () => ({ useQuoteCart: () => ({ addProduct: vi.fn() }) }));
vi.mock('../lib/catalogComparison', () => ({ loadCatalogComparison: () => pair, saveCatalogComparison: vi.fn() }));
vi.mock('../lib/productContent', () => ({ loadProductContent: async () => null }));
vi.mock('../lib/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/analytics')>()),
  trackFunnelEvent: vi.fn(),
}));

import DuelPage from './DuelPage';

function product(overrides: Partial<CatalogProduct>): CatalogProduct {
  return {
    id: 'p1', name: 'Copo', sku: 'SKU-1', slug: 'copo', description: '', shortDescription: '',
    imageUrl: '/x.svg', images: [], categoryId: null, mainCategoryId: null, brand: null, minQuantity: 50,
    isNew: false, isFeatured: false, isBestseller: true, isKit: false, allowsPersonalization: true,
    hasCommercialPackaging: false, engravingType: null, engravingDescription: null, packagingInfo: null,
    leadTimeDays: null, colors: [], materials: ['Plástico'], dimensions: {}, ...overrides,
  };
}

const row = (label: string) => within(screen.getByRole('row', { name: new RegExp(`^${label}`) })).getAllByRole('cell').map((cell) => cell.textContent);

describe('tabela do duelo', () => {
  beforeEach(() => {
    const color = { name: 'Azul', hex: '#00f' } as unknown as CatalogProduct['colors'][number];
    pair.splice(0, pair.length, product({ colors: [color, color] }), product({ id: 'p2', name: 'Garrafa', slug: 'garrafa', minQuantity: 40, isBestseller: false }));
  });
  afterEach(cleanup);

  it('mostra os valores publicados, não os pontos do cálculo', () => {
    render(<MemoryRouter><DuelPage /></MemoryRouter>);
    expect(row('Quantidade mínima')).toEqual(['50 un.', '40 un.']);
    expect(row('Personalização')).toEqual(['Publicada', 'Publicada']);
    expect(row('Técnica de gravação')).toEqual(['Não publicada', 'Não publicada']);
    expect(row('Mais pedidos')).toEqual(['Sim', 'Não']);
    expect(row('Cores publicadas')).toEqual(['2', 'A confirmar']);
    expect(row('Materiais publicados')).toEqual(['1', '1']);
  });

  it('sem mínimo publicado, o cartão diz o mesmo que a tabela', () => {
    pair.splice(0, 1, product({ minQuantity: 1 }));
    render(<MemoryRouter><DuelPage /></MemoryRouter>);
    expect(screen.getByText(/quantidade a confirmar/i)).toBeInTheDocument();
    expect(screen.queryByText(/mín\. 1 un\./)).toBeNull();
  });
});
