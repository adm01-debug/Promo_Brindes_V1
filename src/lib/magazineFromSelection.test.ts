import { describe, expect, it } from 'vitest';
import { magazineFromQuoteItems, magazineItemsFromQuoteItems } from './magazineFromSelection';
import type { QuoteItem } from '../types';

function item(overrides: Partial<QuoteItem> = {}): QuoteItem {
  return {
    key: 'p1::sem-cor',
    productId: 'p1',
    slug: 'mochila',
    name: 'Mochila',
    sku: 'MO-42',
    imageUrl: '/m.webp',
    quantity: 100,
    minQuantity: 50,
    ...overrides,
  };
}

describe('magazineFromQuoteItems — capa e aprovação (Z-190)', () => {
  it('usa o nome da campanha como destinatário quando ninguém informa a empresa', () => {
    const edition = magazineFromQuoteItems({ items: [item()], subject: 'Boas-vindas 2026' });
    expect(edition.brand).toBe('Boas-vindas 2026');
    expect(edition.deadline).toBeUndefined();
    expect(edition.contact).toBeUndefined();
  });

  it('deixa a capa anônima quando não há empresa nem campanha', () => {
    const edition = magazineFromQuoteItems({ items: [item()] });
    expect(edition.brand).toBeUndefined();
  });

  it('leva empresa, prazo e contato para a página de aprovação', () => {
    const edition = magazineFromQuoteItems({
      items: [item()],
      subject: 'Boas-vindas 2026',
      brand: '  Acme Ltda  ',
      deadline: ' 2026-12-20 ',
      contact: ' Carla, (11) 99999-0000 ',
    });
    expect(edition.brand).toBe('Acme Ltda');
    expect(edition.deadline).toBe('2026-12-20');
    expect(edition.contact).toBe('Carla, (11) 99999-0000');
  });
});
describe('magazineItemsFromQuoteItems (Z-188)', () => {
  it('leva a escolha do orçamento e resolve a categoria pelo id', () => {
    const entry = magazineItemsFromQuoteItems([item({ categoryId: 'c1', colorName: 'Azul' })], new Map([['c1', 'Mochilas']]))[0]!;
    expect(entry).toMatchObject({
      key: 'p1::sem-cor',
      name: 'Mochila',
      category: 'Mochilas',
      colorName: 'Azul',
      quantity: 100,
    });
  });

  it('cai em "Outros" quando o catálogo não informa a categoria', () => {
    const entry = magazineItemsFromQuoteItems([item({ categoryId: null })])[0]!;
    expect(entry.category).toBe('Outros');
    expect(entry.colorName).toBeUndefined();
    expect(entry.kitName).toBeUndefined();
  });

  it('preserva o nome do conjunto e as unidades por kit', () => {
    const entry = magazineItemsFromQuoteItems([
      item({ kitGroupId: 'k1', kitName: 'Kit Boas-vindas', kitQuantity: 5, unitsPerKit: 3 }),
    ])[0]!;
    expect(entry.kitName).toBe('Kit Boas-vindas');
    expect(entry.kitQuantity).toBe(5);
    expect(entry.unitsPerKit).toBe(3);
  });

  it('sobrevive a item sem nome ou imagem, sem quebrar a revista', () => {
    const entry = magazineItemsFromQuoteItems([item({ name: '', sku: '', imageUrl: '' })])[0]!;
    expect(entry.name).toBe('Brinde');
    expect(entry.imageUrl).toBe('');
  });
});

describe('magazineFromQuoteItems (Z-188)', () => {
  it('monta as páginas com capa, itens e fecho', () => {
    const edition = magazineFromQuoteItems({
      items: [item(), item({ key: 'p2::sem-cor', productId: 'p2' })],
      title: 'Campanha 2027',
      subject: 'Boas-vindas',
      model: 'grade',
      createdAt: '2026-12-14T12:00:00.000Z',
    });
    expect(edition.title).toBe('Campanha 2027');
    expect(edition.subject).toBe('Boas-vindas');
    expect(edition.model).toBe('grade');
    expect(edition.createdAt).toBe('2026-12-14T12:00:00.000Z');
    expect(edition.pages.map((page) => page.kind)).toEqual(['capa', 'secao', 'itens', 'fecho']);
    expect(edition.pages[2]!.items).toHaveLength(2);
  });

  it('usa título padrão e conta as referências que saíram do catálogo', () => {
    const edition = magazineFromQuoteItems({ items: [], unavailable: 2 });
    expect(edition.title).toBe('Revista Promo Brindes');
    expect(edition.subject).toBeNull();
    expect(edition.unavailable).toBe(2);
    expect(edition.pages.map((page) => page.kind)).toEqual(['capa', 'fecho']);
  });
});