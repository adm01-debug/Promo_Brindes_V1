import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../context/quoteCart', () => ({
  useQuoteCart: () => ({
    items: [], addKit: vi.fn(), setDrawerOpen: vi.fn(), setSelectionTitle: vi.fn(), replaceItems: vi.fn(),
  }),
}));
vi.mock('../lib/analytics', () => ({ trackFunnelEvent: vi.fn() }));
// Z-248: o resumo oferece "Guardar na conta"; sem sessao o botao vira link de login.
vi.mock('../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: null }) }));

// E-089: a busca entregava 12 resultados e escondia o resto da lista.
// O `useCatalog` e o real; a simulacao fica no `fetchCatalog`, com o mesmo teto de 48
// no `pageSize`, para os testes poderem deixar uma consulta em voo.
const catalogo = vi.hoisted(() => ({
  total: 30,
  emVoo: false,
  pedidos: [] as number[],
  liberar: [] as (() => void)[],
}));

vi.mock('../lib/catalog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/catalog')>()),
  fetchCatalog: async (query: { pageSize?: number } = {}) => {
    const pedido = query.pageSize ?? 24;
    catalogo.pedidos.push(pedido);
    const pageSize = Math.min(48, Math.max(1, pedido));
    if (catalogo.emVoo) await new Promise<void>((resolve) => catalogo.liberar.push(resolve));
    const products = Array.from({ length: Math.min(pageSize, catalogo.total) }, (_, index) => ({
      id: `p${index + 1}`, slug: `kit-${index + 1}`, name: `Produto ${index + 1}`, sku: `KT-${index + 1}`,
      imageUrl: '/x.svg', minQuantity: 10, category: 'mochila', priceFrom: null, tags: [], colors: [], personalizable: false,
    }));
    return { products, total: catalogo.total, page: 1, pageSize };
  },
}));

import { clearCatalogCache } from '../lib/hooks';
import KitBuilderPage from './KitBuilderPage';

afterEach(() => {
  cleanup();
  clearCatalogCache();
  catalogo.total = 30;
  catalogo.emVoo = false;
  catalogo.pedidos = [];
  catalogo.liberar = [];
});

const naGrade = () => document.querySelectorAll('.kit-product-grid button').length;
const carregarMais = () => screen.queryByRole('button', { name: /Carregar mais/ });
const liberar = () => act(async () => { catalogo.liberar.splice(0).forEach((resolve) => resolve()); });

describe('busca do kit informa o total e carrega mais (E-089)', () => {
  it('mostra quantas referências existem e entrega a segunda página ao clicar', async () => {
    render(<MemoryRouter initialEntries={['/kit']}><KitBuilderPage /></MemoryRouter>);
    await waitFor(() => expect(document.querySelectorAll('.kit-product-grid button').length).toBe(12));
    expect(screen.getByText('Mostrando 12 de 30 referências')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Carregar mais/ }));

    await waitFor(() => expect(document.querySelectorAll('.kit-product-grid button').length).toBe(24));
    expect(screen.getByText('Mostrando 24 de 30 referências')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Carregar mais/ }));

    await waitFor(() => expect(document.querySelectorAll('.kit-product-grid button').length).toBe(30));
    expect(screen.getByText('Mostrando 30 de 30 referências')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Carregar mais/ })).toBeNull();
  });

  it('no teto de 48 o botão sai de cena em vez de não fazer nada', async () => {
    catalogo.total = 120;
    render(<MemoryRouter initialEntries={['/kit']}><KitBuilderPage /></MemoryRouter>);
    await waitFor(() => expect(naGrade()).toBe(12));
    for (const esperado of [24, 36]) {
      fireEvent.click(carregarMais()!);
      await waitFor(() => expect(naGrade()).toBe(esperado));
    }
    // Último lote em voo: um segundo clique não pode pedir além do teto.
    catalogo.emVoo = true;
    fireEvent.click(carregarMais()!);
    fireEvent.click(carregarMais()!);
    await liberar();
    await waitFor(() => expect(naGrade()).toBe(48));
    expect(screen.getByText('Mostrando 48 de 120 referências')).toBeInTheDocument();
    expect(carregarMais()).toBeNull();
    expect(Math.max(...catalogo.pedidos)).toBe(48);
  });

  it('não exibe contagem nem botão do termo anterior enquanto busca um termo novo', async () => {
    render(<MemoryRouter initialEntries={['/kit']}><KitBuilderPage /></MemoryRouter>);
    await waitFor(() => expect(naGrade()).toBe(12));

    catalogo.emVoo = true;
    fireEvent.change(screen.getByRole('textbox', { name: 'Buscar produtos para o kit' }), { target: { value: 'garrafa' } });
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(screen.getByText('Buscando referências…')).toBeInTheDocument();
    expect(screen.queryByText(/^Mostrando/)).toBeNull();
    expect(carregarMais()).toBeNull();

    catalogo.total = 20;
    await liberar();
    expect(screen.getByText('Mostrando 12 de 20 referências')).toBeInTheDocument();
    expect(carregarMais()).not.toBeNull();
  });

  it('carregar mais do mesmo termo mantém a contagem e o botão focado durante a busca', async () => {
    render(<MemoryRouter initialEntries={['/kit']}><KitBuilderPage /></MemoryRouter>);
    await waitFor(() => expect(naGrade()).toBe(12));

    catalogo.emVoo = true;
    const botao = carregarMais()!;
    botao.focus();
    fireEvent.click(botao);
    expect(screen.getByText('Buscando referências…')).toBeInTheDocument();
    expect(screen.getByText('Mostrando 12 de 30 referências')).toBeInTheDocument();
    expect(document.activeElement).toBe(botao);

    await liberar();
    expect(screen.getByText('Mostrando 24 de 30 referências')).toBeInTheDocument();
    expect(document.activeElement).toBe(botao);
  });
});
