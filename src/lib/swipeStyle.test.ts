import { describe, expect, it } from 'vitest';
import type { CatalogProduct, Category } from '../types';
import { SWIPE_STYLES, swipeStyle } from './swipeStyle';

let sequence = 0;
function product(patch: Partial<CatalogProduct> = {}): CatalogProduct {
  sequence += 1;
  return {
    id: `p${sequence}`,
    name: `Produto ${sequence}`,
    sku: `SKU-${sequence}`,
    slug: `produto-${sequence}`,
    description: '',
    shortDescription: '',
    imageUrl: '',
    images: [],
    categoryId: null,
    mainCategoryId: null,
    brand: null,
    minQuantity: 1,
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
    dimensions: {},
    ...patch,
  } as CatalogProduct;
}

const CATEGORIES: Category[] = [
  { id: 'eletronicos', name: 'Eletrônicos', parentId: null },
  { id: 'canecas', name: 'Canecas', parentId: null },
  { id: 'cadernos', name: 'Cadernos', parentId: null },
  { id: 'kits', name: 'Kits', parentId: null },
];

describe('estilo da campanha (Z-115)', () => {
  it('nada salvo não recebe estilo (D01)', () => {
    expect(swipeStyle([], CATEGORIES)).toBeNull();
  });

  it('menos de três frentes fala de uso, não de estilo (D12)', () => {
    const saved = [
      product({ categoryId: 'canecas' }),
      product({ categoryId: 'canecas' }),
    ];
    const result = swipeStyle(saved, CATEGORIES);
    expect(result?.basis).toBe('uso');
    expect(result?.statement).toContain('Canecas');
    expect(result?.statement).not.toContain('tem cara de');
  });

  it('fala da campanha e cita a evidência, nunca da pessoa', () => {
    const saved = [
      product({ categoryId: 'eletronicos' }),
      product({ categoryId: 'canecas', materials: ['reciclado'] }),
      product({ categoryId: 'cadernos', materials: ['papel reciclado'] }),
    ];
    const result = swipeStyle(saved, CATEGORIES);
    expect(result?.basis).toBe('estilo');
    expect(result?.statement).toMatch(/^Sua campanha tem cara de/);
    expect(result?.statement).toMatch(/material reciclado|frente de tecnologia/);
    expect(result?.statement).not.toMatch(/você é|seu perfil|pessoa/i);
  });

  it('é determinístico e tem oito estilos sem nenhum negativo', () => {
    const saved = [
      product({ categoryId: 'eletronicos' }),
      product({ categoryId: 'canecas', materials: ['couro'] }),
      product({ categoryId: 'cadernos', materials: ['metal'] }),
    ];
    const first = swipeStyle(saved, CATEGORIES);
    const second = swipeStyle(saved, CATEGORIES);
    expect(second).toEqual(first);
    expect(SWIPE_STYLES).toHaveLength(8);
    const names = new Set(SWIPE_STYLES.map((style) => style.name));
    expect(names.size).toBe(8);
    for (const style of SWIPE_STYLES) {
      expect(style.name).not.toMatch(/ruim|sem graça|simples demais|básico demais/i);
    }
  });
});
