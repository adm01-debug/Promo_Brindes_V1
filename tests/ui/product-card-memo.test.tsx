import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { CatalogProduct } from '../../src/types';

vi.mock('../../src/context/quoteCart', () => ({ useQuoteCart: () => ({ items: [], setCampaign: vi.fn() }) }));

import { ProductCard, type ProductCardProps } from '../../src/components/ProductCard';

function product(id: string): CatalogProduct {
  return {
    id, name: id, sku: id, slug: id, description: '', shortDescription: '', imageUrl: '', images: [],
    categoryId: 'categoria', mainCategoryId: 'categoria', brand: null, minQuantity: 10,
    isNew: false, isFeatured: false, isBestseller: false, isKit: false, allowsPersonalization: false,
    hasCommercialPackaging: false, engravingType: null, engravingDescription: null, packagingInfo: null, leadTimeDays: null, colors: [], materials: [], dimensions: {},
  };
}

const comparison = (onToggle: () => void): NonNullable<ProductCardProps['comparison']> => ({
  selected: false, disabled: false, onToggle, controlId: 'compare-a',
});

/**
 * E-125: sem `memo`, as 24 fichas da página re-renderizavam a cada tecla
 * digitada na busca. Com `memo`, re-renderizar o pai com as mesmas props não
 * toca a árvore do cartão.
 */
describe('E-125: o cartão é memoizado', () => {
  it('exporta um componente memo, não a função crua', () => {
    // `memo` devolve um objeto com `$$typeof` próprio; componente comum é função.
    expect(ProductCard).toHaveProperty('$$typeof');
    expect(typeof ProductCard).not.toBe('function');
  });

  it('pai re-renderizado com as mesmas props mantém o cartão vivo e funcional', () => {
    const value = product('a');
    const onToggle = vi.fn();
    const props = { product: value, categoryName: 'Categoria', comparison: comparison(onToggle) };
    const tree = () => (<MemoryRouter><ProductCard {...props} /></MemoryRouter>);
    const view = render(tree());
    const before = view.container.querySelector('.product-card');
    const renders = view.container.innerHTML;
    view.rerender(tree());
    const after = view.container.querySelector('.product-card');
    expect(after).toBe(before);
    expect(view.container.innerHTML).toBe(renders);
    view.container.querySelector<HTMLButtonElement>('#compare-a')?.click();
    expect(onToggle).toHaveBeenCalledTimes(1);
    view.unmount();
  });
});
