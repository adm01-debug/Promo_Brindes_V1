import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FeedItemActions, FeedItemSlot } from './FeedItemActions';
import type { FeedItem } from './feedItems';
import type { CatalogProduct } from '../../types';

const mocks = vi.hoisted(() => ({
  track: vi.fn(),
  addProduct: vi.fn(),
  openDrawer: vi.fn(),
  setItemReason: vi.fn(),
  cart: { items: [] as Array<{ productId: string }>, itemCount: 0, selectionLimitReached: false },
  pointerCoarse: false,
}));

vi.mock('../../lib/analytics', () => ({ trackFunnelEvent: mocks.track }));
vi.mock('../../lib/siteOrigin', () => ({ publicSiteOrigin: () => 'https://promo.test' }));
vi.mock('../../context/quoteCart', () => ({
  useQuoteCart: () => ({
    items: mocks.cart.items,
    itemCount: mocks.cart.itemCount,
    selectionLimitReached: mocks.cart.selectionLimitReached,
    addProduct: mocks.addProduct,
    setDrawerOpen: mocks.openDrawer,
    setItemReason: mocks.setItemReason,
  }),
}));

const product = {
  id: 'p1', name: 'Caneca térmica', sku: 'P-1', slug: 'caneca-termica',
  imageUrl: 'https://example.test/caneca.webp', shortDescription: 'Aço inox 500 ml',
} as unknown as CatalogProduct;

const productItem: FeedItem = { kind: 'produto', id: 'i1', product };
const ideaItem: FeedItem = {
  kind: 'ideia', id: 'i2', title: 'Onboarding que fica', summary: 'Uma frase.', href: '/ideias/onboarding',
};

function renderActions(item: FeedItem = productItem) {
  return render(<MemoryRouter><FeedItemActions item={item} onPreview={vi.fn()} /></MemoryRouter>);
}

beforeEach(() => {
  mocks.cart.items = [];
  mocks.cart.itemCount = 0;
  mocks.cart.selectionLimitReached = false;
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: mocks.pointerCoarse && query.includes('pointer: coarse'),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }),
  });
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
  });
});

afterEach(() => {
  mocks.track.mockReset();
  mocks.addProduct.mockReset();
  mocks.openDrawer.mockReset();
  mocks.setItemReason.mockReset();
  Reflect.deleteProperty(navigator, 'share');
});

