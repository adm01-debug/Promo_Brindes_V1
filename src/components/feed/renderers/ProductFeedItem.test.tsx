import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { CatalogProduct } from '../../../types';
import { ProductFeedItem } from './ProductFeedItem';

const track = vi.fn();
vi.mock('../../../lib/analytics', () => ({ trackFunnelEvent: (...args: unknown[]) => track(...args) }));
vi.mock('../../../context/quoteCart', () => ({
  useQuoteCart: () => ({ items: [], itemCount: 0, addProduct: vi.fn(), setDrawerOpen: vi.fn() }),
}));

const mocks = vi.hoisted(() => ({ active: null as { id: string | null; nome: string; logoAssetId: string | null; logoDataUrl: string | null } | null }));
vi.mock('../../../context/brandKit', () => ({ useBrandKit: () => ({ active: mocks.active }) }));

const mockup = vi.fn();
vi.mock('../../../lib/mockupFeed', () => ({ productMockup: (...args: unknown[]) => mockup(...args) }));

const product = {
  id: 'p1', name: 'Caneca térmica', sku: 'P-1', slug: 'caneca-termica',
  imageUrl: 'https://example.test/caneca.webp', shortDescription: 'Aço inox 500 ml',
  minQuantity: 50, colors: [], isNew: false, isFeatured: true, isBestseller: false,
  isKit: false, allowsPersonalization: true, mainCategoryId: null,
} as unknown as CatalogProduct;

const item = { kind: 'produto', id: 'i-1', product } as const;
const context = { index: 0, count: 1 };

function renderItem() {
  return render(<MemoryRouter><ProductFeedItem item={item} context={context} /></MemoryRouter>);
}

describe('ProductFeedItem (Z-246)', () => {
  it('não oferece "com minha marca" para quem ainda não tem logo', () => {
    mocks.active = null;
    renderItem();
    expect(screen.queryByRole('button', { name: /minha marca/i })).toBeNull();
  });

  it('liga a composição sob demanda e guarda o resultado em cache por SKU', async () => {
    mocks.active = { id: 'k1', nome: 'Marca X', logoAssetId: null, logoDataUrl: 'data:image/png;base64,AAA' };
    mockup.mockResolvedValue('data:image/jpeg;base64,COMPOSTO');
    renderItem();
    const toggle = screen.getByRole('button', { name: /Ver com a minha marca/i });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(mockup).not.toHaveBeenCalled();
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(screen.getByAltText('Caneca térmica')).toHaveAttribute('src', 'data:image/jpeg;base64,COMPOSTO'));
    expect(mockup).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith('mockup_create', { superficie: 'feed' });
    fireEvent.click(toggle);
    expect(screen.getByAltText('Caneca térmica')).toHaveAttribute('src', 'https://example.test/caneca.webp');
  });

  it('sem descrição: não promete personalização quando o produto não permite (PF-19)', () => {
    const semPersonalizacao = { ...product, shortDescription: '', allowsPersonalization: false } as unknown as CatalogProduct;
    const semTexto = { kind: 'produto', id: 'i-2', product: semPersonalizacao } as const;
    render(<MemoryRouter><ProductFeedItem item={semTexto} context={context} /></MemoryRouter>);
    expect(screen.queryByText(/Personalize este produto/i)).toBeNull();
    expect(screen.getByText(/Consulte nosso time de especialistas/i)).toBeInTheDocument();
  });

  it('sem descrição: manda personalizar quando o produto permite', () => {
    const comPersonalizacao = { ...product, shortDescription: '' } as unknown as CatalogProduct;
    const semTexto = { kind: 'produto', id: 'i-3', product: comPersonalizacao } as const;
    render(<MemoryRouter><ProductFeedItem item={semTexto} context={context} /></MemoryRouter>);
    expect(screen.getByText(/Personalize este produto/i)).toBeInTheDocument();
  });
});
