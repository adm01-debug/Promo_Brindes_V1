import { describe, expect, it } from 'vitest';
import type { CatalogProduct } from '../types';
import { checkKitCopy, kitSubstitute } from './kitCopy';
import { CURADOS_SKUS } from './feedCurados';

const curado = String(CURADOS_SKUS[0]);
const outroCurado = String(CURADOS_SKUS[1]);

function produto(id: string, sku: string, grupo: string | null): CatalogProduct {
  return { id, sku, name: 'Produto ' + sku, slug: 'produto-' + sku, categoryId: null, mainCategoryId: grupo } as unknown as CatalogProduct;
}

describe('checkKitCopy (Z-248)', () => {
  it('separa o que voltou do catálogo do que saiu de linha', () => {
    const resultado = checkKitCopy(['a', 'b', 'c'], [produto('a', 'A', 'g1'), produto('c', 'C', 'g1')]);
    expect(resultado.disponiveis).toEqual(['a', 'c']);
    expect(resultado.foraDeLinha).toEqual(['b']);
  });

  it('sem nenhum produto do catálogo, todos ficam fora de linha', () => {
    expect(checkKitCopy(['a', 'b'], []).foraDeLinha).toEqual(['a', 'b']);
  });
});

describe('kitSubstitute (Z-248)', () => {
  it('sugere curado da mesma categoria, fora do que já está no kit', () => {
    const curados = [produto('x', curado, 'grupo'), produto('y', outroCurado, 'grupo')];
    expect(kitSubstitute(curados, ['grupo'], ['x'])?.sku).toBe(outroCurado);
  });

  it('ignora produto fora dos 40 curados', () => {
    const curados = [produto('x', 'NAO-CURADO', 'grupo')];
    expect(kitSubstitute(curados, ['grupo'], [])).toBeNull();
  });

  it('sem categoria em comum devolve null em vez de empurrar produto qualquer', () => {
    const curados = [produto('x', curado, 'outro-grupo')];
    expect(kitSubstitute(curados, ['grupo'], [])).toBeNull();
    expect(kitSubstitute(curados, [], [])).toBeNull();
  });
});
