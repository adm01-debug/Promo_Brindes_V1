// N-057: quem chega do filtro de data comemorativa vê a data como filtro aplicado.
import { act, renderHook, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { ReactNode } from 'react';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { QuoteCartProvider } from '../context/QuoteCartContext';
import { useQuoteCart } from '../context/quoteCart';
import { catalogHistoryPolicy, catalogResultsSummary, useCatalogPageState } from './useCatalogPageState';
import { writeSearchDraft } from './searchDraft';
import type { CatalogProduct } from '../types';

function wrapper(initial: string) {
  return ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[initial]}><QuoteCartProvider>{children}</QuoteCartProvider></MemoryRouter>
  );
}

beforeAll(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
});

describe('filtro de data comemorativa (N-057)', () => {
  it('mostra o nome da data e conta como filtro ativo', () => {
    const { result } = renderHook(() => useCatalogPageState(), { wrapper: wrapper('/catalogo?ocasiao=dia-das-maes&ocasiao_nome=Dia%20das%20M%C3%A3es&ocasiao_data=2027-05-09') });
    expect(result.current.occasionLabel).toBe('Dia das Mães');
    expect(result.current.activeFilterCount).toBe(1);
  });

  it('remover a data mantém os outros filtros', () => {
    const { result } = renderHook(() => ({ state: useCatalogPageState(), search: useLocation().search }), { wrapper: wrapper('/catalogo?ocasiao=dia-das-maes&ocasiao_nome=Dia%20das%20M%C3%A3es&ocasiao_data=2027-05-09&q=caneca') });
    act(() => result.current.state.occasionClear());
    expect(result.current.state.occasionLabel).toBe('');
    expect(result.current.search).toBe('?q=caneca');
  });
});

describe('chips como fonte unica da contagem (N-164)', () => {
  it('o numero de filtros ativos e o tamanho da lista de chips', () => {
    const { result } = renderHook(() => useCatalogPageState(), { wrapper: wrapper('/catalogo?q=caneca&cores=v1&personalizavel=1&mood=util&embalagem=1') });
    expect(result.current.activeFilters).toHaveLength(result.current.activeFilterCount);
    expect(result.current.activeFilters.map((item) => item.label)).toEqual(expect.arrayContaining(['Busca: caneca', 'Personalizável', 'Com embalagem']));
  });

  it('cada chip declara a origem e remove exatamente o proprio filtro', () => {
    const { result } = renderHook(() => ({ state: useCatalogPageState(), search: useLocation().search }), { wrapper: wrapper('/catalogo?q=caneca&personalizavel=1') });
    const chip = result.current.state.activeFilters.find((item) => item.key === 'personalizavel');
    expect(chip?.origin).toBe('Personalização');
    act(() => chip?.remove());
    expect(result.current.search).toBe('?q=caneca');
  });
});

describe('limpar filtros preserva a ordenacao (N-165)', () => {
  it('mantem a ordem escolhida e apaga so os filtros', () => {
    const { result } = renderHook(() => ({ state: useCatalogPageState(), search: useLocation().search }), { wrapper: wrapper('/catalogo?q=caneca&personalizavel=1&ordem=nome&pagina=2') });
    act(() => result.current.state.clearAll());
    expect(result.current.search).toBe('?ordem=nome');
    expect(result.current.state.activeFilterCount).toBe(0);
    expect(result.current.state.sort).toBe('nome');
  });
});

describe('painel de filtros no historico (N-168)', () => {
  it('abrir empilha uma entrada e o voltar fecha o painel', async () => {
    const { result } = renderHook(() => useCatalogPageState(), { wrapper: wrapper('/catalogo') });
    const before = window.history.length;
    act(() => result.current.setMobileFiltersOpen(true));
    expect(window.history.length).toBe(before + 1);
    act(() => { window.history.back(); });
    await waitFor(() => expect(result.current.mobileFiltersOpen).toBe(false));
  });
});

describe('total anunciado com filtros (N-172)', () => {
  it('acrescenta a contagem de filtros e usa singular quando é um', () => {
    expect(catalogResultsSummary({ loading: false, error: null, total: 1, activeFilterCount: 1 })).toBe('1 produto encontrado com 1 filtro ativo');
    expect(catalogResultsSummary({ loading: false, error: null, total: 32, activeFilterCount: 3 })).toBe('32 produtos encontrados com 3 filtros ativos');
    expect(catalogResultsSummary({ loading: false, error: null, total: 32, activeFilterCount: 0 })).toBe('32 produtos encontrados');
    expect(catalogResultsSummary({ loading: true, error: null, total: 0, activeFilterCount: 3 })).toBe('Buscando produtos…');
  });
});

