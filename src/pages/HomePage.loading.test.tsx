import { cleanup, render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HomePage from './HomePage';
import { observarMutacoes, textoEntrouDepoisDaRegiao } from '../test/mutationLog';

const mocks = vi.hoisted(() => ({ categoriesLoading: false }));

vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../components/ConversationForm', () => ({ ConversationForm: () => null }));
vi.mock('../components/CampaignFinder', () => ({ CampaignFinder: () => null }));
vi.mock('../components/SearchAutocomplete', () => ({ SearchAutocomplete: () => null }));

vi.mock('../lib/hooks', () => ({
  useCategories: () => ({ data: [], loading: mocks.categoriesLoading, error: null }),
  useAllCategories: () => ({ data: [], loading: mocks.categoriesLoading, error: null }),
  useCatalog: () => ({ data: { products: [], total: 0, page: 1, pageSize: 8 }, loading: false, error: null }),
}));

function renderHome() {
  window.history.replaceState({}, '', '/');
  return render(<MemoryRouter initialEntries={['/']}><HomePage /></MemoryRouter>);
}

function statusRegion(container: HTMLElement) {
  return container.querySelector('.category-section p[role="status"]');
}

afterEach(cleanup);

describe('anúncio do carregamento de categorias na home (E-102)', () => {
  beforeEach(() => {
    mocks.categoriesLoading = false;
  });

  it('mantém a região de status montada e vazia antes de haver mensagem', () => {
    const { container } = renderHome();
    expect(statusRegion(container)).toHaveTextContent('');
  });

  // E-102: caso real de abrir a home — useCategories já nasce com loading: true.
  it('abrindo a home com as categorias já carregando, a região entra vazia e só depois recebe o texto', async () => {
    mocks.categoriesLoading = true;
    const encerrar = observarMutacoes();
    const { container } = renderHome();
    const regiao = statusRegion(container);
    await waitFor(() => expect(regiao).toHaveTextContent('Carregando categorias…'));
    const registros = encerrar();
    expect(textoEntrouDepoisDaRegiao(registros, regiao)).toBe(true);
  });

  it('anuncia o carregamento na mesma região e marca a grade como ocupada', async () => {
    const { container, rerender } = renderHome();
    const regiao = statusRegion(container);
    mocks.categoriesLoading = true;
    rerender(<MemoryRouter initialEntries={['/']}><HomePage /></MemoryRouter>);
    expect(statusRegion(container)).toBe(regiao);
    await waitFor(() => expect(regiao).toHaveTextContent('Carregando categorias…'));
    expect(container.querySelector('.category-grid')).toHaveAttribute('aria-busy', 'true');
  });
});
