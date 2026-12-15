import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getLocal, LOCAL_STORE_PREFIX, setLocal } from './localStore';
import { clearPersonalQuoteStorage } from './personalDataReset';
import { hasSoundOptIn, markSoundOptIn } from './soundSession';
import { STORAGE_KEYS } from './storageKeys';

/**
 * Z-013: o critério pede que a limpeza de dados pessoais alcance todo chave do
 * navegador. O teste de mock prova a chamada; este prova o efeito, com o
 * localStorage real, inclusive o contrato de preservar a seleção de produtos.
 */
describe('limpeza de dados pessoais alcança o prefixo pb: (Z-013)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setLocal('retorno', '1');
    window.localStorage.setItem(STORAGE_KEYS.quoteSelection.name, 'selecao');
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it('apaga tudo o que o localStore guarda sob o prefixo', () => {
    expect(window.localStorage.getItem(`${LOCAL_STORE_PREFIX}retorno`)).not.toBeNull();
    clearPersonalQuoteStorage();
    expect(getLocal('retorno')).toBeNull();
    const restantes = Object.keys(window.localStorage).filter((chave) => chave.startsWith(LOCAL_STORE_PREFIX));
    expect(restantes).toEqual([]);
  });

  it('preserva a seleção de produtos, que vive fora do prefixo', () => {
    expect(STORAGE_KEYS.quoteSelection.name.startsWith(LOCAL_STORE_PREFIX)).toBe(false);
    clearPersonalQuoteStorage();
    expect(window.localStorage.getItem(STORAGE_KEYS.quoteSelection.name)).toBe('selecao');
  });
});

describe('limpeza de dados pessoais esquece o som pedido (Z-071)', () => {
  it('quem pediu som volta a ficar mudo depois de apagar os dados', () => {
    markSoundOptIn();
    expect(hasSoundOptIn()).toBe(true);
    clearPersonalQuoteStorage();
    expect(hasSoundOptIn()).toBe(false);
  });
});
