import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useEffect } from 'react';
import { QuoteDrawer } from './QuoteDrawer';
import { QuoteCartProvider } from '../context/QuoteCartContext';
import { useQuoteCart } from '../context/quoteCart';

// Z-250: a gaveta e o feed leem a sessao para saber o nome de quem esta aqui.
vi.mock('../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: null }) }));

const loadMock = vi.hoisted(() => vi.fn());
vi.mock('../lib/productContent', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/productContent')>()),
  loadProductContent: (sku: string) => loadMock(sku),
}));

const STORAGE_KEY = 'promo-brindes:quote-selection:v1';

function DrawerHarness() {
  const cart = useQuoteCart();
  useEffect(() => { cart.setDrawerOpen(true); }, [cart]);
  return <QuoteDrawer />;
}

function seed(items: Array<Record<string, unknown>>) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ items }));
}

const mochila = {
  key: '11111111-1111-4111-8111-111111111111::sem-cor',
  productId: '11111111-1111-4111-8111-111111111111', slug: 'mochila', name: 'Mochila', sku: 'MO-42',
  imageUrl: '/images/product-placeholder.svg', minQuantity: 50, quantity: 100,
};
const caneca = {
  key: '22222222-2222-4222-8222-222222222222::sem-cor',
  productId: '22222222-2222-4222-8222-222222222222', slug: 'caneca', name: 'Caneca', sku: 'CA-77',
  imageUrl: '/images/product-placeholder.svg', minQuantity: 50, quantity: 100,
};

function renderDrawer() {
  return render(<MemoryRouter><QuoteCartProvider><DrawerHarness /></QuoteCartProvider></MemoryRouter>);
}

describe('indice de uso na selecao (Z-122)', () => {
  beforeEach(() => { loadMock.mockReset(); });
  afterEach(() => window.localStorage.removeItem(STORAGE_KEY));

  it('resume quantos itens vivem na rotina e aponta a vida do brinde do item mais fraco', async () => {
    seed([mochila, caneca]);
    loadMock.mockImplementation((sku: string) => Promise.resolve({
      sku,
      atualizadoEm: '2026-12-01',
      vidaDoBrinde: sku === 'MO-42' ? { umMes: 'Segue em uso.' } : { umDia: 'So o dia do evento.' },
    }));
    renderDrawer();
    expect(await screen.findByText('1 de 2 itens vive na rotina; 1 precisa de contexto.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'a vida do brinde de Caneca' })).toHaveAttribute('href', '/produto/caneca');
  });

  it('nao mostra o bloco quando nenhum item declara vida do brinde', async () => {
    seed([mochila]);
    loadMock.mockResolvedValue({ sku: 'MO-42', atualizadoEm: '2026-12-01' });
    produtosMock.mockResolvedValue([{ id: mochila.productId, leadTimeDays: null }]);
    renderDrawer();
    await screen.findByText('Mochila');
    expect(document.querySelector('.quote-drawer__usage')).toBeNull();
  });
});

const produtosMock = vi.hoisted(() => vi.fn());
vi.mock('../lib/catalog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/catalog')>()),
  fetchProductsByIds: (...args: unknown[]) => produtosMock(...args),
}));

// O mock de catalogo vale para o arquivo inteiro: os dois blocos o alimentam.
beforeEach(() => {
  produtosMock.mockReset();
  produtosMock.mockResolvedValue([]);
});

describe('prazo publicado na selecao (Z-159)', () => {
  beforeEach(() => { loadMock.mockReset(); produtosMock.mockReset(); });
  afterEach(() => window.localStorage.removeItem(STORAGE_KEY));

  it('mostra a chegada do item mais lento da selecao', async () => {
    seed([mochila, caneca]);
    loadMock.mockResolvedValue({ sku: 'MO-42', atualizadoEm: '2026-12-01' });
    produtosMock.mockResolvedValue([
      { id: mochila.productId, leadTimeDays: 3 },
      { id: caneca.productId, leadTimeDays: 10 },
    ]);
    renderDrawer();
    expect(await screen.findByText(/a produção publicada desta seleção chega por volta de/)).toBeInTheDocument();
    expect(document.querySelector('.quote-drawer__lead-time')).not.toBeNull();
  });

  it('nao promete prazo quando nenhum item publica', async () => {
    seed([mochila]);
    loadMock.mockResolvedValue({ sku: 'MO-42', atualizadoEm: '2026-12-01' });
    produtosMock.mockResolvedValue([{ id: mochila.productId, leadTimeDays: null }]);
    renderDrawer();
    await screen.findByText('Mochila');
    expect(document.querySelector('.quote-drawer__lead-time')).toBeNull();
  });
});
