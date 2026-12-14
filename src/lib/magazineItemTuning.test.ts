import { describe, expect, it } from 'vitest';
import { applyMagazineOrder, moveMagazineItem, reconcileMagazineOrder } from './magazineItemTuning';

const items = [{ key: 'a' }, { key: 'b' }, { key: 'c' }];

describe('ordem da revista', () => {
  it('reconcilia mantendo a ordem escolhida e pondo item novo no fim', () => {
    expect(reconcileMagazineOrder(['c', 'a'], ['a', 'b', 'c', 'd'])).toEqual(['c', 'a', 'b', 'd']);
  });

  it('descarta chave que saiu da selecao', () => {
    expect(reconcileMagazineOrder(['b', 'z', 'a'], ['a', 'b'])).toEqual(['b', 'a']);
  });

  it('move um item para cima e para baixo', () => {
    expect(moveMagazineItem(items, 'b', -1).map((item) => item.key)).toEqual(['b', 'a', 'c']);
    expect(moveMagazineItem(items, 'b', 1).map((item) => item.key)).toEqual(['a', 'c', 'b']);
  });

  it('nao move alem das bordas', () => {
    expect(moveMagazineItem(items, 'a', -1).map((item) => item.key)).toEqual(['a', 'b', 'c']);
    expect(moveMagazineItem(items, 'c', 1).map((item) => item.key)).toEqual(['a', 'b', 'c']);
    expect(moveMagazineItem(items, 'zzz', 1).map((item) => item.key)).toEqual(['a', 'b', 'c']);
  });

  it('aplica a ordem guardada sobre a lista atual', () => {
    expect(applyMagazineOrder(items, ['b', 'c', 'a']).map((item) => item.key)).toEqual(['b', 'c', 'a']);
    expect(applyMagazineOrder(items, []).map((item) => item.key)).toEqual(['a', 'b', 'c']);
  });
});
