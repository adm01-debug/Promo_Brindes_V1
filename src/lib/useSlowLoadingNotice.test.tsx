import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SLOW_LOADING_DELAY_MS, useSlowLoadingNotice } from './useSlowLoadingNotice';

describe('aviso de espera longa (N-092)', () => {
  afterEach(() => vi.useRealTimers());

  it('só aparece depois do atraso e some quando a espera acaba', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ active }) => useSlowLoadingNotice(active), { initialProps: { active: true } });
    expect(result.current).toBe(false);
    act(() => { vi.advanceTimersByTime(SLOW_LOADING_DELAY_MS - 1); });
    expect(result.current).toBe(false);
    act(() => { vi.advanceTimersByTime(1); });
    expect(result.current).toBe(true);
    rerender({ active: false });
    expect(result.current).toBe(false);
  });
});
