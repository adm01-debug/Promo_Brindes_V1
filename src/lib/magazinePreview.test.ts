import { describe, expect, it } from 'vitest';
import { previewItemFromProduct, previewItemsFromProducts } from './magazinePreview';
import type { CatalogProduct } from '../types';

function product(overrides: Partial<CatalogProduct> & { id: string }): CatalogProduct {
  return {
    name: `Produto ${overrides.id}`,
    sku: `SKU-${overrides.id}`,
    slug: `produto-${overrides.id}`,
    description: '',
    shortDescription: '',
    imageUrl: `/p-${overrides.id}.webp`,
    images: [],
    categoryId: 'cat-1',
    mainCategoryId: null,
    brand: null,
    minQuantity: 100,
    isNew: false,
    isFeatured: false,
    isBestseller: false,
    isKit: false,
    allowsPersonalization: false,
    hasCommercialPackaging: false,
    engravingType: null,
    engravingDescription: null,
    packagingInfo: null,
    leadTimeDays: null,
    colors: [],
    materials: [],
    ...overrides,
  } as unknown as CatalogProduct;
}

describe('prévia da revista a partir do catálogo (Z-195)', () => {
  it('leva para a revista os campos que a página imprime', () => {
    const item = previewItemFromProduct(product({ id: 'p1', name: 'Mochila Aurora', sku: 'MO-42' }));
    expect(item).toMatchObject({
      key: 'p1::sem-cor',
      productId: 'p1',
      slug: 'produto-p1',
      name: 'Mochila Aurora',
      sku: 'MO-42',
      imageUrl: '/p-p1.webp',
      quantity: 100,
      minQuantity: 100,
    });
  });

  it('usa a categoria principal quando existe e a categoria simples quando não', () => {
    expect(previewItemFromProduct(product({ id: 'p1', mainCategoryId: 'principal' })).categoryId).toBe('principal');
    expect(previewItemFromProduct(product({ id: 'p1' })).categoryId).toBe('cat-1');
  });

  it('respeita a quantidade mínima do produto', () => {
    const item = previewItemFromProduct(product({ id: 'p1', minQuantity: 500 }), 1);
    expect(item.quantity).toBe(500);
  });

  it('pinta a foto da cor escolhida e segue a chave do carrinho', () => {
    const item = previewItemFromProduct(product({ id: 'p1' }), 100, {
      name: 'Azul',
      hex: '#0044cc',
      imageUrl: '/azul.webp',
    });
    expect(item.key).toBe('p1::azul');
    expect(item.colorName).toBe('Azul');
    expect(item.colorHex).toBe('#0044cc');
    expect(item.imageUrl).toBe('/azul.webp');
  });

  it('mantém a ordem dos produtos e não repete o mesmo produto', () => {
    const items = previewItemsFromProducts([
      product({ id: 'p1' }),
      product({ id: 'p2' }),
      product({ id: 'p1' }),
      null,
      undefined,
      product({ id: 'p3' }),
    ]);
    expect(items.map((item) => item.productId)).toEqual(['p1', 'p2', 'p3']);
  });

  it('aceita a quantidade que a página escolher', () => {
    const items = previewItemsFromProducts([product({ id: 'p1', minQuantity: 10 })], () => 42);
    expect(items[0]?.quantity).toBe(42);
  });
});
