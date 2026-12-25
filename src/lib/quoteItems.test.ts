import { describe, expect, it } from 'vitest';
import { describeRepeatQuantityChanges, normalizeQuoteItems, normalizeQuoteItemsForTransmission, normalizeQuoteReason, reconcileHistoricalQuoteItems } from './quoteItems';
import type { CatalogProduct, QuoteItem } from '../types';

const item: QuoteItem = {
  key: '11111111-1111-4111-8111-111111111111::variante-azul-antigo',
  productId: '11111111-1111-4111-8111-111111111111',
  slug: 'produto-antigo', name: 'Produto antigo', sku: 'OLD-1', imageUrl: '/antiga.webp',
  quantity: 40, minQuantity: 10, variantId: 'azul-antigo', colorName: 'Azul antigo',
};

const product: CatalogProduct = {
  id: item.productId, slug: 'produto-atual', name: 'Produto atual', sku: 'NEW-1',
  description: '', shortDescription: '', imageUrl: '/atual.webp', images: ['/atual.webp'],
  categoryId: null, mainCategoryId: null, brand: null, minQuantity: 50,
  isNew: false, isFeatured: false, isBestseller: false, isKit: false,
  allowsPersonalization: true, hasCommercialPackaging: false, engravingType: null, engravingDescription: null, packagingInfo: null, leadTimeDays: null,
  colors: [{ variantId: 'azul-atual', name: 'Azul', hex: '#0047ab' }], materials: [], dimensions: {},
};

