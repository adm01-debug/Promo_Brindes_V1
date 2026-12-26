import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CampaignBrief, CatalogProduct } from '../types';

const cartState = vi.hoisted(() => ({ campaign: undefined as CampaignBrief | undefined }));

vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../context/quoteCart', () => ({
  useQuoteCart: () => ({ items: [], campaign: cartState.campaign, addProduct: vi.fn(), removeItem: vi.fn(), setItemReason: vi.fn(), setDrawerOpen: vi.fn() }),
}));
vi.mock('../lib/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/analytics')>()),
  trackFunnelEvent: vi.fn(),
}));

function product(id: string, name: string): CatalogProduct {
  return {
    id, name, sku: id, slug: id, description: '', shortDescription: '', imageUrl: '/x.svg', images: [],
    categoryId: null, mainCategoryId: null, brand: null, minQuantity: 50, isNew: false, isFeatured: false,
    isBestseller: false, isKit: false, allowsPersonalization: false, hasCommercialPackaging: false,
    engravingType: null, engravingDescription: null, packagingInfo: null, leadTimeDays: null,
    colors: [], materials: [], dimensions: {},
  };
}

// Curadoria com cartas; o filtro da campanha devolve só uma.
const curated = vi.hoisted(() => [] as CatalogProduct[]);
vi.mock('../lib/hooks', () => ({
  useAllCategories: () => ({ data: [], loading: false, error: null }),
  useCatalog: (query: { skus?: unknown }, _key: number, enabled: boolean) => {
    const products = !enabled ? [] : query.skus ? curated : curated.slice(0, 1);
    return { data: { products, total: products.length, page: 1, pageSize: 40 }, loading: false, error: null, stale: false };
  },
}));

import SwipePage from './SwipePage';

const renderPage = () => render(<MemoryRouter initialEntries={['/escolher']}><SwipePage /></MemoryRouter>);

describe('modo escolha', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    cartState.campaign = undefined;
    curated.splice(0, curated.length, product('p1', 'Sacola ecológica'), product('p2', 'Caneca'), product('p3', 'Caderno'));
  });
  afterEach(cleanup);

  it('sem campanha não fala em filtro de campanha', () => {
    renderPage();
    expect(screen.getByRole('region', { name: 'Pilha de cartas' })).toBeInTheDocument();
    expect(screen.queryByText(/filtro da campanha/i)).toBeNull();
  });

  it('com campanha de poucos resultados avisa que o baralho foi completado', () => {
    cartState.campaign = { source: 'finder', mood: 'tech' };
    renderPage();
    expect(screen.getByText(/filtro da campanha/i)).toBeInTheDocument();
  });

  it('guardar e descartar anunciam sem errar a concordância com o nome do produto', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: /Guardar/ }));
    expect(screen.getByText('Item salvo na seleção: Sacola ecológica.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }));
    expect(screen.getByText('Item descartado: Caneca.')).toBeInTheDocument();
  });
});
