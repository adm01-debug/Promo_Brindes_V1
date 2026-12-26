import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useStatusAnnouncement } from './liveRegion';

function passarUmQuadro() {
  act(() => { vi.advanceTimersToNextFrame(); });
}

function montar(inicial: string) {
  return renderHook(({ mensagem }) => useStatusAnnouncement(mensagem), { initialProps: { mensagem: inicial } });
}

describe('useStatusAnnouncement (E-102)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('só escreve a mensagem depois que um quadro passou com a região vazia', () => {
    const { result } = montar('Carregando…');
    expect(result.current).toBe('');
    passarUmQuadro();
    expect(result.current).toBe('');
    passarUmQuadro();
    expect(result.current).toBe('Carregando…');
  });

  it('não anuncia a mensagem que deixou de valer antes de o quadro passar', () => {
    const { result, rerender } = montar('Carregando…');
    passarUmQuadro();
    rerender({ mensagem: '' });
    passarUmQuadro();
    expect(result.current).toBe('');
    passarUmQuadro();
    expect(result.current).toBe('');
  });
});
