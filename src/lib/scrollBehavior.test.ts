import { afterEach, describe, expect, it, vi } from 'vitest';
import { scrollBehavior, scrollToTop } from './scrollBehavior';

function mockReduced(reduce: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduce && query.includes('prefers-reduced-motion'), media: query }) as unknown as MediaQueryList);
}

describe('rolagem programática (N-091)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('anima quando o sistema permite movimento', () => {
    mockReduced(false);
    expect(scrollBehavior()).toBe('smooth');
  });

  it('salta direto quando o sistema pede menos movimento', () => {
    mockReduced(true);
    expect(scrollBehavior()).toBe('auto');
    const scrollTo = vi.fn();
    vi.stubGlobal('scrollTo', scrollTo);
    scrollToTop();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
  });
});
