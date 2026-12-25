import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearImportedLocalState, hasLocalState, peekLocalState } from './localStateImport';
import { STORAGE_KEYS } from './storageKeys';

const store = new Map<string, string>();
vi.mock('./localStore', () => ({
  getLocal: (key: string) => store.get(key) ?? null,
  removeLocal: (key: string) => { store.delete(key); },
}));

const selectionKey = STORAGE_KEYS.quoteSelection.name;

beforeEach(() => store.clear());

describe('estado local do visitante (Z-238)', () => {
  it('conta os itens e o nome da campanha da seleção guardada', () => {
    store.set(selectionKey, JSON.stringify({
      items: [{ productId: 'a' }, { productId: 'b' }],
      selectionTitle: '  Dia do Cliente  ',
    }));
    expect(peekLocalState()).toEqual({ items: 2, title: 'Dia do Cliente' });
  });

  it('sem seleção não há nada a importar', () => {
    expect(hasLocalState()).toBe(false);
    expect(peekLocalState()).toEqual({ items: 0, title: null });
  });

  it('respostas do quiz também contam como estado a importar', () => {
    store.set(STORAGE_KEYS.quizAnswers.name, JSON.stringify({ objetivo: 'brinde' }));
    expect(hasLocalState()).toBe(true);
  });

  it('JSON inválido não derruba a leitura', () => {
    store.set(selectionKey, '{quebrado');
    expect(peekLocalState()).toEqual({ items: 0, title: null });
  });

  it('limpa só o que já virou dado da conta', () => {
    store.set(selectionKey, '{}');
    store.set(STORAGE_KEYS.quizAnswers.name, '{}');
    store.set(STORAGE_KEYS.quoteDraft.name, '{}');
    clearImportedLocalState();
    expect(store.has(selectionKey)).toBe(false);
    expect(store.has(STORAGE_KEYS.quizAnswers.name)).toBe(false);
    expect(store.has(STORAGE_KEYS.quoteDraft.name)).toBe(true);
  });
});
