import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearLocalPrefix, getLocal, LOCAL_STORE_PREFIX, LOCAL_STORE_TTL_MS, removeLocal, setLocal, sweepExpiredLocal } from './localStore';

describe('armazenamento local com prefixo e expiração (Z-013)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useRealTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('grava sempre com o prefixo pb:', () => {
    setLocal('retorno', '123');
    expect(window.localStorage.getItem('pb:retorno')).toContain('"v":"123"');
    expect(window.localStorage.getItem('retorno')).toBeNull();
    expect(LOCAL_STORE_PREFIX).toBe('pb:');
    expect(getLocal('retorno')).toBe('123');
  });

  it('expira no prazo padrão de 30 dias', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-09T12:00:00Z'));
    setLocal('temporario', 'x');
    vi.setSystemTime(new Date('2027-01-08T11:59:00Z'));
    expect(getLocal('temporario')).toBe('x');
    vi.setSystemTime(new Date(Date.now() + LOCAL_STORE_TTL_MS));
    expect(getLocal('temporario')).toBeNull();
    expect(window.localStorage.getItem('pb:temporario')).toBeNull();
  });

  it('remove e limpa o prefixo inteiro sem tocar em chave de outro sistema', () => {
    setLocal('a', '1');
    setLocal('b', '2');
    window.localStorage.setItem('outro-sistema', 'fica');
    removeLocal('a');
    expect(getLocal('a')).toBeNull();
    expect(clearLocalPrefix()).toBeGreaterThanOrEqual(1);
    expect(getLocal('b')).toBeNull();
    expect(window.localStorage.getItem('outro-sistema')).toBe('fica');
  });

  it('varre expirados na carga do módulo sem apagar o que ainda vale', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-09T12:00:00Z'));
    setLocal('novo', '1');
    window.localStorage.setItem('pb:velho', JSON.stringify({ v: 'antigo', e: Date.now() - 1 }));
    window.localStorage.setItem('pb:quebrado', 'nao-e-json');
    const removidos = sweepExpiredLocal();
    expect(removidos).toBe(2);
    expect(getLocal('novo')).toBe('1');
  });

  it('cai para memória quando o localStorage lança, sem quebrar a tela', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(() => setLocal('retorno', 'abc')).not.toThrow();
    expect(getLocal('retorno')).toBe('abc');
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('ignora valor corrompido em vez de vazar string qualquer', () => {
    window.localStorage.setItem('pb:corrompido', '{"v":1}');
    expect(getLocal('corrompido')).toBeNull();
  });
});
