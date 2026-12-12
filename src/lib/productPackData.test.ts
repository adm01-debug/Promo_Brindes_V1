import { describe, expect, it } from 'vitest';
import type { CatalogProduct } from '../types';
import { buildPackData, packFields, packLeadTime, packMinQuantity, packTechniques } from './productPackData';

const PRODUCT: CatalogProduct = {
  id: 'p1', name: 'Caneca térmica 500 ml', sku: '02469', slug: 'caneca-termica',
  description: 'Caneca térmica em aço inox.', shortDescription: 'Mantém a bebida quente por mais tempo.',
  imageUrl: 'https://cdn.test/caneca.png', images: [], categoryId: 'c1', mainCategoryId: 'c1', brand: null,
  minQuantity: 50, isNew: false, isFeatured: false, isBestseller: false, isKit: false,
  allowsPersonalization: true, hasCommercialPackaging: false, engravingType: 'Marca laser',
  engravingDescription: null, packagingInfo: null, leadTimeDays: 12,
  colors: [{ name: 'Preto', hex: '#000000', imageUrl: 'https://cdn.test/caneca-preto.png' }],
  materials: ['Aço inox'], dimensions: { widthCm: 8, heightCm: 18, weightG: 320 },
};

describe('buildPackData', () => {
  it('leva ficha, prazo, mínimo e contato e deixa o preço fora', () => {
    const data = buildPackData({ product: PRODUCT, origin: 'https://promobrindes.com.br', generatedAt: new Date('2026-12-13T12:00:00.000Z') });
    expect(data.productPath).toBe('/produto/caneca-termica');
    expect(data.fields).toContainEqual({ label: 'Material', value: 'Aço inox' });
    expect(data.leadTime).toContain('12 dias úteis');
    expect(data.minQuantity).toBe('50 unidades');
    expect(JSON.stringify(data)).not.toMatch(/R\$/);
  });

  it('sem prazo na view usa a frase de consulta, nunca um número inventado', () => {
    expect(packLeadTime({ ...PRODUCT, leadTimeDays: null })).toContain('Consulte gravação e prazo');
  });

  it('produto de cor única sai com ela, e sem cor fica o aviso de definir com o time', () => {
    const single = buildPackData({ product: PRODUCT, origin: 'https://promobrindes.com.br' });
    expect(single.colorName).toBe('Preto');

    const many = buildPackData({
      product: { ...PRODUCT, colors: [{ name: 'Preto', hex: '#000000' }, { name: 'Azul', hex: '#0000ff' }] },
      origin: 'https://promobrindes.com.br',
    });
    expect(many.colorName).toBe('A definir com nosso time');
  });

  it('só lista campos que a view realmente tem', () => {
    const fields = packFields({ ...PRODUCT, materials: [], engravingType: null, engravingDescription: null, dimensions: {} });
    expect(fields).toContainEqual({ label: 'Personalização', value: 'Aceita sua marca' });
    expect(fields.some((field) => field.label === 'Medidas' || field.label === 'Material')).toBe(false);
  });

  it('mínimo de 1 unidade não vira campo e técnicas vêm da camada de conteúdo', () => {
    expect(packMinQuantity({ ...PRODUCT, minQuantity: 1 })).toBeNull();
    expect(packTechniques({ sku: '02469', atualizadoEm: '2026-12-01', tecnicas: [{ id: 'marca-laser', serveParaLogoPequeno: true }] }))
      .toEqual([{ name: 'Marca laser', note: 'funciona com logo pequeno' }]);
  });
});
