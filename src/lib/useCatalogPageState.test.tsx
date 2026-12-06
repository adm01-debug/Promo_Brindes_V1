// N-057: quem chega do filtro de data comemorativa vê a data como filtro aplicado.
import { act, renderHook } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { ReactNode } from 'react';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { QuoteCartProvider } from '../context/QuoteCartContext';
import { useCatalogPageState } from './useCatalogPageState';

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