describe('sinais do briefing como chips (N-174)', () => {
  it('cada sinal aplicado aparece como chip com origem Briefing e some ao remover', () => {
    const { result } = renderHook(() => ({ state: useCatalogPageState(), search: useLocation().search }), {
      wrapper: wrapper('/catalogo?clima=sustentavel&publico=equipe'),
    });
    const sinais = result.current.state.activeFilters.filter((item) => item.origin === 'Briefing' && item.key.startsWith('sinal-'));
    expect(sinais.length).toBeGreaterThan(0);
    const clima = sinais.find((item) => item.key.includes('mood'));
    expect(clima?.label).toContain('Clima');
    act(() => clima?.remove());
    expect(result.current.search).not.toContain('clima=');
  });
});

describe('vocabulario unico de categoria (N-175)', () => {
  it('migra o parametro antigo categoria para categorias', async () => {
    const { result } = renderHook(() => ({ state: useCatalogPageState(), search: useLocation().search }), { wrapper: wrapper('/catalogo?categoria=cat-1') });
    await waitFor(() => expect(result.current.search).toBe('?categorias=cat-1'));
  });
});

describe('rascunho do termo de busca (N-176)', () => {
  it('reidrata o campo com o rascunho quando a URL nao tem termo', async () => {
    writeSearchDraft('garrafa');
    const { result } = renderHook(() => ({ state: useCatalogPageState(), search: useLocation().search }), { wrapper: wrapper('/catalogo') });
    expect(result.current.search).toBe('');
    expect(result.current.state.searchInput).toBe('garrafa');
    writeSearchDraft('');
  });
});

describe('evento por dimensao de filtro (N-178)', () => {
  function collect() {
    const events: Array<{ name: string; properties: Record<string, unknown> }> = [];
    const listener = (event: Event) => {
      const detail = (event as CustomEvent<{ name: string; properties: Record<string, unknown> }>).detail;
      if (detail?.name === 'filter_changed') events.push(detail);
    };
    window.addEventListener('promo:analytics', listener);
    return { events, stop: () => window.removeEventListener('promo:analytics', listener) };
  }

  it('abrir o catalogo ja filtrado nao gera evento de mudanca', () => {
    const spy = collect();
    renderHook(() => useCatalogPageState(), { wrapper: wrapper('/catalogo?personalizavel=1') });
    expect(spy.events).toEqual([]);
    spy.stop();
  });

  it('remover o ultimo chip informa a dimensao e o total restante', () => {
    const { result } = renderHook(() => useCatalogPageState(), { wrapper: wrapper('/catalogo?personalizavel=1') });
    const spy = collect();
    const chip = result.current.activeFilters.find((item) => item.key === 'personalizavel');
    act(() => chip?.remove());
    expect(spy.events).toEqual([{ name: 'filter_changed', properties: { dimension: 'personalizavel', action: 'removed', active_filters: 0 } }]);
    spy.stop();
  });

  it('aplicar uma categoria informa dimensao aplicada e total', async () => {
    const { result } = renderHook(() => useCatalogPageState(), { wrapper: wrapper('/catalogo') });
    const spy = collect();
    act(() => result.current.toggleCategory('11111111-1111-1111-1111-111111111111'));
    // Navegar com `setParams` é assíncrono: o evento sai no render seguinte.
    await waitFor(() => expect(spy.events).toEqual([{ name: 'filter_changed', properties: { dimension: 'categoria', action: 'applied', active_filters: 1 } }]));
    spy.stop();
  });

  it('limpar varios filtros de uma vez vira um evento unico', () => {
    const { result } = renderHook(() => useCatalogPageState(), { wrapper: wrapper('/catalogo?q=caneca&personalizavel=1&embalagem=1') });
    const spy = collect();
    act(() => result.current.clearAll());
    expect(spy.events).toEqual([{ name: 'filter_changed', properties: { dimension: 'todos', action: 'cleared', active_filters: 0 } }]);
    spy.stop();
  });

  it('ordenar nao conta como filtro ativo', () => {
    const { result } = renderHook(() => useCatalogPageState(), { wrapper: wrapper('/catalogo') });
    const spy = collect();
    act(() => result.current.updateParams({ ordem: 'nome' }));
    expect(spy.events).toEqual([{ name: 'filter_changed', properties: { dimension: 'ordem', action: 'applied', active_filters: 0 } }]);
    spy.stop();
  });
});

