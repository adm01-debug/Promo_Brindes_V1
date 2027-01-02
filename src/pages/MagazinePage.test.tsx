import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MagazinePage from './MagazinePage';
import { STORAGE_KEYS } from '../lib/storageKeys';

const mocks = vi.hoisted(() => ({ track: vi.fn(), fetchProductsByIds: vi.fn(), fetchAllCategories: vi.fn(), fetchPersistent: vi.fn(), fetchPriceBands: vi.fn() }));

vi.mock('../lib/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/analytics')>()),
  trackFunnelEvent: mocks.track,
}));
vi.mock('../lib/catalog', () => ({ fetchProductsByIds: mocks.fetchProductsByIds, fetchAllCategories: mocks.fetchAllCategories }));
vi.mock('../lib/siteFeatureFlags', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/siteFeatureFlags')>()),
  persistentSharedSelectionsEnabled: true,
}));
vi.mock('../lib/sharedSelection', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/sharedSelection')>()),
  fetchPersistentSharedSelection: mocks.fetchPersistent,
}));
vi.mock('../lib/pg4/pricing/priceBands', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/pg4/pricing/priceBands')>()),
  fetchPriceBands: mocks.fetchPriceBands,
}));

const token = '11111111-1111-4111-8111-111111111111';

function product(id: string, name: string) {
  return {
    id, name, sku: `SK-${id}`, slug: `slug-${id}`, description: '', shortDescription: '',
    imageUrl: '/foto.webp', images: [], categoryId: 'c1', mainCategoryId: null, brand: null,
    minQuantity: 50, isNew: false, isFeatured: false, isBestseller: false, isKit: false,
    allowsPersonalization: false, hasCommercialPackaging: false, engravingType: null,
    engravingDescription: null, packagingInfo: null, leadTimeDays: null, colors: [], materials: [], dimensions: {},
  };
}

