import { describe, expect, it } from 'vitest';
import { paginateMagazine } from './pg4/magazine/pagination';
import type { MagazineItem } from './pg4/magazine/types';

function items(count: number, category = 'Mochilas'): MagazineItem[] {
  return Array.from({ length: count }, (_, index) => ({
    key: `p${index}::sem-cor`,
    productId: `p${index}`,
    slug: `produto-${index}`,
    name: `Produto ${index}`,
    sku: `SK-${index}`,
    category,
    imageUrl: `/produto-${index}.webp`,
    quantity: 100,
  }));
}

describe('paginateMagazine (Z-187/Z-189, G07)', () => {
  it('capricha a revista com um Ãºnico item', () => {
    const pages = paginateMagazine(items(1), 'editorial');
    expect(pages.map((page) => page.kind)).toEqual(['capa', 'itens', 'fecho']);
    expect(pages[1]!.items).toHaveLength(1);
  });

  it('dois itens cabem numa folha do modelo editorial', () => {
    const pages = paginateMagazine(items(2), 'editorial');
    expect(pages.filter((page) => page.kind === 'itens')).toHaveLength(1);
  });

  it('sete itens viram duas folhas com cinco e dois', () => {
    const pages = paginateMagazine(items(7), 'editorial');
    const sheets = pages.filter((page) => page.kind === 'itens');
    expect(sheets.map((page) => page.items.length)).toEqual([5, 2]);
    expect(pages).toHaveLength(4);
  });

  it('quarenta itens viram oito folhas e nunca perdem item', () => {
    const source = items(40);
    const pages = paginateMagazine(source, 'editorial');
    const sheets = pages.filter((page) => page.kind === 'itens');
    expect(sheets).toHaveLength(8);
    expect(sheets.flatMap((page) => page.items)).toHaveLength(40);
    expect(pages.at(-1)?.kind).toBe('fecho');
  });

  it('respeita a capacidade de cada modelo', () => {
    const capacities = new Map([
      ['editorial', 5],
      ['grade', 6],
      ['conjunto', 4],
      ['corporativo', 2],
    ]);
    for (const [model, capacity] of capacities) {
      const sheets = paginateMagazine(items(capacity + 1), model).filter((page) => page.kind === 'itens');
      expect(sheets.map((page) => page.items.length), model).toEqual([capacity, 1]);
    }
  });

  it('no modelo de grade cada categoria abre uma seÃ§Ã£o prÃ³pria', () => {
    const pages = paginateMagazine([...items(2, 'Mochilas'), ...items(1, 'Canecas')], 'grade');
    expect(pages.map((page) => page.kind)).toEqual(['capa', 'secao', 'itens', 'secao', 'itens', 'fecho']);
    expect(pages[1]!.sectionTitle).toBe('Mochilas');
    expect(pages[3]!.sectionTitle).toBe('Canecas');
  });

  it('lista vazia ainda entrega capa e fecho', () => {
    expect(paginateMagazine([], 'editorial').map((page) => page.kind)).toEqual(['capa', 'fecho']);
  });

  it('numera as pÃ¡ginas na ordem de leitura', () => {
    const pages = paginateMagazine(items(12), 'grade');
    expect(pages.map((page) => page.index)).toEqual(pages.map((_, index) => index));
  });
});