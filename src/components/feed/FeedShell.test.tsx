import { StrictMode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FeedShell } from './FeedShell';
import { clearFeedViews } from '../../lib/feedViews';
import type { FeedItem } from './feedItems';
import type { CatalogProduct } from '../../types';
import { ideaLandings } from '../../lib/ideaLandings';
import { catalogEditorialEntries } from '../../../shared/catalogEditorial';

const mocks = vi.hoisted(() => ({
  track: vi.fn(),
  report: vi.fn(),
  addProduct: vi.fn(),
}));

vi.mock('../../lib/analytics', () => ({
  positionBand: (position: number) => (position <= 3 ? 'topo' : 'meio'),
  // A amostragem entra sempre e o limite de 20 itens fica fora do caminho.
  selectFeedViewSession: () => true,
  shouldTrackFeedItemView: () => true,
  trackFunnelEvent: mocks.track,
}));
vi.mock('../../lib/clientObservability', () => ({ reportClientError: mocks.report }));
vi.mock('../../context/quoteCart', () => ({
  useQuoteCart: () => ({ items: [], itemCount: 0, addProduct: mocks.addProduct, setDrawerOpen: vi.fn() }),
}));

const product = {
  id: 'p1', name: 'Caneca térmica', sku: 'P-1', slug: 'caneca-termica',
  imageUrl: 'https://example.test/caneca.webp', shortDescription: 'Aço inox 500 ml',
  mainCategoryId: null, minQuantity: 50, colors: [], isNew: false, isFeatured: true,
  isBestseller: false, isKit: false, allowsPersonalization: true,
} as unknown as CatalogProduct;

const items: FeedItem[] = [
  { kind: 'produto', id: 'a', product },
  { kind: 'conta', id: 'b' },
  { kind: 'produto', id: 'c', product: { ...product, id: 'p2', name: 'Garrafa', slug: 'garrafa' } },
];

