import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { act } from 'react';
import { MOBILE_VIEWPORT_QUERY, useIsMobileViewport } from './useIsMobileViewport';

function stubMatchMedia(initial: boolean) {
  const listeners = new Set<(event: { matches: boolean }) => void>();
  const list = {
    matches: initial,
    media: MOBILE_VIEWPORT_QUERY,
    addEventListener: (_: string, listener: (event: { matches: boolean }) => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: (event: { matches: boolean }) => void) => listeners.delete(listener),
    addListener: (listener: (event: { matches: boolean }) => void) => listeners.add(listener),
    removeListener: (listener: (event: { matches: boolean }) => void) => listeners.delete(listener),
  };
  window.matchMedia = vi.fn().mockReturnValue(list) as unknown as typeof window.matchMedia;
  return {
    change(matches: boolean) {
      list.matches = matches;
      listeners.forEach((listener) => listener({ matches }));
    },
  };
}

describe('detecção de viewport mobile (Z-012)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('usa a mesma media query do CSS', () => {
    expect(MOBILE_VIEWPORT_QUERY).toBe('(max-width: 767px)');
  });

  it('nasce false e acompanha a mudança de largura', () => {
    const media = stubMatchMedia(false);
    const { result } = renderHook(() => useIsMobileViewport());
    expect(result.current).toBe(false);
    act(() => media.change(true));
    expect(result.current).toBe(true);
    act(() => media.change(false));
    expect(result.current).toBe(false);
  });

  it('respeita o valor inicial de quem já abre em tela pequena', () => {
    stubMatchMedia(true);
    const { result } = renderHook(() => useIsMobileViewport());
    expect(result.current).toBe(true);
  });
});
