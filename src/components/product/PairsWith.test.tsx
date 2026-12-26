import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

// So a rede e trocada: a consulta real do catalogo decide por qual coluna buscar.
const { productRest } = vi.hoisted(() => ({ productRest: vi.fn() }));
vi.mock('../../lib/catalogTransport', async (original) => ({
  ...(await original<typeof import('../../lib/catalogTransport')>()),
  productRest,
}));

const { PairsWith } = await import('./PairsWith');

function renderPairs(skus: string[]) {
  return render(<MemoryRouter><PairsWith skus={skus} /></MemoryRouter>);
}

/** Catalogo ficticio em que, como no real, o slug nunca e igual ao codigo. */
const CATALOGO = [
  { id: 'id-1', sku: '08004', slug: 'caixa-de-som-08004', name: 'Caixa' },
  { id: 'id-2', sku: '00708P', slug: 'caneta-base-p-celular', name: 'Caneca' },
];

function responderComoPostgrest(params: URLSearchParams) {
  let data = CATALOGO;
  for (const coluna of ['id', 'sku', 'slug'] as const) {
    const filtro = params.get(coluna);
    if (!filtro) continue;
    const aceitos = filtro.startsWith('in.(') ? filtro.slice(4, -1).split(',') : [filtro.slice('eq.'.length)];
    data = data.filter((row) => aceitos.includes(row[coluna]));
  }
  return Promise.resolve({ data, total: data.length });
}

describe('PairsWith', () => {
  beforeEach(() => { productRest.mockReset().mockImplementation(responderComoPostgrest); });

  it('acha os produtos pelo codigo, na ordem da curadoria, e leva os slugs para o kit', async () => {
    renderPairs(['00708P', '08004']);
    expect(await screen.findByRole('heading', { name: /sugest[ãa]o de pe[çc]as para o mesmo kit/i })).toBeInTheDocument();
    expect(screen.getAllByText(/^Cód\./).map((item) => item.textContent)).toEqual(['Cód. 00708P', 'Cód. 08004']);
    expect(screen.getByRole('link', { name: /montar kit com esses/i }))
      .toHaveAttribute('href', '/montar-kit?itens=caneta-base-p-celular,caixa-de-som-08004');
  });

  it('SKU fora do catálogo some e, sobrando um, o bloco inteiro desaparece', async () => {
    renderPairs(['08004', 'MORTO-9']);
    await waitFor(() => expect(productRest).toHaveBeenCalled());
    await act(async () => { await Promise.all(productRest.mock.results.map((result) => result.value)); });
    expect(screen.queryByText('Caixa')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /sugest[ãa]o de pe[çc]as/i })).not.toBeInTheDocument();
  });
});