describe('FeedShell (Z-051)', () => {
  beforeEach(() => {
    // O jsdom não calcula layout: a altura do item vem da medida do contêiner.
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => 600 });
    window.sessionStorage.clear();
    clearFeedViews();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    mocks.track.mockReset();
    mocks.report.mockReset();
    mocks.addProduct.mockReset();
  });

  it('anuncia o carrossel vertical e a posição do item', () => {
    render(<MemoryRouter><FeedShell items={items} label="Feed de brindes" /></MemoryRouter>);
    const viewport = screen.getByRole('group', { name: 'Feed de brindes' });
    expect(viewport).toHaveAttribute('aria-roledescription', 'carrossel vertical');
    expect(screen.getByRole('group', { name: 'Item 1 de 3' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Item 1 de 3');
  });

  it('avança e volta um item pelas setas e por PageDown/PageUp', () => {
    render(<MemoryRouter><FeedShell items={items} label="Feed de brindes" /></MemoryRouter>);
    const viewport = screen.getByRole('group', { name: 'Feed de brindes' });
    fireEvent.keyDown(viewport, { key: 'ArrowDown' });
    expect(screen.getByRole('status')).toHaveTextContent('Item 2 de 3');
    fireEvent.keyDown(viewport, { key: 'PageDown' });
    expect(screen.getByRole('status')).toHaveTextContent('Item 3 de 3');
    // No fim da lista a seta não escapa do intervalo.
    fireEvent.keyDown(viewport, { key: 'ArrowDown' });
    expect(screen.getByRole('status')).toHaveTextContent('Item 3 de 3');
    fireEvent.keyDown(viewport, { key: 'ArrowUp' });
    expect(screen.getByRole('status')).toHaveTextContent('Item 2 de 3');
  });

  it('devolve a posição salva na sessão ao voltar para o feed', () => {
    window.sessionStorage.setItem('promo-brindes:feed-position:v1', '2');
    render(<MemoryRouter><FeedShell items={items} label="Feed de brindes" /></MemoryRouter>);
    expect(screen.getByRole('status')).toHaveTextContent('Item 3 de 3');
  });

  it('só conta a visualização depois de 1 s com o item na tela', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    render(<MemoryRouter><FeedShell items={items} label="Feed de brindes" /></MemoryRouter>);
    // Z-256: o convite de conta avisa que apareceu, sem esperar os 1 s do item.
    expect(mocks.track).toHaveBeenCalledTimes(1);
    expect(mocks.track).toHaveBeenCalledWith('account_prompt_shown', { surface: 'feed' });
    mocks.track.mockClear();
    act(() => { vi.advanceTimersByTime(999); });
    expect(mocks.track).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1); });
    expect(mocks.track).toHaveBeenCalledWith('feed_item_view', { item_tipo: 'produto', posicao_faixa: 'topo' });
  });

  it('não infla a contagem ao rolar para cima e para baixo, nem ao voltar depois', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    render(<MemoryRouter><FeedShell items={items} label="Feed de brindes" /></MemoryRouter>);
    act(() => { vi.advanceTimersByTime(1000); });
    const viewport = screen.getByRole('group', { name: 'Feed de brindes' });
    fireEvent.keyDown(viewport, { key: 'ArrowDown' });
    act(() => { vi.advanceTimersByTime(1000); });
    fireEvent.keyDown(viewport, { key: 'ArrowUp' });
    act(() => { vi.advanceTimersByTime(1000); });
    fireEvent.keyDown(viewport, { key: 'ArrowDown' });
    act(() => { vi.advanceTimersByTime(1000); });
    const viewed = mocks.track.mock.calls.filter(([name]) => name === 'feed_item_view').map(([, payload]) => payload.item_tipo);
    expect(viewed).toEqual(['produto', 'combinacao']);
  });

  it('o StrictMode não dobra a visualização do mesmo item', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    render(<StrictMode><MemoryRouter><FeedShell items={items} label="Feed de brindes" /></MemoryRouter></StrictMode>);
    act(() => { vi.advanceTimersByTime(1000); });
    expect(mocks.track.mock.calls.filter(([name]) => name === 'feed_item_view')).toHaveLength(1);
  });

  it('rolar rápido pelo item não mede a visualização', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    render(<MemoryRouter><FeedShell items={items} label="Feed de brindes" /></MemoryRouter>);
    const viewport = screen.getByRole('group', { name: 'Feed de brindes' });
    act(() => { vi.advanceTimersByTime(300); });
    fireEvent.keyDown(viewport, { key: 'ArrowDown' });
    act(() => { vi.advanceTimersByTime(300); });
    fireEvent.keyDown(viewport, { key: 'ArrowDown' });
    act(() => { vi.advanceTimersByTime(300); });
    // Z-256: o convite de conta se anuncia ao aparecer; o item visto é que não conta.
    expect(mocks.track.mock.calls.filter(([event]) => event === 'feed_item_view')).toHaveLength(0);
  });

  it('não quebra com tipo de item desconhecido e reporta o erro', () => {
    const desconhecido = { kind: 'podcast', id: 'x' } as unknown as FeedItem;
    render(<MemoryRouter><FeedShell items={[desconhecido]} label="Feed de brindes" /></MemoryRouter>);
    expect(screen.getByRole('status')).toHaveTextContent('Item 1 de 1');
    expect(mocks.report).toHaveBeenCalled();
  });

  it('na falha do catalogo mostra ideia e tendencia locais com aviso honesto (Z-079)', () => {
    vi.stubEnv('VITE_TRENDS_FEED', 'on');
    render(<MemoryRouter><FeedShell items={[]} label="Feed de brindes" failed onRetry={() => {}} /></MemoryRouter>);
    expect(screen.getByRole('status')).toHaveTextContent('A loja está fora do ar agora');
    // Conteudo que mora no aparelho: a ideia do arquivo editorial e o radar de novidades.
    const ideiaTitulo = ideaLandings[0]?.title ?? '';
    expect(ideiaTitulo).not.toBe('');
    expect(screen.getByText(ideiaTitulo)).toBeInTheDocument();
    expect(screen.getByText(catalogEditorialEntries['novas-tendencias'].title)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
    // Nada de tela morta de erro.
    expect(screen.queryByText('Não conseguimos carregar o feed agora.')).not.toBeInTheDocument();
  });

  it('tenta de novo sozinho quando a rede volta (Z-079)', () => {
    const retry = vi.fn();
    render(<MemoryRouter><FeedShell items={[]} label="Feed de brindes" failed onRetry={retry} /></MemoryRouter>);
    expect(retry).not.toHaveBeenCalled();
    fireEvent(window, new Event('online'));
    expect(retry).toHaveBeenCalledTimes(1);
    fireEvent(window, new Event('online'));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('mostra o esqueleto do item enquanto carrega, nunca spinner', () => {
    render(<MemoryRouter><FeedShell items={[]} label="Feed de brindes" loading /></MemoryRouter>);
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Feed de brindes' })).not.toBeInTheDocument();
  });
});
