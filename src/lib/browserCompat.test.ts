import { afterEach, describe, expect, it, vi } from 'vitest';
import { anyAbortSignal, randomUuid } from './browserCompat';

describe('compatibilidade com navegadores antigos (E-071/E-081)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('combina sinais de cancelamento mesmo sem AbortSignal.any', () => {
    const original = AbortSignal.any;
    Object.defineProperty(AbortSignal, 'any', { value: undefined, configurable: true });
    try {
      const first = new AbortController();
      const second = new AbortController();
      const combined = anyAbortSignal([first.signal, second.signal]);
      expect(combined.aborted).toBe(false);
      second.abort('tempo esgotado');
      expect(combined.aborted).toBe(true);
      expect(combined.reason).toBe('tempo esgotado');
      const already = new AbortController();
      already.abort('antes');
      expect(anyAbortSignal([already.signal]).aborted).toBe(true);
    } finally {
      Object.defineProperty(AbortSignal, 'any', { value: original, configurable: true });
    }
  });

  it('gera UUID v4 válido sem crypto.randomUUID', () => {
    vi.stubGlobal('crypto', { getRandomValues: (array: Uint8Array) => { array.fill(171); return array; } });
    expect(randomUuid()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    vi.stubGlobal('crypto', undefined);
    expect(randomUuid()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});
