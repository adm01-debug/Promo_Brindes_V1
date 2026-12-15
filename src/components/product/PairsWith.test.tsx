import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { CatalogProduct } from '../../types';

const { fetchProduct } = vi.hoisted(() => ({ fetchProduct: vi.fn() }));
vi.mock('../../lib/catalog', () => ({ fetchProduct }));

const { PairsWith } = await import('./PairsWith');

function produto(sku: string, name: string): CatalogProduct {
  return {
    id: `id-${sku}`, name, sku, slug: `slug-${sku}`, description: '', shortDescription: '',
    imageUrl: `https://cdn.test/${sku}.png`, images: [], categoryId: null, mainCategoryId: null, brand: null,
    minQuantity: 50, isNew: false, isFeatured: false, isBestseller: false, isKit: false, allowsPersonalization: false,
    hasCommercialPackaging: false, engravingType: null, engravingDescription: null, packagingInfo: null, leadTimeDays: 10,
    colors: [], materials: [], dimensions: {},
  };
}

function renderPairs(skus: string[]) {
  return render(<MemoryRouter><PairsWith skus={skus} /></MemoryRouter>);
}

describe('PairsWith', () => {
  beforeEach(() => fetchProduct.mockReset());

  it('mostra a curadoria e leva os SKUs vivos para o kit', async () => {
    fetchProduct.mockImplementation(async (sku: string) => (sku === 'AAA-1' ? produto('AAA-1', 'Caneca') : produto('BBB-2', 'Caixa')));
    renderPairs(['AAA-1', 'BBB-2']);
    await waitFor(() => expect(screen.getByRole('heading', { name: /quem recebe costuma ganhar estes juntos/i })).toBeInTheDocument());
    expect(screen.getByText('Caneca')).toBeInTheDocument();
    expect(screen.getByText('Caixa')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /montar kit com esses/i })).toHaveAttribute('href', '/montar-kit?itens=AAA-1,BBB-2');
  });

  it('SKU fora do catálogo some e, sobrando um, o bloco inteiro desaparece', async () => {
    fetchProduct.mockImplementation(async (sku: string) => (sku === 'AAA-1' ? produto('AAA-1', 'Caneca') : null));
    renderPairs(['AAA-1', 'MORTO-9']);
    await waitFor(() => expect(fetchProduct).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByText('Caneca')).not.toBeInTheDocument());
    expect(screen.queryByRole('heading', { name: /combina com/i })).not.toBeInTheDocument();
  });
});