describe('limite da comparação (E-099)', () => {
  const item = (id: string) => ({ id, name: id.toUpperCase() } as unknown as CatalogProduct);

  it('explica o limite ao acionar o quarto produto e limpa o aviso ao liberar vaga', () => {
    const { result } = renderHook(() => useCatalogPageState(), { wrapper: wrapper('/catalogo') });

    act(() => {
      result.current.toggleComparison(item('a'));
      result.current.toggleComparison(item('b'));
      result.current.toggleComparison(item('c'));
    });
    expect(result.current.comparison).toHaveLength(3);
    expect(result.current.comparisonNotice).toBe('');

    act(() => result.current.toggleComparison(item('d')));
    expect(result.current.comparison).toHaveLength(3);
    expect(result.current.comparisonNotice).toMatch(/até três produtos/);

    act(() => result.current.toggleComparison(item('c')));
    act(() => result.current.toggleComparison(item('d')));
    expect(result.current.comparison.map((entry) => entry.id)).toEqual(['a', 'b', 'd']);
    expect(result.current.comparisonNotice).toBe('');
  });
});

// Resgate: os testes abaixo provavam regras que seguem vivas em produção mas
// ficaram sem guarda. Os de histórico vêm do commit 8f8d1d0b (branch
// claude/feat-retorno-unico-261205-2130, N-016) e os de campanha do commit
// 351ac512 (PR 212), apagados na reescrita integral deste arquivo pela #497.
describe('histórico do radar (N-016)', () => {
  it('mudar de lugar empilha uma entrada no histórico', () => {
    for (const place of ['q', 'sku', 'categorias', 'nome', 'pagina', 'perfil']) {
      expect(catalogHistoryPolicy({ [place]: 'x' })).toBe('push');
    }
  });

  it('refinar o que está na tela substitui a entrada', () => {
    for (const refine of ['ordem', 'cores', 'material', 'embalagem', 'personalizavel']) {
      expect(catalogHistoryPolicy({ [refine]: 'x' })).toBe('replace');
    }
    // Refinar junto com mudar de lugar continua empilhando: o lugar manda.
    expect(catalogHistoryPolicy({ ordem: 'nome', q: 'caneca' })).toBe('push');
  });
});

describe('contexto de campanha no carrinho', () => {
  const render = (initial: string) => renderHook(
    () => ({ state: useCatalogPageState(), cart: useQuoteCart() }),
    { wrapper: wrapper(initial) },
  );

  it('sincroniza o contexto da campanha a partir da URL', async () => {
    const { result } = render('/catalogo?momento=onboarding&publico=colaboradores');
    await waitFor(() => expect(result.current.cart.campaign).toMatchObject({ source: 'finder', moment: 'onboarding', audience: 'colaboradores' }));
  });

  it('limpa o contexto do carrinho ao remover o último filtro de campanha na sessão', async () => {
    const { result } = render('/catalogo?momento=onboarding');
    await waitFor(() => expect(result.current.cart.campaign).toBeTruthy());
    act(() => result.current.state.clearAll());
    await waitFor(() => expect(result.current.cart.campaign).toBeUndefined());
  });

  it('preserva o contexto do carrinho na montagem sem recorte de campanha ativo', async () => {
    const { result } = render('/catalogo');
    act(() => result.current.cart.setCampaign({ source: 'feed', moment: 'onboarding' }));
    await waitFor(() => expect(result.current.cart.campaign).toMatchObject({ moment: 'onboarding' }));
    // Um refinamento qualquer força o efeito a rodar de novo; sem a guarda
    // `campaignActiveRef` o contexto vindo do feed ou do orçamento seria apagado aqui.
    act(() => result.current.state.updateParams({ ordem: 'nome' }));
    await waitFor(() => expect(result.current.state.sort).toBe('nome'));
    expect(result.current.cart.campaign).toMatchObject({ moment: 'onboarding' });
  });
});
