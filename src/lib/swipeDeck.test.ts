import { describe, expect, it } from 'vitest';
import type { CatalogProduct } from '../types';
import { SWIPE_MAX_CARDS, SWIPE_MIN_CARDS, buildSwipeDeck, cardWhy } from './swipeDeck';

function product(id: string, patch: Partial<CatalogProduct> = {}): CatalogProduct {
  return {
    id,
    name: `Produto ${id}`,
    sku: `SKU-${id}`,
    slug: `produto-${id}`,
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

const many = (count: number, prefix = 'f') => Array.from({ length: count }, (_, index) => product(`${prefix}${index}`));

describe('baralho do modo escolha (Z-112)', () => {
  it('usa o resultado filtrado quando ele já passa do mínimo', () => {
    const deck = buildSwipeDeck(many(SWIPE_MIN_CARDS), many(40, 'c'));
    expect(deck.cards).toHaveLength(SWIPE_MIN_CARDS);
    expect(deck.completed).toBe(false);
    expect(deck.short).toBe(false);
  });

  it('completa com curados sem filtro, sem repetir carta, e avisa (D03)', () => {
    const filtered = [product('f0'), product('c1')];
    const curated = [product('c1'), product('c2'), product('c3'), product('c4')];
    const deck = buildSwipeDeck(filtered, curated);
    expect(deck.cards.map((card) => card.id)).toEqual(['f0', 'c1', 'c2', 'c3', 'c4']);
    expect(deck.completed).toBe(true);
    // A curadoria acabou antes de oito: a tela precisa dizer, não fingir um baralho cheio.
    expect(deck.short).toBe(true);
  });

  it('respeita o teto do baralho', () => {
    const deck = buildSwipeDeck(many(SWIPE_MAX_CARDS + 10), []);
    expect(deck.cards).toHaveLength(SWIPE_MAX_CARDS);
  });
});

describe('por que da carta (Z-113)', () => {
  it('prioriza o sinal mais forte e nunca cita código, preço ou estoque', () => {
    expect(cardWhy(product('a', { allowsPersonalization: true, engravingDescription: 'gravação a laser' })))
      .toBe('Personalizável: gravação a laser');
    expect(cardWhy(product('b', { isKit: true, isBestseller: true }))).toBe('Vem como kit, pronto para abrir');
    expect(cardWhy(product('c', { materials: ['bambu'] }))).toBe('Material bambu');
    expect(cardWhy(product('d'), 'Canecas')).toBe('Frente Canecas');
    expect(cardWhy(product('e'))).toBe('Escolha do time de curadoria');
    const texts = [
      cardWhy(product('f', { allowsPersonalization: true, engravingDescription: 'gravação a laser' })),
      cardWhy(product('g', { isKit: true })),
      cardWhy(product('h', { isBestseller: true })),
      cardWhy(product('i', { isNew: true })),
      cardWhy(product('j', { materials: ['algodão'] })),
    ];
    for (const text of texts) {
      expect(text).not.toMatch(/R\$|estoque|SKU|código/i);
    }
  });
});
