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

describe('vídeo curto de uso na ficha (Z-067)', () => {
  beforeEach(() => {
    mocks.product = {
      id: '11111111-1111-4111-8111-111111111111', name: 'Mochila', sku: 'MO-42', slug: 'mochila',
      description: '', shortDescription: '', imageUrl: '/m.webp', images: [], categoryId: null, mainCategoryId: null,
      brand: null, minQuantity: 50, isNew: false, isFeatured: false, isBestseller: false, isKit: false,
      allowsPersonalization: false, hasCommercialPackaging: false, colors: [], materials: [], dimensions: {},
    };
    mocks.loadProductContent.mockReset();
  });

  it('não mostra bloco de vídeo quando o SKU não tem conteúdo editorial', async () => {
    mocks.loadProductContent.mockResolvedValue(null);
    renderPage();
    await screen.findByRole('heading', { name: 'Mochila' });
    expect(screen.queryByRole('heading', { name: 'O brinde em uso' })).not.toBeInTheDocument();
    expect(document.querySelector('video')).toBeNull();
  });

  it('mostra o vídeo de uso quando o SKU tem vídeo publicado', async () => {
    mocks.loadProductContent.mockResolvedValue({
      sku: 'MO-42',
      atualizadoEm: '2026-12-01',
      videoUso: { mp4: '/videos/MO-42.mp4', poster: '/images/MO-42.jpg', legenda: 'Mochila carregada no trajeto.' },
    });
    renderPage();
    expect(await screen.findByRole('heading', { name: 'O brinde em uso' })).toBeInTheDocument();
    const video = document.querySelector('video');
    expect(video).not.toBeNull();
    expect(video?.getAttribute('src')).toBe('/videos/MO-42.mp4');
    expect(screen.getByText('Mochila carregada no trajeto.')).toBeInTheDocument();
    expect(mocks.loadProductContent).toHaveBeenCalledWith('MO-42');
  });
});