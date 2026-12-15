import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SharedSelectionPage from './SharedSelectionPage';
import { QuoteCartProvider } from '../context/QuoteCartContext';

const mocks = vi.hoisted(() => ({ track: vi.fn(), fetchProductsByIds: vi.fn(), fetchPersistent: vi.fn() }));

vi.mock('../lib/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/analytics')>()),
  trackFunnelEvent: mocks.track,
}));
vi.mock('../lib/catalog', () => ({ fetchProductsByIds: mocks.fetchProductsByIds }));
vi.mock('../lib/siteFeatureFlags', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/siteFeatureFlags')>()),
  persistentSharedSelectionsEnabled: true,
}));
vi.mock('../lib/sharedSelection', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/sharedSelection')>()),
  fetchPersistentSharedSelection: mocks.fetchPersistent,
}));

const persistentToken = '11111111-1111-4111-8111-111111111111';

const product = {
  id: '11111111-1111-4111-8111-111111111111', name: 'Mochila', sku: 'MO-42', slug: 'mochila',
  description: '', shortDescription: '', imageUrl: '/m.webp', images: [], categoryId: null, mainCategoryId: null,
  brand: null, minQuantity: 50, isNew: false, isFeatured: false, isBestseller: false, isKit: false,
  allowsPersonalization: false, hasCommercialPackaging: false, engravingType: null, engravingDescription: null, packagingInfo: null, leadTimeDays: null,
  colors: [{ name: 'Azul', hex: '#00f', variantId: 'var-1' }],
  materials: [], dimensions: {},
};

// payload v2: {"v":2,"i":[{"id":"...","c":"Azul","q":100}]}
const token = btoa(JSON.stringify({
  v: 2,
  i: [{ id: '11111111-1111-4111-8111-111111111111', c: 'Azul', q: 100 }],
})).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

describe('SharedSelectionPage telemetria', () => {
  beforeEach(() => {
    mocks.track.mockClear();
    mocks.fetchProductsByIds.mockReset();
    mocks.fetchPersistent.mockReset();
  });
  afterEach(() => vi.clearAllMocks());

  it('registra a abertura do link compartilhado com a contagem de itens', async () => {
    mocks.fetchProductsByIds.mockResolvedValue([product]);
    render(<MemoryRouter initialEntries={[`/selecao?s=${token}`]}><QuoteCartProvider><SharedSelectionPage /></QuoteCartProvider></MemoryRouter>);
    await waitFor(() => expect(mocks.track).toHaveBeenCalledWith('shared_selection_opened', { item_count: 1, persistent: false }));
    expect(mocks.track).toHaveBeenCalledTimes(1);
  });

  it('nao registra a abertura quando a consulta falha', async () => {
    mocks.fetchProductsByIds.mockRejectedValue(new Error('offline'));
    render(<MemoryRouter initialEntries={[`/selecao?s=${token}`]}><QuoteCartProvider><SharedSelectionPage /></QuoteCartProvider></MemoryRouter>);
    // Espera o estado de erro renderizado: esperar só a chamada ao catálogo deixaria
    // uma regressão que emitisse o evento ao tratar a rejeição passar despercebida.
    expect(await screen.findByText('Não foi possível consultar esta seleção agora.')).toBeInTheDocument();
    expect(mocks.track).not.toHaveBeenCalledWith('shared_selection_opened', expect.anything());
  });

  // UX57: expirar ou revogar é estado final; repetir a consulta nunca resolve.
  it('link expirado oferece o catálogo, sem repetir e sem copiar', async () => {
    mocks.fetchPersistent.mockResolvedValue(null);
    render(<MemoryRouter initialEntries={[`/selecao?s=${persistentToken}`]}><QuoteCartProvider><SharedSelectionPage /></QuoteCartProvider></MemoryRouter>);
    expect(await screen.findByText('Este link expirou ou foi revogado.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tentar novamente' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Copiar link/ })).toBeNull();
    expect(screen.getByRole('link', { name: 'Ver o catálogo' })).toHaveAttribute('href', '/catalogo');
  });

  // Z-176b: o aviso diz de quando e o instantaneo, para ninguem achar que o link se atualiza.
  it('avisa de quando e o instantaneo do link', async () => {
    mocks.fetchPersistent.mockResolvedValue({
      items: [{ id: product.id, q: 25 }],
      expiresAt: '2030-01-01T00:00:00.000Z',
      createdAt: '2026-09-11T15:30:00.000Z',
      branding: null,
    });
    mocks.fetchProductsByIds.mockResolvedValue([product]);
    render(<MemoryRouter initialEntries={[`/selecao?s=${persistentToken}`]}><QuoteCartProvider><SharedSelectionPage /></QuoteCartProvider></MemoryRouter>);
    expect(await screen.findByText(/Este link mostra a versão de 11\/09\/2026/)).toBeInTheDocument();
  });

  it('falha de consulta continua sendo erro transitório, com repetir', async () => {
    mocks.fetchPersistent.mockRejectedValue(new Error('offline'));
    render(<MemoryRouter initialEntries={[`/selecao?s=${persistentToken}`]}><QuoteCartProvider><SharedSelectionPage /></QuoteCartProvider></MemoryRouter>);
    expect(await screen.findByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ver o catálogo' })).toBeNull();
  });
});
