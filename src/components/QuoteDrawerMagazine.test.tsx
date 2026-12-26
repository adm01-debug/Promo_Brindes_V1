import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const createPersistentSharedSelectionMock = vi.hoisted(() => vi.fn(async () => ({
  token: 'tk223344556677',
  expiresAt: null,
  url: 'https://www.promobrindes.com.br/selecoes/compartilhada?s=tk223344556677',
})));

vi.mock('../lib/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/analytics')>()),
  trackFunnelEvent: vi.fn(),
}));
vi.mock('../lib/siteFeatureFlags', () => ({
  persistentSharedSelectionsEnabled: true,
  quoteDecisionGroupsEnabled: true,
}));
vi.mock('../lib/sharedSelection', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/sharedSelection')>()),
  createPersistentSharedSelection: createPersistentSharedSelectionMock,
  managedSharedSelectionTokens: () => [],
}));

import { QuoteDrawer } from './QuoteDrawer';
import { QuoteCartProvider } from '../context/QuoteCartContext';
import { useQuoteCart } from '../context/quoteCart';

// Z-250: a gaveta e o feed leem a sessao para saber o nome de quem esta aqui.
vi.mock('../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: null }) }));

const STORAGE_KEY = 'promo-brindes:quote-selection:v1';

function DrawerHarness() {
  const cart = useQuoteCart();
  useEffect(() => { cart.setDrawerOpen(true); }, [cart]);
  return <QuoteDrawer />;
}

function PathProbe() {
  const location = useLocation();
  return <output data-testid="url">{`${location.pathname}${location.search}`}</output>;
}

describe('QuoteDrawer — Ver como revista (Z-193)', () => {
  beforeEach(() => {
    createPersistentSharedSelectionMock.mockClear();
    window.localStorage.clear();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ items: [{
      key: '11111111-1111-4111-8111-111111111111::sem-cor',
      productId: '11111111-1111-4111-8111-111111111111', slug: 'mochila', name: 'Mochila', sku: 'MO-42',
      imageUrl: '/images/product-placeholder.svg', minQuantity: 50, quantity: 100,
    }] }));
  });

  afterEach(() => window.localStorage.removeItem(STORAGE_KEY));

  it('abre a previa dos modelos ao clicar em Ver como revista', () => {
    render(<MemoryRouter><QuoteCartProvider><DrawerHarness /></QuoteCartProvider></MemoryRouter>);

    fireEvent.click(screen.getByRole('button', { name: 'Ver como revista' }));

    expect(screen.getByRole('group', { name: 'Modelos da revista' })).toBeVisible();
    expect(screen.getAllByRole('button', { name: /^Modelo / })).toHaveLength(4);
    expect(screen.getByRole('button', { name: 'Abrir revista' })).toBeEnabled();
    // O rotulo vem de um literal JS: entidade HTML ali sairia crua na tela.
    expect(screen.getByRole('button', { name: 'Ocultar prévia da revista' })).toBeVisible();
  });

  it('guarda o modelo escolhido antes de abrir', () => {
    render(<MemoryRouter><QuoteCartProvider><DrawerHarness /></QuoteCartProvider></MemoryRouter>);

    fireEvent.click(screen.getByRole('button', { name: 'Ver como revista' }));
    fireEvent.click(screen.getByRole('button', { name: 'Modelo Conjunto de presentes' }));

    expect(window.localStorage.getItem('promo-brindes:magazine-model:v1')).toBe('conjunto');
  });

  it('cria o link persistente e abre o leitor no modelo escolhido', async () => {
    render(<MemoryRouter><QuoteCartProvider><DrawerHarness /><PathProbe /></QuoteCartProvider></MemoryRouter>);

    fireEvent.click(screen.getByRole('button', { name: 'Ver como revista' }));
    fireEvent.click(screen.getByRole('button', { name: 'Modelo Grade de catálogo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Abrir revista' }));

    await waitFor(() => {
      expect(screen.getByTestId('url')).toHaveTextContent('/revista/tk223344556677?modelo=grade');
    });
    expect(createPersistentSharedSelectionMock).toHaveBeenCalledTimes(1);
  });
});
