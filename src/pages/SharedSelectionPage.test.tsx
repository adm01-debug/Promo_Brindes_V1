import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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

const STORAGE_KEY = 'promo-brindes:quote-selection:v1';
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

  it('imagem de produto que nao carrega e trocada pela imagem de reserva (E-082)', async () => {
    mocks.fetchProductsByIds.mockResolvedValue([product]);
    render(<MemoryRouter initialEntries={[`/selecao?s=${token}`]}><QuoteCartProvider><SharedSelectionPage /></QuoteCartProvider></MemoryRouter>);
    await screen.findByText('Mochila');
    const imagem = document.querySelector<HTMLImageElement>('.shared-selection__grid img');
    expect(imagem).toHaveAttribute('src', '/m.webp');
    fireEvent.error(imagem!);
    expect(imagem).toHaveAttribute('src', '/images/product-placeholder.svg');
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

describe('SharedSelectionPage retorno pelo WhatsApp (Z-098)', () => {
  beforeEach(() => {
    mocks.track.mockClear();
    mocks.fetchProductsByIds.mockReset().mockResolvedValue([product]);
    mocks.fetchPersistent.mockReset();
  });
  afterEach(() => {
    vi.clearAllMocks();
    window.localStorage.removeItem(STORAGE_KEY);
  });

  it('junta com a seleção atual somando a quantidade do mesmo item', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ items: [{
      key: '11111111-1111-4111-8111-111111111111::variante-var-1',
      productId: '11111111-1111-4111-8111-111111111111', slug: 'mochila', name: 'Mochila', sku: 'MO-42',
      imageUrl: '/m.webp', minQuantity: 50, quantity: 50, variantId: 'var-1', colorName: 'Azul', colorHex: '#00f',
    }] }));
    render(<MemoryRouter initialEntries={[`/selecao?s=${token}`]}><QuoteCartProvider><SharedSelectionPage /></QuoteCartProvider></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Juntar com a minha seleção' }));
    expect(await screen.findByText(/1 referência somada à sua seleção/)).toBeInTheDocument();
  });

  it('carrinho vazio não oferece juntar: só a importação do link', async () => {
    render(<MemoryRouter initialEntries={[`/selecao?s=${token}`]}><QuoteCartProvider><SharedSelectionPage /></QuoteCartProvider></MemoryRouter>);
    expect(await screen.findByRole('button', { name: 'Duplicar e ajustar' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Juntar com a minha seleção' })).toBeNull();
  });

  it('mostra a capa assinada que veio junto do link', async () => {
    // Mesma codificação do servidor: UTF-8 + base64url (btoa cru corromperia acentos).
    const cover = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({
      n: 'Boas-vindas 2026', r: ['Onboarding'], k: ['MO-42'], e: ['uso diário'], d: '2026-03-10', t: 1,
    }))))
      .replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
    render(<MemoryRouter initialEntries={[`/selecao?s=${token}&c=${cover}.assinatura`]}><QuoteCartProvider><SharedSelectionPage /></QuoteCartProvider></MemoryRouter>);
    expect(await screen.findByText('Boas-vindas 2026')).toBeInTheDocument();
    expect(screen.getByText('Onboarding')).toBeInTheDocument();
    expect(screen.getByText(/10\/03\/2026/)).toBeInTheDocument();
    expect(screen.getByRole('listitem')).toHaveTextContent('MO-42: uso diário');
  });

  it.each([
    ['Selecao de brindes', undefined],
    ['Seleção de brindes', undefined],
    ['Boas-vindas 2026', 'Boas-vindas 2026'],
  ])('duplicar com a capa "%s" guarda o nome da campanha como %s', async (nome, esperado) => {
    window.localStorage.clear();
    const cover = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({ n: nome, r: [], k: ['MO-42'], e: [''], t: 1 }))))
      .replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
    render(<MemoryRouter initialEntries={[`/selecao?s=${token}&c=${cover}.assinatura`]}><QuoteCartProvider><SharedSelectionPage /></QuoteCartProvider></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Duplicar e ajustar' }));
    await waitFor(() => expect(window.localStorage.getItem(STORAGE_KEY)).toContain('MO-42'));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).selectionTitle || undefined).toBe(esperado);
  });
});
describe('SharedSelectionPage saida de conversao (Z-206/A02)', () => {
  beforeEach(() => {
    mocks.fetchProductsByIds.mockReset();
    mocks.fetchProductsByIds.mockResolvedValue([product]);
  });
  afterEach(() => vi.clearAllMocks());

  it('quem recebe o link tem a saida para montar a propria campanha', async () => {
    const { container } = render(<MemoryRouter initialEntries={[`/selecao?s=${token}`]}><QuoteCartProvider><SharedSelectionPage /></QuoteCartProvider></MemoryRouter>);
    await screen.findByRole('button', { name: 'Duplicar e ajustar' });
    expect(container.querySelector('.shared-selection-cta')).not.toBeNull();
    expect(screen.getByRole('link', { name: /Monte a sua campanha/ })).toHaveAttribute('href', '/catalogo');
  });

  it('link expirado continua sem a saida para nao sugerir campanha nova a quem ja saiu', async () => {
    mocks.fetchProductsByIds.mockRejectedValue(new Error('offline'));
    const { container } = render(<MemoryRouter initialEntries={[`/selecao?s=${token}`]}><QuoteCartProvider><SharedSelectionPage /></QuoteCartProvider></MemoryRouter>);
    await screen.findByText(/Nao deu para abrir agora|N.o deu para abrir agora/i);
    expect(container.querySelector('.shared-selection-cta')).toBeNull();
  });
});
