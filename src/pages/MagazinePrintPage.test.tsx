import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MagazinePrintPage from './MagazinePrintPage';

const mocks = vi.hoisted(() => ({ track: vi.fn(), fetchProductsByIds: vi.fn(), fetchPersistent: vi.fn(), fetchPriceBands: vi.fn() }));

vi.mock('../lib/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/analytics')>()),
  trackFunnelEvent: mocks.track,
}));
vi.mock('../lib/catalog', () => ({ fetchProductsByIds: mocks.fetchProductsByIds }));
vi.mock('../lib/siteFeatureFlags', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/siteFeatureFlags')>()),
  persistentSharedSelectionsEnabled: true,
}));
vi.mock('../lib/sharedSelection', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/sharedSelection')>()),
  fetchPersistentSharedSelection: mocks.fetchPersistent,
}));
vi.mock('../lib/pg4/pricing/priceBands', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/pg4/pricing/priceBands')>()),
  fetchPriceBands: mocks.fetchPriceBands,
}));

const token = '11111111-1111-4111-8111-111111111111';

const product = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Mochila', sku: 'SK-1', slug: 'mochila',
  description: '', shortDescription: '', imageUrl: '/foto.webp', images: [], categoryId: null,
  mainCategoryId: null, brand: null, minQuantity: 50, isNew: false, isFeatured: false,
  isBestseller: false, isKit: false, allowsPersonalization: false, hasCommercialPackaging: false,
  engravingType: null, engravingDescription: null, packagingInfo: null, leadTimeDays: null,
  colors: [], materials: [], dimensions: {},
};

describe('MagazinePrintPage (Z-192)', () => {
  beforeEach(() => {
    mocks.track.mockClear();
    mocks.fetchPersistent.mockReset();
    mocks.fetchProductsByIds.mockReset();
    window.print = vi.fn();
  });

  function renderPrint() {
    return render(
      <MemoryRouter initialEntries={[`/revista/${token}/imprimir?modelo=editorial`]}>
        <Routes>
          <Route path="/revista/:token/imprimir" element={<MagazinePrintPage />} />
        </Routes>
      </MemoryRouter>,
    );
  }

  it('entrega todas as páginas em sequência e volta para o leitor', async () => {
    mocks.fetchPersistent.mockResolvedValue({ expiresAt: '', items: [{ id: product.id, q: 10 }] });
    mocks.fetchProductsByIds.mockResolvedValue([product]);

    renderPrint();

    await screen.findByRole('heading', { level: 1, name: /Revista Promo Brindes/i });
    expect(document.querySelectorAll('.magazine-sheet')).toHaveLength(3);
    expect(screen.getByRole('link', { name: 'Voltar à revista' })).toHaveAttribute('href', `/revista/${token}?modelo=editorial`);
    expect(screen.getByText('3 páginas em A4')).toBeInTheDocument();
  });

  it('não leva a soma estimada para a impressão nem consulta preço (Z-157)', async () => {
    mocks.fetchPriceBands.mockResolvedValue([{ quantidade: 100, moeda: 'BRL', aPartirDe: 50, validoAte: null }]);
    mocks.fetchPersistent.mockResolvedValue({ expiresAt: '', items: [{ id: product.id, q: 100 }] });
    mocks.fetchProductsByIds.mockResolvedValue([product]);

    renderPrint();

    expect(await screen.findByRole('region', { name: 'Última página da revista' })).toHaveTextContent('100 unidades');
    expect(screen.queryByText('Soma estimada')).not.toBeInTheDocument();
    expect(mocks.fetchPriceBands).not.toHaveBeenCalled();
  });

  it('imprime contando as páginas no analytics', async () => {
    mocks.fetchPersistent.mockResolvedValue({ expiresAt: '', items: [{ id: product.id, q: 10 }] });
    mocks.fetchProductsByIds.mockResolvedValue([product]);

    renderPrint();

    await userEvent.click(await screen.findByRole('button', { name: 'Imprimir ou salvar PDF' }));
    await waitFor(() => expect(window.print).toHaveBeenCalled(), { timeout: 5000 });
    expect(mocks.track).toHaveBeenCalledWith('magazine_print', { pages: 3 });
  });
});