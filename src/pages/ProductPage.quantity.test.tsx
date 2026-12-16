import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ProductPage from './ProductPage';
import { QuoteCartProvider } from '../context/QuoteCartContext';

const mocks = vi.hoisted(() => ({ product: {} as Record<string, unknown> }));

vi.mock('../lib/hooks', () => ({
  useProduct: () => ({ data: mocks.product, loading: false, error: null }),
  useCategories: () => ({ data: [], loading: false, error: null }),
  useCatalog: () => ({ data: { products: [], total: 0, page: 1, pageSize: 24 }, loading: false, error: null, stale: false }),
}));
vi.mock('../lib/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/analytics')>()),
  trackFunnelEvent: vi.fn(),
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

describe('quantidade estimada na ficha do produto (CA 057)', () => {
  beforeEach(() => {
    mocks.product = {
      id: '11111111-1111-4111-8111-111111111111', name: 'Mochila', sku: 'MO-42', slug: 'mochila',
      description: '', shortDescription: '', imageUrl: '/m.webp', images: [], categoryId: null, mainCategoryId: null,
      brand: null, minQuantity: 50, isNew: false, isFeatured: false, isBestseller: false, isKit: false,
      allowsPersonalization: false, hasCommercialPackaging: false, colors: [], materials: [], dimensions: {},
    };
  });

  it('explica quando a quantidade digitada fica abaixo do minimo', () => {
    renderPage();
    const input = screen.getByLabelText('Quantidade estimada');
    fireEvent.change(input, { target: { value: '10' } });
    fireEvent.blur(input);
    expect(input).toHaveValue(50);
    expect(document.getElementById('product-quantity-adjustment')).toHaveTextContent(/minimo deste item: 50/i);
  });

  it('nao anuncia ajuste quando a quantidade e aceita', () => {
    renderPage();
    const input = screen.getByLabelText('Quantidade estimada');
    fireEvent.change(input, { target: { value: '300' } });
    fireEvent.blur(input);
    expect(input).toHaveValue(300);
    expect(document.getElementById('product-quantity-adjustment')).toBeNull();
  });
});
