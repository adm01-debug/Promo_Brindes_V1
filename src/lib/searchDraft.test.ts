import { beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_KEYS } from './storageKeys';
import { readSearchDraft, writeSearchDraft } from './searchDraft';

const KEY = STORAGE_KEYS.searchDraft.name;

beforeEach(() => window.sessionStorage.clear());

describe('rascunho do termo de busca (N-176)', () => {
  it('guarda o termo e o devolve ao reabrir', () => {
    writeSearchDraft('caneca');
    expect(readSearchDraft()).toBe('caneca');
  });

  it('apaga o rascunho quando o campo fica vazio ou só com espaços', () => {
    writeSearchDraft('caneca');
    writeSearchDraft('   ');
    expect(window.sessionStorage.getItem(KEY)).toBeNull();
    expect(readSearchDraft()).toBe('');
  });
});
