// N-162/NOVO-CA-22: o evento de resultado do radar precisa dizer se o visitante
// chegou buscando ou navegando, inclusive quando a busca é por SKU exato — que
// troca `q` por `sku` e sairia como navegação sem a guarda `skuQueryActive`.
// Teste resgatado do commit solto e2d60cd2 (30/11/2026), que nunca chegou à
// main: a regra de produção está viva em `useCatalogPageState.ts:450`, mas
// ficou sem guarda nenhuma depois que o arquivo de teste foi reescrito.
// Fica em arquivo próprio porque precisa dublar `useCatalog`, e o arquivo
// principal depende do hook real para contar filtros e categorias.
import { renderHook, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ReactNode } from 'react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const catalogo = { total: 7, page: 1, stale: false };

vi.mock('./hooks', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./hooks')>()),
  useAllCategories: () => ({ data: [], loading: false, error: null }),
  useCatalog: () => ({
    data: { products: [], total: catalogo.total, page: catalogo.page, pageSize: 24 },
    loading: false,
    error: null,
    stale: catalogo.stale,
  }),
}));

const { QuoteCartProvider } = await import('../context/QuoteCartContext');
const { useCatalogPageState } = await import('./useCatalogPageState');

function wrapper(initial: string) {
  return ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[initial]}><QuoteCartProvider>{children}</QuoteCartProvider></MemoryRouter>
  );
}

function coletar() {
  const eventos: Array<Record<string, unknown>> = [];
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<{ name: string; properties: Record<string, unknown> }>).detail;
    if (detail?.name === 'catalog_result_viewed') eventos.push(detail.properties);
  };
  window.addEventListener('promo:analytics', listener);
  return { eventos, stop: () => window.removeEventListener('promo:analytics', listener) };
}

beforeAll(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
});

beforeEach(() => {
  catalogo.total = 7;
  catalogo.page = 1;
  catalogo.stale = false;
});

describe('origem da visualização do radar (N-162/NOVO-CA-22)', () => {
  it('marca a visualização como originada de busca quando há termo', async () => {
    const spy = coletar();
    renderHook(() => useCatalogPageState(), { wrapper: wrapper('/catalogo?q=caneca') });
    await waitFor(() => expect(spy.eventos).toHaveLength(1));
    expect(spy.eventos[0]).toMatchObject({ has_query: true, result_count: 7 });
    spy.stop();
  });

  it('marca a visualização como navegação quando não há termo de busca', async () => {
    const spy = coletar();
    renderHook(() => useCatalogPageState(), { wrapper: wrapper('/catalogo') });
    await waitFor(() => expect(spy.eventos).toHaveLength(1));
    expect(spy.eventos[0]).toMatchObject({ has_query: false });
    spy.stop();
  });

  it('a busca por SKU exato conta como busca, não como navegação', async () => {
    const spy = coletar();
    renderHook(() => useCatalogPageState(), { wrapper: wrapper('/catalogo?sku=09010') });
    await waitFor(() => expect(spy.eventos).toHaveLength(1));
    expect(spy.eventos[0]).toMatchObject({ has_query: true });
    spy.stop();
  });

  it('não registra visualização enquanto a consulta ainda descreve a busca anterior', async () => {
    catalogo.stale = true;
    const spy = coletar();
    renderHook(() => useCatalogPageState(), { wrapper: wrapper('/catalogo?q=caneca') });
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(spy.eventos).toEqual([]);
    spy.stop();
  });
});
