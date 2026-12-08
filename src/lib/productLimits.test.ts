import { describe, expect, it } from 'vitest';
import { productLimits } from './productLimits';
import type { CatalogProduct } from '../types';

const base: CatalogProduct = {
  id: 'p1', name: 'Caneca', sku: 'SKU-1', slug: 'caneca', description: '', shortDescription: '',
  imageUrl: '/x.webp', images: ['/x.webp'], categoryId: null, mainCategoryId: null, brand: null,
  minQuantity: 1, isNew: false, isFeatured: false, isBestseller: false, isKit: false,
  allowsPersonalization: false, hasCommercialPackaging: false,
  engravingType: null, engravingDescription: null, packagingInfo: null, leadTimeDays: null, colors: [], materials: [], dimensions: {},
};

describe('productLimits', () => {
  it('nao inventa limite quando o catalogo nao informou', () => {
    const limits = productLimits(base);
    expect(limits).toHaveLength(1);
    expect(limits[0]).toEqual({ label: 'Embalagem individual', value: 'A confirmar com nosso time' });
  });

  it('so mostra quantidade minima quando ela passa de 1 peca', () => {
    const limits = productLimits({ ...base, minQuantity: 50 });
    expect(limits[0]).toEqual({ label: 'Quantidade m\u00ednima', value: '50 pe\u00e7as' });
  });

  it('traduz o tipo de gravacao e mostra onde a marca aparece', () => {
    const limits = productLimits({
      ...base,
      allowsPersonalization: true,
      engravingType: 'Pad Printing',
      engravingDescription: 'Tampa e corpo, 1 cor',
    });
    expect(limits.map((l) => l.value)).toContain('Tampografia');
    expect(limits.map((l) => l.value)).toContain('Tampa e corpo, 1 cor');
  });

  it('desconhecido nao e traduzido a forca', () => {
    const limits = productLimits({ ...base, allowsPersonalization: true, engravingType: 'Bordado a mao' });
    expect(limits.map((l) => l.value)).toContain('Bordado a mao');
  });

  it('embalagem a confirmar carrega o dado do catalogo', () => {
    const limits = productLimits({ ...base, packagingInfo: 'Caixa kraft' });
    expect(limits[0]?.value).toBe('A confirmar \u2014 Caixa kraft');
  });

  it('prazo usa singular no dia 1', () => {
    const um = productLimits({ ...base, leadTimeDays: 1 }).find((l) => l.label === 'Prazo de produ\u00e7\u00e3o');
    const dois = productLimits({ ...base, leadTimeDays: 12 }).find((l) => l.label === 'Prazo de produ\u00e7\u00e3o');
    expect(um?.value).toBe('cerca de 1 dia \u00fatil');
    expect(dois?.value).toBe('cerca de 12 dias \u00fateis');
  });

  it('nao mostra prazo zero ou negativo', () => {
    expect(productLimits({ ...base, leadTimeDays: 0 }).some((l) => l.label === 'Prazo de produ\u00e7\u00e3o')).toBe(false);
    expect(productLimits({ ...base, leadTimeDays: -3 }).some((l) => l.label === 'Prazo de produ\u00e7\u00e3o')).toBe(false);
  });
});
