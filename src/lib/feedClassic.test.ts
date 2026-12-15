import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CLASSIC_PREFERENCE_DAYS,
  CLASSIC_PREFERENCE_MS,
  classicFromQuery,
  clearClassicPreference,
  readClassicPreference,
  resolveClassicMode,
  setClassicPreference,
} from './feedClassic';
import { STORAGE_KEYS } from './storageKeys';

const chave = STORAGE_KEYS.feedClassic.name;

describe('versao classica no celular (Z-080)', () => {
  afterEach(() => {
    window.localStorage.removeItem(chave);
    vi.restoreAllMocks();
  });

  it('a janela da escolha e de 7 dias', () => {
    expect(CLASSIC_PREFERENCE_DAYS).toBe(7);
    expect(CLASSIC_PREFERENCE_MS).toBe(7 * 24 * 60 * 60 * 1000);
  });

  it('?classico=1 liga e ?classico=0 desliga; sem o parametro nada decide', () => {
    expect(classicFromQuery('?classico=1')).toBe(true);
    expect(classicFromQuery('?classico=0')).toBe(false);
    expect(classicFromQuery('?')).toBeNull();
    expect(classicFromQuery('?classico=outro')).toBeNull();
  });

  it('grava a escolha e le de volta dentro dos 7 dias', () => {
    const agora = 1_800_000_000_000;
    setClassicPreference(agora);
    expect(readClassicPreference(agora + 1000)).toBe(true);
    expect(readClassicPreference(agora + CLASSIC_PREFERENCE_MS - 1000)).toBe(true);
  });

  it('vence depois de 7 dias e sai do armazenamento', () => {
    const agora = 1_800_000_000_000;
    setClassicPreference(agora);
    expect(readClassicPreference(agora + CLASSIC_PREFERENCE_MS + 1)).toBe(false);
    expect(window.localStorage.getItem(chave)).toBeNull();
  });

  it('clear apaga a escolha', () => {
    setClassicPreference();
    clearClassicPreference();
    expect(readClassicPreference()).toBe(false);
  });

  it('arquivo corrompido nao quebra a home', () => {
    window.localStorage.setItem(chave, '{nao e json');
    expect(readClassicPreference()).toBe(false);
  });

  it('resolve aplica o parametro e devolve a escolha gravada', () => {
    expect(resolveClassicMode('?classico=1')).toBe(true);
    expect(readClassicPreference()).toBe(true);
    expect(resolveClassicMode('?')).toBe(true);
    expect(resolveClassicMode('?classico=0')).toBe(false);
    expect(readClassicPreference()).toBe(false);
    expect(resolveClassicMode('?')).toBe(false);
  });

  it('sem armazenamento disponivel a visita segue no feed', () => {
    vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    expect(readClassicPreference()).toBe(false);
  });
});
