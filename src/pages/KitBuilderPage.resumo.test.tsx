import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CatalogProduct } from '../types';

const catalog = vi.hoisted(() => ({ products: [] as CatalogProduct[] }));

vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../context/quoteCart', () => ({
  useQuoteCart: () => ({ items: [], replaceItems: vi.fn(), setSelectionTitle: vi.fn(), campaign: undefined }),
}));
vi.mock('../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: null }) }));
vi.mock('../lib/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/analytics')>()),
  trackFunnelEvent: vi.fn(),
}));
vi.mock('../lib/hooks', () => ({
  useCatalog: () => ({
    data: { products: catalog.products, total: catalog.products.length, page: 1, pageSize: 12 },
    loading: false, error: null, stale: false,
  }),
}));

import KitBuilderPage from './KitBuilderPage';
import { clearKitDraft } from '../lib/kitDraft';

function product(id: string, name: string, sideCm: number, minQuantity = 1, lengthCm = 10): CatalogProduct {
  return {
    id, name, sku: id, slug: id, imageUrl: '/x.svg', minQuantity, colors: [], materials: [],
    hasCommercialPackaging: false, dimensions: { widthCm: sideCm, heightCm: sideCm, lengthCm },
  } as unknown as CatalogProduct;
}

function montar(...products: CatalogProduct[]) {
  catalog.products = products;
  render(<MemoryRouter initialEntries={['/montar-kit']}><KitBuilderPage /></MemoryRouter>);
}

const escolher = (name: string) => fireEvent.click(document.querySelectorAll<HTMLButtonElement>('.kit-product-grid > button')[catalog.products.findIndex((item) => item.name === name)]!);
const escolherCaixa = (id: string) => fireEvent.change(document.querySelector('.kit-builder__box select')!, { target: { value: id } });
const resumo = () => screen.getByRole('complementary', { name: 'Resumo da composição' }).textContent;

describe('resumo do montador de kit', () => {
  beforeEach(() => { window.localStorage.clear(); window.sessionStorage.clear(); clearKitDraft(); });
  afterEach(cleanup);

  it('o aviso de caber fala da caixa escolhida', () => {
    montar(product('p1', 'Copo', 10), product('p2', 'Garrafa', 7));
    escolher('Copo');
    escolher('Garrafa');
    expect(resumo()).toContain('Cabe na caixa compacta.');
    escolherCaixa('padrao');
    expect(resumo()).toContain('Cabe na caixa padrão. Os itens ocupam 1,5 L e sobram 10,3 L.');
  });

  it('caixa escolhida pequena demais diz qual serve', () => {
    montar(product('p1', 'Copo', 20), product('p2', 'Garrafa', 7));
    escolher('Copo');
    escolher('Garrafa');
    escolherCaixa('envelope');
    expect(resumo()).toContain('Não cabe no envelope rígido. Os itens ocupam 4,5 L; a menor caixa que serve é a caixa padrão.');
  });

  it('não recomenda a caixa ampla quando ela é a própria caixa apertada', () => {
    montar(product('p1', 'Copo', 32, 1, 20), product('p2', 'Garrafa', 7));
    escolher('Copo');
    escolher('Garrafa');
    escolherCaixa('ampla');
    expect(resumo()).toContain('Fica apertado na caixa ampla.');
    expect(resumo()).not.toContain('Nossa caixa ampla acomoda com folga');
  });

  it('usa o singular quando há um só componente, espaço ou kit', () => {
    montar(product('p1', 'Copo', 5), product('p2', 'Garrafa', 5));
    fireEvent.click(screen.getByRole('button', { name: /Dupla essencial/ }));
    escolher('Copo');
    expect(resumo()).toContain('1 espaço obrigatório para completar');
    expect(resumo()).toContain('1 componente · mínimo calculado: 1 kit');
    expect(resumo()).not.toMatch(/1 (kits|componentes|espaços)/);
  });

  it('explica o mínimo sem falar em dobrar a conta', () => {
    montar(product('p1', 'Copo', 5, 50), product('p2', 'Garrafa', 5, 40));
    escolher('Copo');
    escolher('Garrafa');
    expect(resumo()).toContain('Os kits começam em 50 para respeitar o mínimo de cada componente.');
    expect(resumo()).not.toContain('dobra a conta');
  });

  it('a sugestão de categoria sai com acento', () => {
    montar(product('p1', 'Copo', 5));
    fireEvent.click(document.querySelectorAll<HTMLButtonElement>('.kit-slots > article > button')[2]!);
    expect(screen.getByText(/este modelo costuma pedir doces, acessórios\./)).toBeInTheDocument();
  });
});