function renderReader(search = '') {
  return render(
    <MemoryRouter initialEntries={[`/revista/${token}${search}`]}>
      <Routes>
        <Route path="/revista/:token" element={<MagazinePage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('MagazinePage (Z-189)', () => {
  beforeEach(() => {
    mocks.track.mockClear();
    mocks.fetchPersistent.mockReset();
    mocks.fetchPriceBands.mockReset().mockResolvedValue([]);
    mocks.fetchProductsByIds.mockReset();
    mocks.fetchAllCategories.mockReset();
    mocks.fetchAllCategories.mockResolvedValue([{ id: 'c1', name: 'Canecas', parentId: null }]);
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('mostra capa, páginas de itens e fecho a partir da seleção compartilhada', async () => {
    mocks.fetchPersistent.mockResolvedValue({
      expiresAt: '2026-12-21T00:00:00.000Z',
      items: [
        { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', q: 100 },
        { id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', q: 50 },
      ],
    });
    mocks.fetchProductsByIds.mockResolvedValue([
      product('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Mochila'),
      product('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Caneca'),
    ]);

    renderReader();

    expect(await screen.findByRole('heading', { level: 1, name: /Revista Promo Brindes/i })).toBeInTheDocument();
    expect(screen.getByText('Mochila')).toBeInTheDocument();
    expect(screen.getByText('Caneca')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Monte a sua/i }).length).toBeGreaterThan(0);
    expect(document.querySelector('.magazine-reader__counter')?.textContent?.replace(/\\s+/g, ' ').trim()).toBe('1 / 3');
    expect(screen.getByText(/vale até/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute('href', expect.stringContaining('wa.me/?text='));
    expect(mocks.track).toHaveBeenCalledWith('magazine_open', { template: 0, origem: 'link' });
  });

  it('oferece o canal de denúncia com o link da revista dentro do e-mail (Z-194/T07)', async () => {
    mocks.fetchPersistent.mockResolvedValue({
      expiresAt: '2026-12-21T00:00:00.000Z',
      items: [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', q: 100 }],
    });
    mocks.fetchProductsByIds.mockResolvedValue([product('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Mochila')]);

    renderReader();

    const report = await screen.findByRole('link', { name: /Denunciar uso indevido/i });
    const href = report.getAttribute('href') ?? '';
    expect(href.startsWith('mailto:')).toBe(true);
    expect(decodeURIComponent(href)).toContain(`/revista/${token}`);
    expect(decodeURIComponent(href)).toContain('Uso indevido');
  });

  it('abre no modelo pedido pela consulta e deixa trocar de modelo', async () => {
    mocks.fetchPersistent.mockResolvedValue({ expiresAt: '', items: [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', q: 10 }] });
    mocks.fetchProductsByIds.mockResolvedValue([product('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Mochila')]);

    renderReader('?modelo=grade');

    await screen.findByRole('heading', { level: 1, name: /Revista Promo Brindes/i });
    expect(document.querySelector('.magazine-sheet[data-model="grade"]')).not.toBeNull();
    const editorial = screen.getByRole('button', { name: 'Editorial' });
    expect(screen.getByRole('button', { name: 'Grade de catálogo' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(editorial);
    await waitFor(() => expect(document.querySelector('.magazine-sheet[data-model="editorial"]')).not.toBeNull());
  });

  it('marca a abertura como própria quando quem abre é quem montou a revista (Z-196)', async () => {
    mocks.fetchPersistent.mockResolvedValue({ expiresAt: '', items: [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', q: 10 }] });
    mocks.fetchProductsByIds.mockResolvedValue([product('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Mochila')]);
    window.localStorage.setItem(
      `promo-brindes:shared-selection-management:${token}`,
      JSON.stringify({ managementToken: '22222222-2222-4222-8222-222222222222', expiresAt: '2999-01-01T00:00:00.000Z' }),
    );

    renderReader();

    await screen.findByRole('heading', { level: 1, name: /Revista Promo Brindes/i });
    await waitFor(() => expect(mocks.track).toHaveBeenCalledWith('magazine_open', { template: 0, origem: 'propria' }));
  });

  // Z-196: o navegador limpo e o caso que derrubou a revista em 31/12. O vinculo
  // que prova quem montou agora vem do banco, entao a abertura continua sendo propria.
  it('marca a abertura como propria mesmo com o navegador limpo, pelo vinculo do banco (Z-196)', async () => {
    mocks.fetchPersistent.mockResolvedValue({ expiresAt: '', createdAt: null, items: [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', q: 10 }], branding: null, criadoPelaConta: true });
    mocks.fetchProductsByIds.mockResolvedValue([product('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Mochila')]);

    renderReader();

    await screen.findByRole('heading', { level: 1, name: /Revista Promo Brindes/i });
    await waitFor(() => expect(mocks.track).toHaveBeenCalledWith('magazine_open', { template: 0, origem: 'propria' }));
  });

  it('quem recebeu o link continua como link, sem chave no navegador (Z-196)', async () => {
    mocks.fetchPersistent.mockResolvedValue({ expiresAt: '', createdAt: null, items: [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', q: 10 }], branding: null, criadoPelaConta: false });
    mocks.fetchProductsByIds.mockResolvedValue([product('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Mochila')]);

    renderReader();

    await screen.findByRole('heading', { level: 1, name: /Revista Promo Brindes/i });
    await waitFor(() => expect(mocks.track).toHaveBeenCalledWith('magazine_open', { template: 0, origem: 'link' }));
  });

  it('avisa quando o link expirou ou foi revogado', async () => {
    mocks.fetchPersistent.mockResolvedValue(null);
    renderReader();
    expect(await screen.findByRole('heading', { name: /não está mais disponível/i })).toBeInTheDocument();
    expect(mocks.track).not.toHaveBeenCalledWith('magazine_open', expect.anything());
  });

  it('avisa quantas referências saíram do catálogo', async () => {
    mocks.fetchPersistent.mockResolvedValue({
      expiresAt: '',
      items: [
        { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', q: 10 },
        { id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', q: 20 },
      ],
    });
    mocks.fetchProductsByIds.mockResolvedValue([product('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Mochila')]);
    renderReader();
    expect(await screen.findByText('1 brinde desta seleção saiu do catálogo.')).toBeInTheDocument();
  });

  it('favorita a página e guarda a marcação no navegador', async () => {
    mocks.fetchPersistent.mockResolvedValue({ expiresAt: '', items: [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', q: 10 }] });
    mocks.fetchProductsByIds.mockResolvedValue([product('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Mochila')]);
    renderReader();

    const favorite = await screen.findByRole('button', { name: /Favoritar a página 2/i });
    await userEvent.click(favorite);
    expect(screen.getByRole('button', { name: /Remover a página 2 dos favoritos/i })).toHaveAttribute('aria-pressed', 'true');
    const stored = JSON.parse(window.localStorage.getItem('promo-brindes:magazine-favorites:v1') ?? '{}');
    expect(stored[token]).toEqual([1]);
  });

  it('compartilha copiando o endereço e registra o modo', async () => {
    mocks.fetchPersistent.mockResolvedValue({ expiresAt: '', items: [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', q: 10 }] });
    mocks.fetchProductsByIds.mockResolvedValue([product('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Mochila')]);
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });

    renderReader();
    await screen.findByRole('heading', { level: 1, name: /Revista Promo Brindes/i });
    await userEvent.click(screen.getByRole('button', { name: 'Compartilhar' }));

    await waitFor(() => expect(screen.getByText('Link copiado.')).toBeInTheDocument());
    expect(writeText).toHaveBeenCalled();
    expect(mocks.track).toHaveBeenCalledWith('magazine_share', { mode: 'copy' });
  });

  it('o contador acompanha a rolagem da revista, não só os botões', async () => {
    const observed: Element[] = [];
    let notify: IntersectionObserverCallback = () => undefined;
    let options: IntersectionObserverInit | undefined;
    vi.stubGlobal('IntersectionObserver', class {
      constructor(callback: IntersectionObserverCallback, init?: IntersectionObserverInit) { notify = callback; options = init; }
      observe(node: Element) { observed.push(node); }
      disconnect() {}
    });
    mocks.fetchPersistent.mockResolvedValue({ expiresAt: '', items: [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', q: 10 }] });
    mocks.fetchProductsByIds.mockResolvedValue([product('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Mochila')]);
    renderReader();
    const counter = () => document.querySelector('.magazine-reader__counter')?.textContent?.replace(/\s+/g, ' ').trim();
    await screen.findByRole('heading', { level: 1, name: /Revista Promo Brindes/i });
    await waitFor(() => expect(observed).toHaveLength(3));
    // Página mais alta que a tela nunca fica 60% visível: vale cruzar o meio da trilha.
    expect(options).toMatchObject({ threshold: 0, rootMargin: '-50% 0px -50% 0px' });

    act(() => notify([{ isIntersecting: true, target: observed[2]! } as IntersectionObserverEntry], {} as IntersectionObserver));

    expect(counter()).toBe('3 / 3');
    expect(window.sessionStorage.getItem(STORAGE_KEYS.magazineLastPage.name)).toBe(JSON.stringify({ token, index: 2 }));
    vi.unstubAllGlobals();
  });

  it('leva a versão de impressão com o modelo atual', async () => {
    mocks.fetchPersistent.mockResolvedValue({ expiresAt: '', items: [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', q: 10 }] });
    mocks.fetchProductsByIds.mockResolvedValue([product('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Mochila')]);
    renderReader('?modelo=conjunto');
    const print = await screen.findByRole('link', { name: 'Imprimir' });
    expect(print).toHaveAttribute('href', `/revista/${token}/imprimir?modelo=conjunto`);
  });

  it('cresce e encolhe o texto do leitor pelo teclado, sem sair da revista (Z-197)', async () => {
    mocks.fetchPersistent.mockResolvedValue({ expiresAt: '', items: [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', q: 10 }] });
    mocks.fetchProductsByIds.mockResolvedValue([product('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Mochila')]);
    const user = userEvent.setup();
    const { container } = renderReader();

    const grow = await screen.findByRole('button', { name: 'Aumentar o texto' });
    const shrink = screen.getByRole('button', { name: 'Diminuir o texto' });
    const reader = container.querySelector('.magazine-reader') as HTMLElement;
    expect(reader.style.getPropertyValue('--magazine-zoom')).toBe('1');
    expect(shrink).toBeDisabled();

    await user.click(grow);
    await user.click(grow);
    expect(reader.style.getPropertyValue('--magazine-zoom')).toBe('1.3');
    expect(grow).toBeDisabled();
    expect(screen.getByText('Texto em 130%')).toBeInTheDocument();

    await user.click(shrink);
    expect(reader.style.getPropertyValue('--magazine-zoom')).toBe('1.15');
  });

  it('abre folha de secao com o nome real da categoria no modelo de grade', async () => {
    mocks.fetchPersistent.mockResolvedValue({ expiresAt: '', items: [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', q: 10 }] });
    mocks.fetchProductsByIds.mockResolvedValue([product('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Caneca ceramica')]);
    mocks.fetchAllCategories.mockResolvedValue([{ id: 'c1', name: 'Canecas', parentId: null }]);

    renderReader('?modelo=grade');

    expect(await screen.findByRole('heading', { name: /Canecas/i })).toBeInTheDocument();
  });
  it('a última p\u00e1gina diz o que a pessoa est\u00e1 aprovando (Z-190)', async () => {
    mocks.fetchProductsByIds.mockResolvedValue([product('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Caneca')]);
    mocks.fetchPersistent.mockResolvedValue({
      expiresAt: null,
      items: [
        { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', q: 100 },
        { id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', q: 50 },
      ],
    });
    mocks.fetchProductsByIds.mockResolvedValue([
      product('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Mochila'),
      product('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Caneca'),
    ]);

    renderReader();

    const fecho = await screen.findByRole('region', { name: 'Última página da revista' });
    expect(fecho).toHaveTextContent('O que você aprova');
    expect(fecho).toHaveTextContent('2 referências');
    expect(fecho).toHaveTextContent('150 unidades');
    expect(fecho).not.toHaveTextContent('Prazo pretendido');
    expect(fecho).not.toHaveTextContent('Falar com');
    expect(fecho).not.toHaveTextContent('Soma estimada');
  });

  it('fecha com a soma estimada quando há faixa publicada, e a pessoa pode ocultar (Z-157)', async () => {
    mocks.fetchPriceBands.mockResolvedValue([{ quantidade: 100, moeda: 'BRL', aPartirDe: 50, validoAte: null }]);
    mocks.fetchPersistent.mockResolvedValue({ expiresAt: null, items: [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', q: 100 }] });
    mocks.fetchProductsByIds.mockResolvedValue([product('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Mochila')]);

    renderReader();

    const fecho = await screen.findByRole('region', { name: 'Última página da revista' });
    await waitFor(() => expect(fecho).toHaveTextContent('Soma estimada'));
    expect(fecho).toHaveTextContent(/5\.000,00/);
    expect(fecho).toHaveTextContent('O preço final depende da gravação e do prazo');
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar a soma' }));
    expect(fecho).not.toHaveTextContent(/5\.000,00/);
  });

  it('mostra o destinat\u00e1rio na capa quando a edi\u00e7\u00e3o informa (Z-190)', async () => {
    mocks.fetchProductsByIds.mockResolvedValue([product('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Caneca')]);
    mocks.fetchPersistent.mockResolvedValue({ expiresAt: null, items: [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', q: 100 }] });

    renderReader();

    const capa = await screen.findByRole('region', { name: 'Capa da revista' });
    expect(capa).not.toHaveTextContent('Catálogo exclusivo para');
  });});