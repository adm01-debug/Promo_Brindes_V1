import { describe, expect, it } from 'vitest';
import { orderByCurados, parseCurados } from './feedCurados';

const produtos = [
  { sku: 'AAA-1' },
  { sku: 'BBB-2' },
  { sku: 'CCC-3' },
];

describe('feedCurados (Z-066)', () => {
  it('lê a lista de SKUs, tira espaço, vazio e repetido', () => {
    expect(parseCurados('{"skus": [" PB-1 ", "", "PB-1", 7, "KT-2"]}')).toEqual(['PB-1', 'KT-2']);
  });

  it('lista vazia ou JSON inválido não reordena nada', () => {
    expect(parseCurados('{"skus": []}')).toEqual([]);
    expect(parseCurados('{"skus": "PB-1"}')).toEqual([]);
    expect(parseCurados('nao e json')).toEqual([]);
    expect(parseCurados(undefined)).toEqual([]);
    expect(orderByCurados(produtos, [])).toEqual(produtos);
  });

  it('curados vêm na ordem escrita e o resto do catálogo segue depois', () => {
    expect(orderByCurados(produtos, ['CCC-3', 'AAA-1']).map((item) => item.sku)).toEqual(['CCC-3', 'AAA-1', 'BBB-2']);
  });

  it('curado fora da página não muda a lista nem some com produto', () => {
    expect(orderByCurados(produtos, ['ZZZ-9'])).toEqual(produtos);
  });
});