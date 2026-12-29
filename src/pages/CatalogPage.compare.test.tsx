// E-099: o aviso do limite de comparação precisa chegar ao leitor de tela a cada tentativa.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const produtos = vi.hoisted(() => ['Alfa', 'Beta', 'Gama', 'Delta'].map((name) => ({
  id: name.toLowerCase(), name, sku: name.toUpperCase(), slug: name.toLowerCase(), description: '', shortDescription: '',
  imageUrl: '/images/product-placeholder.svg', images: [], categoryId: null, mainCategoryId: null,
  brand: null, minQuantity: 50, isNew: false, isFeatured: false, isBestseller: false, isKit: false,
  allowsPersonalization: true, hasCommercialPackaging: false, engravingType: null,
  engravingDescription: null, packagingInfo: null, leadTimeDays: null, colors: [], materials: [],
  dimensions: {},
})));

vi.mock('../lib/hooks', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/hooks')>()),
  useAllCategories: () => ({ data: [], loading: false, error: null }),
  useCatalog: () => ({ data: { products: produtos, total: produtos.length, page: 1, pageSize: 24 }, loading: false, error: null, stale: false }),
}));
vi.mock('../lib/catalog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/catalog')>()),
  fetchProductsByIds: async (ids: string[]) => produtos.filter((product) => ids.includes(product.id)),
}));

const { QuoteCartProvider } = await import('../context/QuoteCartContext');
const { default: CatalogPage } = await import('./CatalogPage');

const AVISO = 'A comparação comporta até três produtos. Remova um para incluir outro.';

beforeAll(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  vi.stubGlobal('scrollTo', () => {});
});

afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });

const comparar = async (name: string) => {
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: `Comparar ${name}` })); });
};

describe('anúncio do limite de comparação (E-099)', () => {
  it('a região viva já existe fora do corpo recolhível e muda a cada tentativa no quarto produto', async () => {
    render(<MemoryRouter initialEntries={['/catalogo']}><QuoteCartProvider><CatalogPage /></QuoteCartProvider></MemoryRouter>);
    for (const name of ['Alfa', 'Beta', 'Gama']) await comparar(name);

    // A região precisa estar montada antes do texto: criada já preenchida, o leitor de tela a ignora.
    const bandeja = screen.getByRole('complementary', { name: /referências lado a lado/ });
    const regiao = bandeja.querySelector('[role="status"]');
    expect(regiao).not.toBeNull();
    expect(regiao!.textContent).toBe('');
    expect(regiao!.closest('#compare-tray-body')).toBeNull();

    // As mutações chegam em microtarefa, antes de o `act` terminar: acumula no retorno de chamada.
    const mutacoes: MutationRecord[] = [];
    const observer = new MutationObserver((records) => { mutacoes.push(...records); });
    observer.observe(regiao!, { childList: true, subtree: true, characterData: true });

    await comparar('Delta');
    expect(mutacoes.length).toBeGreaterThan(0);
    expect(regiao!.textContent).toBe(AVISO);

    // Mesmo texto na segunda tentativa: sem nó novo, o leitor de tela fica mudo.
    mutacoes.length = 0;
    await comparar('Delta');
    expect(mutacoes.length).toBeGreaterThan(0);
    expect(regiao!.textContent).toBe(AVISO);
    expect(screen.getAllByText(AVISO)).toHaveLength(1);
    observer.disconnect();
  });

  it('a bandeja aberta não sobe sobre a grade ao mostrar o aviso', async () => {
    render(<MemoryRouter initialEntries={['/catalogo']}><QuoteCartProvider><CatalogPage /></QuoteCartProvider></MemoryRouter>);
    for (const name of ['Alfa', 'Beta', 'Gama', 'Delta']) await comparar(name);
    const regiao = screen.getByText(AVISO).closest('[role="status"]')!;
    // Abrir o painel subiria os 360px dele sobre as ações dos cartões (E-099); o
    // aviso aparece na região de status sem cobrir o produto que a pessoa quis incluir.
    expect(regiao).toHaveClass('sr-only');

    fireEvent.click(screen.getByRole('button', { name: 'Ver comparação' }));
    expect(regiao).not.toHaveClass('sr-only');

    fireEvent.click(screen.getByRole('button', { name: 'Ocultar comparação' }));
    expect(regiao).toHaveClass('sr-only');
    expect(regiao.textContent).toBe(AVISO);
  });

  it('a altura medida da bandeja vira espaço no fim da página', async () => {
    // E-100: sem isso a página não consegue rolar até deixar o cartão acima da
    // bandeja, e o botão "Comparar" da última linha fica permanentemente coberto.
    render(<MemoryRouter initialEntries={['/catalogo']}><QuoteCartProvider><CatalogPage /></QuoteCartProvider></MemoryRouter>);
    await comparar('Alfa');
    const bandeja = screen.getByRole('complementary', { name: /referências lado a lado/ });
    expect(document.documentElement.style.getPropertyValue('--compare-tray-height')).toBe(`${Math.ceil(bandeja.getBoundingClientRect().height)}px`);
    // A reserva mora na âncora irmã da bandeja: se voltasse para dentro da página medida,
    // a altura cresceria a cada leitura e nunca estabilizaria.
    const ancora = bandeja.closest('.catalog-compare-tail')?.querySelector('.compare-tray-anchor');
    expect(ancora).toHaveClass('compare-tray-anchor');
  });
});
