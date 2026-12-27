import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_QUOTE_ITEMS } from '../lib/quoteItems';
import type { CampaignBrief, CatalogProduct } from '../types';

const cartState = vi.hoisted(() => ({
  campaign: undefined as CampaignBrief | undefined,
  items: [] as Array<{ key: string; productId: string; motivo?: string }>,
}));

vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../context/quoteCart', () => ({
  useQuoteCart: () => ({
    items: cartState.items,
    campaign: cartState.campaign,
    // Como o contexto: no limite da seleção não entra item novo.
    addProduct: (added: { id: string }) => { if (cartState.items.length < MAX_QUOTE_ITEMS) cartState.items = [...cartState.items, { key: `${added.id}::sem-cor`, productId: added.id }]; },
    removeItem: vi.fn(),
    // Como o reducer: só grava na chave exata.
    setItemReason: (key: string, motivo?: string) => { cartState.items = cartState.items.map((item) => (item.key === key ? { ...item, motivo } : item)); },
    setDrawerOpen: vi.fn(),
  }),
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

const page = () => <MemoryRouter initialEntries={['/escolher']}><SwipePage /></MemoryRouter>;
const renderPage = () => render(page());

describe('modo escolha', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    cartState.campaign = undefined;
    cartState.items = [];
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

  it('Z-114: a última carta guardada ainda pergunta o motivo, e recomeçar fecha a pergunta', async () => {
    curated.splice(1);
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: /Guardar/ }));
    expect(screen.getByRole('button', { name: 'Recomeçar o baralho' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Útil no dia a dia' }));
    expect(cartState.items[0]?.motivo).toBe('Útil no dia a dia');

    await userEvent.click(screen.getByRole('button', { name: 'Recomeçar o baralho' }));
    await userEvent.click(screen.getByRole('button', { name: /Guardar/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Recomeçar o baralho' }));
    expect(screen.queryByText('Por que Sacola ecológica?')).toBeNull();
  });

  it('Z-114: item que já estava na seleção com cor recebe o motivo na própria chave', async () => {
    cartState.items = [{ key: 'p1::azul', productId: 'p1' }];
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: /Guardar/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Bonito de dar' }));
    expect(cartState.items).toEqual([{ key: 'p1::azul', productId: 'p1', motivo: 'Bonito de dar' }]);
  });

  it('Z-114: o texto digitado para um item não passa para o seguinte', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: /Guardar/ }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Ou escreva com suas palavras' }), 'para a sacola');
    await userEvent.click(screen.getByRole('button', { name: /Guardar/ }));
    expect(screen.getByRole('textbox', { name: 'Ou escreva com suas palavras' })).toHaveValue('');
  });

  it('Z-114: "Remover motivo" apaga o motivo gravado; "Agora não" só fecha', async () => {
    cartState.items = [{ key: 'p1::azul', productId: 'p1', motivo: 'Bonito de dar' }];
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: /Guardar/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Remover motivo' }));
    expect(cartState.items[0]?.motivo).toBeUndefined();
    expect(screen.queryByText('Por que Sacola ecológica?')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: /Guardar/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Agora não' }));
    expect(screen.queryByText('Por que Caneca?')).toBeNull();
    expect(cartState.items.map((item) => item.motivo)).toEqual([undefined, undefined]);
  });

  it('com a seleção no limite, guardar avisa o limite e a carta continua na pilha', async () => {
    cartState.items = Array.from({ length: MAX_QUOTE_ITEMS }, (_, index) => ({ key: `x${index}::sem-cor`, productId: `x${index}` }));
    const view = renderPage();
    await userEvent.click(screen.getByRole('button', { name: /Guardar/ }));
    expect(screen.getByText(`Sua seleção chegou ao limite de ${MAX_QUOTE_ITEMS} produtos. Remova uma referência para incluir outra.`)).toBeInTheDocument();
    expect(screen.queryByText(/Item salvo/)).toBeNull();
    expect(screen.queryByText(/na seleção$/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Desfazer a última carta' })).toBeNull();

    // Aberta a vaga, a mesma carta entra.
    cartState.items = cartState.items.slice(1);
    view.rerender(page());
    await userEvent.click(screen.getByRole('button', { name: /Guardar/ }));
    expect(screen.getByText('Item salvo na seleção: Sacola ecológica.')).toBeInTheDocument();
  });
});
