import { cleanup, render, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ProductPage from './ProductPage';
import { QuoteCartProvider } from '../context/QuoteCartContext';
import { observarMutacoes, textoEntrouDepoisDaRegiao } from '../test/mutationLog';

const mocks = vi.hoisted(() => ({ loading: false, product: null as Record<string, unknown> | null }));

vi.mock('../lib/hooks', () => ({
  useProduct: () => ({ data: mocks.product, loading: mocks.loading, error: null }),
  useCategories: () => ({ data: [], loading: false, error: null }),
  useCatalog: () => ({ data: { products: [], total: 0, page: 1, pageSize: 24 }, loading: false, error: null, stale: false }),
}));
vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../context/customerAuth', () => ({
  useCustomerAuth: () => ({ configured: true, loading: false, initializationFailed: false, user: null, identityEpoch: 0, retryInitialization: () => undefined, claimHistory: async () => 0, signOut: async () => undefined }),
}));

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/produto/mochila']}>
      <QuoteCartProvider>
        <Routes><Route path="/produto/:identifier" element={<ProductPage />} /></Routes>
      </QuoteCartProvider>
    </MemoryRouter>,
  );
}

function statusRegion() {
  return document.getElementById('product-load-status');
}

afterEach(cleanup);

describe('anúncio do carregamento da ficha do produto (E-102)', () => {
  beforeEach(() => {
    mocks.loading = false;
    mocks.product = {
      id: '11111111-1111-4111-8111-111111111111', name: 'Mochila', sku: 'MO-42', slug: 'mochila',
      description: '', shortDescription: '', imageUrl: '/m.webp', images: [], categoryId: null, mainCategoryId: null,
      brand: null, minQuantity: 50, isNew: false, isFeatured: false, isBestseller: false, isKit: false,
      allowsPersonalization: false, hasCommercialPackaging: false, colors: [], materials: [], dimensions: {},
    };
  });

  it('mantém a região de status montada e vazia quando a ficha já carregou', () => {
    renderPage();
    expect(statusRegion()).toHaveAttribute('role', 'status');
    expect(statusRegion()).toHaveTextContent('');
  });

  // E-102: caso real de abrir /produto/<slug> — useProduct já nasce com loading: true.
  it('abrindo a ficha já carregando, a região entra vazia e só depois recebe o texto', async () => {
    mocks.loading = true;
    mocks.product = null;
    const encerrar = observarMutacoes();
    renderPage();
    const regiao = statusRegion();
    await waitFor(() => expect(regiao).toHaveTextContent('Carregando produto…'));
    const registros = encerrar();
    expect(textoEntrouDepoisDaRegiao(registros, regiao)).toBe(true);
    // o esqueleto não é uma segunda região viva com o mesmo aviso
    expect(document.querySelectorAll('[role="status"]')).toHaveLength(1);
  });

  it('anuncia o carregamento na mesma região, sem esperar a ficha ficar pronta', async () => {
    const { rerender } = renderPage();
    const regiao = statusRegion();
    mocks.loading = true;
    mocks.product = null;
    rerender(
      <MemoryRouter initialEntries={['/produto/mochila']}>
        <QuoteCartProvider>
          <Routes><Route path="/produto/:identifier" element={<ProductPage />} /></Routes>
        </QuoteCartProvider>
      </MemoryRouter>,
    );
    expect(statusRegion()).toBe(regiao);
    await waitFor(() => expect(regiao).toHaveTextContent('Carregando produto…'));
    expect(document.querySelector('.product-loading')).toHaveAttribute('aria-busy', 'true');
  });
});