describe('barra lateral do item (Z-054)', () => {
  it('mostra guardar, compartilhar, abrir e ficha quando o item é produto', () => {
    renderActions();
    expect(screen.getByRole('button', { name: /Guardar Caneca térmica/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Compartilhar Caneca térmica/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Abrir o produto' })).toHaveAttribute('href', '/produto/caneca-termica');
    expect(screen.getByRole('button', { name: 'Ver a ficha do item' })).toBeInTheDocument();
  });

  it('guardar usa o reducer do carrinho e registra feed_item_save', () => {
    renderActions();
    fireEvent.click(screen.getByRole('button', { name: /Guardar Caneca térmica/ }));
    expect(mocks.addProduct).toHaveBeenCalledWith(product);
    expect(mocks.track).toHaveBeenCalledWith('feed_item_save', { item_tipo: 'produto', origem: 'feed' });
  });

  it('no limite de itens mostra o aviso e leva ao briefing sem guardar', () => {
    mocks.cart.itemCount = 50;
    mocks.cart.selectionLimitReached = true;
    renderActions();
    expect(screen.getByRole('status')).toHaveTextContent('Limite de 50 itens atingido.');
    expect(screen.getByRole('link', { name: 'Pedir briefing' })).toHaveAttribute('href', '/orcamento');
    const save = screen.getByRole('button', { name: /Guardar Caneca térmica/ });
    expect(save).toBeDisabled();
    fireEvent.click(save);
    expect(mocks.addProduct).not.toHaveBeenCalled();
  });

  it('depois de guardar pergunta o motivo e grava o de um toque (Z-073)', () => {
    renderActions();
    fireEvent.click(screen.getByRole('button', { name: /Guardar Caneca térmica/ }));

    const folha = screen.getByRole('dialog', { name: /Por que Caneca térmica\?/ });
    fireEvent.click(within(folha).getByRole('button', { name: 'Útil no dia a dia' }));

    expect(mocks.setItemReason).toHaveBeenCalledWith(`${product.id}::sem-cor`, 'Útil no dia a dia');
    expect(screen.queryByRole('dialog', { name: /Por que Caneca/ })).not.toBeInTheDocument();
  });

  it('fecha a folha do motivo sem gravar quando a pessoa pula (Z-073)', () => {
    renderActions();
    fireEvent.click(screen.getByRole('button', { name: /Guardar Caneca térmica/ }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Agora não' }));
    expect(mocks.setItemReason).toHaveBeenCalledWith(`${product.id}::sem-cor`, undefined);
  });

  it('item já guardado vira "Na seleção: revisar"', () => {
    mocks.cart.items = [{ productId: product.id }];
    mocks.cart.itemCount = 1;
    renderActions();
    expect(screen.getByRole('button', { name: /Na seleção: revisar Caneca térmica/ })).toHaveTextContent('Guardado');
  });

  it('em webview de Instagram troca o compartilhamento por copiar link e abrir no navegador', () => {
    mocks.cart.itemCount = 0;
    const original = navigator.userAgent;
    Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 Instagram 300.0' });
    renderActions();
    expect(screen.getByRole('button', { name: /Copiar o link de Caneca térmica/ })).toHaveTextContent('Copiar');
    expect(screen.getByRole('button', { name: /Abrir Caneca térmica no navegador/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Compartilhar/ })).not.toBeInTheDocument();
    Object.defineProperty(navigator, 'userAgent', { configurable: true, value: original });
  });

  it('sem Web Share o compartilhar copia o link e registra mode copy', async () => {
    renderActions();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Compartilhar Caneca térmica/ }));
    });
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('https://promo.test/produto/caneca-termica?o=feed');
    expect(mocks.track).toHaveBeenCalledWith('feed_item_share', { item_tipo: 'produto', mode: 'copy' });
  });

  it('com Web Share o menu do sistema é usado e o evento sai como native', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { configurable: true, value: share });
    renderActions();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Compartilhar Caneca térmica/ }));
    });
    expect(share).toHaveBeenCalledWith({
      title: 'Caneca térmica',
      text: 'Aço inox 500 ml',
      url: 'https://promo.test/produto/caneca-termica?o=feed',
    });
    expect(mocks.track).toHaveBeenCalledWith('feed_item_share', { item_tipo: 'produto', mode: 'native' });
  });

  it('item editorial não oferece guardar, mas abre e compartilha', () => {
    renderActions(ideaItem);
    expect(screen.queryByRole('button', { name: /Guardar/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Abrir a ideia' })).toHaveAttribute('href', '/ideias/onboarding');
    expect(screen.getByRole('button', { name: /Compartilhar Onboarding que fica/ })).toBeInTheDocument();
  });
});

describe('gestos do item (Z-054/G14)', () => {
  it('toque duplo no card guarda o produto uma vez', async () => {
    vi.useFakeTimers();
    mocks.pointerCoarse = true;
    render(<MemoryRouter><FeedItemSlot item={productItem} context={{ index: 0, count: 1 }} onNotice={vi.fn()} /></MemoryRouter>);
    const image = screen.getByRole('img', { name: 'Caneca térmica' });
    // O primeiro toque no link espera a janela do duplo toque.
    fireEvent.click(image);
    expect(mocks.addProduct).not.toHaveBeenCalled();
    fireEvent.click(image);
    expect(mocks.addProduct).toHaveBeenCalledTimes(1);
    await act(async () => { vi.advanceTimersByTime(500); });
    // A navegação que ficou pendente do primeiro toque foi cancelada.
    expect(mocks.addProduct).toHaveBeenCalledTimes(1);
    mocks.pointerCoarse = false;
    vi.useRealTimers();
  });

  it('toque longo abre a ficha em folha inferior', async () => {
    vi.useFakeTimers();
    mocks.pointerCoarse = true;
    render(<MemoryRouter><FeedItemSlot item={productItem} context={{ index: 0, count: 1 }} onNotice={vi.fn()} /></MemoryRouter>);
    const slot = screen.getByRole('img', { name: 'Caneca térmica' }).closest('.feed-slot') as HTMLElement;
    fireEvent.pointerDown(slot, { pointerType: 'touch', clientX: 10, clientY: 10 });
    await act(async () => { vi.advanceTimersByTime(520); });
    const sheet = screen.getByRole('dialog', { name: 'Caneca térmica' });
    expect(within(sheet).getByRole('link', { name: 'Abrir o produto' })).toHaveAttribute('href', '/produto/caneca-termica');
    mocks.pointerCoarse = false;
    vi.useRealTimers();
  });
});