describe('revalidação de itens históricos', () => {
  it('preserva referência removida como bloqueio visível', () => {
    expect(reconcileHistoricalQuoteItems([item], [product])[0]).toMatchObject({
      name: 'Produto atual', sku: 'NEW-1', minQuantity: 50, quantity: 50,
      variantId: 'azul-antigo', variantUnavailable: true,
    });
  });

  it('marca produto removido sem apagá-lo silenciosamente', () => {
    expect(reconcileHistoricalQuoteItems([item], [])[0]).toMatchObject({
      productId: item.productId, productUnavailable: true,
    });
  });

  it('mantém os marcadores ao normalizar armazenamento local', () => {
    expect(normalizeQuoteItems([{ ...item, variantUnavailable: true, productUnavailable: true }])[0]).toMatchObject({
      variantUnavailable: true, productUnavailable: true,
    });
  });

  it('preserva a categoria ao normalizar o armazenamento, para a barra de progresso (Z-108/Z-109) contar frentes após reler do localStorage', () => {
    const [normalized] = normalizeQuoteItems([{ ...item, categoryId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' }]);
    expect(normalized).toMatchObject({ categoryId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' });
  });

  it('descarta categoria que não é um UUID válido', () => {
    const [normalized] = normalizeQuoteItems([{ ...item, categoryId: 'não-é-uuid' }]);
    expect(normalized).not.toHaveProperty('categoryId');
  });

  it('não restaura um kit unitário ou com metadados divergentes como composição válida', () => {
    const kit = { kitGroupId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', kitName: 'Kit', kitQuantity: 40, unitsPerKit: 1 };
    const [standalone] = normalizeQuoteItems([{ ...item, quantity: 40, ...kit }]);
    expect(standalone).not.toHaveProperty('kitGroupId');
    expect(() => normalizeQuoteItemsForTransmission([{ ...item, quantity: 41, ...kit }])).toThrow('composição inválida');
  });

  it('recusa controles invisíveis em nomes públicos de kit', () => {
    const kit = { kitGroupId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', kitName: 'Kit\u202Egpj.exe', kitQuantity: 40, unitsPerKit: 1 };
    expect(() => normalizeQuoteItemsForTransmission([{ ...item, ...kit }, { ...item, productId: '22222222-2222-4222-8222-222222222222', key: 'second', ...kit }])).toThrow('composição inválida');
  });

  it('falha fechado quando a transmissão precisaria arredondar ou limitar quantidade', () => {
    expect(() => normalizeQuoteItemsForTransmission([{ ...item, quantity: 10.5 }])).toThrow('itens inválidos');
    expect(() => normalizeQuoteItemsForTransmission([{ ...item, quantity: 2_000_000 }])).toThrow('itens inválidos');
  });
});

describe('motivo do item (Z-073)', () => {
  it('guarda o motivo na seleção local, sem espaços sobrando', () => {
    expect(normalizeQuoteItems([{ ...item, motivo: '  Cabe na   verba  ' }])[0]?.motivo).toBe('Cabe na verba');
  });

  it('corta o motivo em 80 caracteres e descarta o que não é texto', () => {
    expect(normalizeQuoteReason('x'.repeat(120))).toHaveLength(80);
    expect(normalizeQuoteReason(42)).toBeUndefined();
    expect(normalizeQuoteReason('   ')).toBeUndefined();
    expect(normalizeQuoteReason('texto\u202Eescondido')).toBeUndefined();
  });

  it('não transmite o motivo: o pedido continua com o contrato de itens', () => {
    const transmitted = normalizeQuoteItemsForTransmission([{ ...item, motivo: 'Bonito de dar' }]);
    expect(transmitted[0]).not.toHaveProperty('motivo');
  });
});

describe('quantidades ajustadas ao repetir (PF-43)', () => {
  it('mostra o que o catalogo atual mudou em vez de esconder o ajuste', () => {
    const reconciled = reconcileHistoricalQuoteItems([item], [product]);
    const changes = describeRepeatQuantityChanges([item], reconciled);
    expect(changes).toEqual([{ name: 'Produto atual', from: 40, to: 50 }]);
  });

  it('nao gera aviso quando a quantidade se mantem', () => {
    const reconciled = reconcileHistoricalQuoteItems([item], [product]);
    expect(describeRepeatQuantityChanges(reconciled, reconciled)).toEqual([]);
  });
});

describe('caixa e recado do kit no item do orçamento (Z-174)', () => {
  const kitItem: QuoteItem = {
    ...item,
    kitGroupId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', kitName: 'Kit boas-vindas',
    kitQuantity: 10, unitsPerKit: 2, quantity: 20,
    kitBoxName: '  Caixa padrão  ', kitMessage: `  ${'m'.repeat(160)}  `, kitCustomPackaging: true,
  };
  const kitPartner: QuoteItem = {
    ...kitItem, key: '22222222-2222-4222-8222-222222222222::sem-cor',
    productId: '22222222-2222-4222-8222-222222222222', slug: 'parceiro', name: 'Parceiro',
    sku: 'PAR-1', variantId: undefined, colorName: undefined, quantity: 10, unitsPerKit: 1,
  };

  it('normaliza o nome da caixa e corta o recado em 140 caracteres', () => {
    expect(normalizeQuoteItems([kitItem, kitPartner])[0]).toMatchObject({
      kitBoxName: 'Caixa padrão', kitMessage: 'm'.repeat(140), kitCustomPackaging: true,
    });
  });

  it('descarta recado em branco e embalagem que não é booleana verdadeira', () => {
    const normalized = normalizeQuoteItems([
      { ...kitItem, kitMessage: '   ', kitCustomPackaging: 'sim' as never }, kitPartner,
    ])[0];
    expect(normalized).toBeDefined();
    expect(normalized).not.toHaveProperty('kitMessage');
    expect(normalized).not.toHaveProperty('kitCustomPackaging');
    expect(normalized?.kitBoxName).toBe('Caixa padrão');
  });

  it('leva caixa e recado adiante: são parte do pedido, não anotação local', () => {
    const transmitted = normalizeQuoteItemsForTransmission([kitItem, kitPartner]);
    expect(transmitted[0]).toMatchObject({
      kitBoxName: 'Caixa padrão', kitMessage: 'm'.repeat(140), kitCustomPackaging: true,
    });
  });
});
