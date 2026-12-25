import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ProductPage from './ProductPage';
import { QuoteCartProvider } from '../context/QuoteCartContext';

const mocks = vi.hoisted(() => ({
  product: {} as Record<string, unknown>,
  loadProductContent: vi.fn(),
}));

vi.mock('../lib/hooks', () => ({
  useProduct: () => ({ data: mocks.product, loading: false, error: null }),
  useCategories: () => ({ data: [], loading: false, error: null }),
  useCatalog: () => ({ data: { products: [], total: 0, page: 1, pageSize: 24 }, loading: false, error: null, stale: false }),
}));
vi.mock('../lib/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/analytics')>()),
  trackFunnelEvent: vi.fn(),
}));
vi.mock('../lib/productContent', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/productContent')>()),
  loadProductContent: (sku: string) => mocks.loadProductContent(sku),
}));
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

describe('vida do brinde e indice de uso na ficha (Z-123)', () => {
  beforeEach(() => {
    mocks.product = {
      id: '11111111-1111-4111-8111-111111111111', name: 'Mochila', sku: 'MO-42', slug: 'mochila',
      description: '', shortDescription: '', imageUrl: '/m.webp', images: [], categoryId: null, mainCategoryId: null,
      brand: null, minQuantity: 50, isNew: false, isFeatured: false, isBestseller: false, isKit: false,
      allowsPersonalization: false, hasCommercialPackaging: false, colors: [], materials: [], dimensions: {},
    };
    mocks.loadProductContent.mockReset();
  });

  it('nao mostra o bloco quando o SKU nao declara vida nem indice', async () => {
    mocks.loadProductContent.mockResolvedValue({ sku: 'MO-42', atualizadoEm: '2026-12-01' });
    renderPage();
    await screen.findByRole('heading', { name: 'Mochila' });
    expect(screen.queryByRole('heading', { name: 'Vida do brinde' })).not.toBeInTheDocument();
  });

  it('mostra indice 5 de 5 e os degraus quando o conteudo declara vida mensal', async () => {
    mocks.loadProductContent.mockResolvedValue({
      sku: 'MO-42',
      atualizadoEm: '2026-12-01',
      vidaDoBrinde: {
        resumo: 'Mochila que vira item de rotina.',
        umDia: 'Recebida no evento.',
        umMes: 'Segue em uso depois de um mes.',
      },
    });
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Vida do brinde' })).toBeInTheDocument();
    expect(screen.getByText('5 de 5 — vive na rotina (tempo de uso declarado pela curadoria)')).toBeInTheDocument();
    expect(screen.getByText('Segue em uso depois de um mes.')).toBeInTheDocument();
    expect(screen.queryByText('Na primeira semana')).not.toBeInTheDocument();
    expect(document.querySelectorAll('.product-life__dots .is-on')).toHaveLength(5);
  });

  it('o indiceDeUso do SKU vence o tempo de vida e a fonte aparece na frase', async () => {
    mocks.loadProductContent.mockResolvedValue({
      sku: 'MO-42',
      atualizadoEm: '2026-12-01',
      indiceDeUso: { valor: 3, fonte: 'asi' },
      vidaDoBrinde: { resumo: 'Curadoria: acompanha o trajeto.', umMes: 'Em uso depois de um mes.' },
    });
    renderPage();
    expect(await screen.findByText('3 de 5 — fica no primeiro dia (ASI 2026 (Advertising Specialty Institute))')).toBeInTheDocument();
    expect(document.querySelectorAll('.product-life__dots .is-on')).toHaveLength(3);
  });
});
