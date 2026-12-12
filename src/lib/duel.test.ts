import { describe, expect, it } from 'vitest';
import { duelProducts } from './duel';
import type { CatalogProduct } from '../types';

function product(overrides: Partial<CatalogProduct> = {}): CatalogProduct {
  return {
    id: 'p1',
    name: 'Caneca A',
    sku: 'SKU-1',
    slug: 'caneca-a',
    description: '',
    shortDescription: '',
    imageUrl: '',
    images: [],
    categoryId: null,
    mainCategoryId: null,
    brand: null,
    minQuantity: 50,
    isNew: false,
    isFeatured: false,
    isBestseller: false,
    isKit: false,
    allowsPersonalization: true,
    hasCommercialPackaging: false,
    engravingType: null,
    engravingDescription: null,
    packagingInfo: null,
    leadTimeDays: null,
    colors: [],
    materials: [],
    dimensions: {},
    ...overrides,
  };
}

describe('duelo de brindes', () => {
  it('prefere quem aceita o volume da campanha', () => {
    const small = product({ id: 'p1', name: 'Caneca pequena', minQuantity: 50 });
    const large = product({ id: 'p2', name: 'Caneca grande', minQuantity: 500, slug: 'caneca-grande' });
    const result = duelProducts(small, large, { quantity: 100 });
    expect(result.winner?.id).toBe('p1');
    expect(result.tie).toBe(false);
    expect(result.headline).toContain('Caneca pequena leva');
    expect(result.headline).toContain('100 un.');
    expect(result.reasons.join(' ')).toContain('sem pedir mínimo maior');
  });

  it('desempata por personalização e técnica publicadas', () => {
    const plain = product({ id: 'p1', name: 'Simples', allowsPersonalization: false, engravingType: null });
    const custom = product({ id: 'p2', name: 'Gravada', slug: 'gravada', engravingType: 'Laser' });
    const result = duelProducts(plain, custom);
    expect(result.winner?.id).toBe('p2');
    expect(result.reasons).toContain('tem personalização publicada no catálogo');
    expect(result.reasons).toContain('tem técnica de gravação publicada');
  });

  it('admite empate', () => {
    const a = product({ id: 'p1', name: 'Igual A' });
    const b = product({ id: 'p2', name: 'Igual B', slug: 'igual-b' });
    const result = duelProducts(a, b);
    expect(result.tie).toBe(true);
    expect(result.winner).toBeNull();
    expect(result.headline).toContain('Empate técnico');
    expect(result.reasons).toEqual([]);
  });

  it('sem volume informado não pontua quantidade mínima', () => {
    const a = product({ id: 'p1', name: 'A', minQuantity: 10 });
    const b = product({ id: 'p2', name: 'B', slug: 'b', minQuantity: 900, allowsPersonalization: false });
    const withoutQuantity = duelProducts(a, b);
    expect(withoutQuantity.winner?.id).toBe('p1');
    expect(withoutQuantity.reasons.join(' ')).not.toContain('mínimo maior');
  });

  it('limita a lista de motivos a três', () => {
    const a = product({ id: 'p1', name: 'Cheia', isBestseller: true, engravingType: 'UV', colors: [{ name: 'Preto', hex: '#000' }, { name: 'Branco', hex: '#fff' }], materials: ['Cerâmica'] });
    const b = product({ id: 'p2', name: 'Vazia', slug: 'vazia', allowsPersonalization: false });
    const result = duelProducts(a, b);
    expect(result.winner?.id).toBe('p1');
    expect(result.reasons.length).toBeLessThanOrEqual(3);
  });
});