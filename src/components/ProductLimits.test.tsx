import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ProductLimits } from './ProductLimits';
import type { CatalogProduct } from '../types';

const product: CatalogProduct = {
  id: 'p1', name: 'Garrafa', sku: 'SKU-9', slug: 'garrafa', description: '', shortDescription: '',
  imageUrl: '/x.webp', images: ['/x.webp'], categoryId: null, mainCategoryId: null, brand: null,
  minQuantity: 24, isNew: false, isFeatured: false, isBestseller: false, isKit: false,
  allowsPersonalization: true, hasCommercialPackaging: true,
  engravingType: 'Laser', engravingDescription: 'Corpo, face frontal', packagingInfo: 'Caixa individual', leadTimeDays: 15,
  colors: [], materials: [], dimensions: {},
};

describe('ProductLimits', () => {
  it('mostra os limites que o item realmente tem, ligados por dt/dd', () => {
    render(<ProductLimits product={product} />);
    expect(screen.getByRole('heading', { name: /o que este item tem de limite/i })).toBeInTheDocument();
    const termos = screen.getAllByRole('term').map((n) => n.textContent);
    expect(termos).toEqual(['Quantidade mínima', 'Personalização', 'Onde a marca aparece', 'Embalagem individual', 'Prazo de produção']);
    expect(screen.getByText('Corpo, face frontal')).toBeInTheDocument();
  });

  it('nao renderiza nada quando nao ha limite algum a declarar', () => {
    const { container } = render(<ProductLimits product={{ ...product, minQuantity: 1, allowsPersonalization: false, hasCommercialPackaging: true, packagingInfo: null, leadTimeDays: null }} />);
    expect(container.querySelector('.product-limits')).not.toBeNull();
    expect(screen.queryByText(/prazo/i)).not.toBeInTheDocument();
  });
});
