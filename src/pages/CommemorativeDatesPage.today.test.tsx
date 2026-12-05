import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ next: vi.fn() }));

vi.mock('../context/customerAuth', () => ({
  useCustomerAuth: () => ({ user: null, loading: false, configured: true }),
}));
vi.mock('../lib/customerOccasionFavorites', () => ({
  listMyOccasionFavorites: vi.fn().mockResolvedValue([]),
  setMyOccasionFavorite: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../lib/analytics', () => ({ trackFunnelEvent: vi.fn() }));
vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../lib/commemorativeDates', async (importOriginal) => {
  const original = await importOriginal<typeof import('../lib/commemorativeDates')>();
  mocks.next.mockImplementation(original.nextOccasion);
  return { ...original, nextOccasion: mocks.next };
});

import CommemorativeDatesPage from './CommemorativeDatesPage';

const page = () => <MemoryRouter initialEntries={['/datas-comemorativas']}><CommemorativeDatesPage /></MemoryRouter>;

// O tsconfig do front não carrega os tipos do Node; o fuso do processo é trocado só neste teste.
const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env;

describe('virada do dia da agenda (E-190)', () => {
  const originalTz = env.TZ;
  beforeEach(() => {
    env.TZ = 'UTC';
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    });
    vi.useFakeTimers({ toFake: ['Date'] });
    mocks.next.mockClear();
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); env.TZ = originalTz; });

  it('recalcula a próxima data quando vira o dia em São Paulo, mesmo com o aparelho em UTC', () => {
    // 01:00 UTC = 22:00 do dia anterior em São Paulo; o aparelho (UTC) já está no dia seguinte.
    vi.setSystemTime(new Date('2026-12-01T01:00:00Z'));
    const view = render(page());
    const callsBefore = mocks.next.mock.calls.length;
    expect(callsBefore).toBeGreaterThan(0);
    // 04:00 UTC = 01:00 em São Paulo: virou o dia lá, mas o dia do aparelho continua o mesmo.
    vi.setSystemTime(new Date('2026-12-01T04:00:00Z'));
    view.rerender(page());
    expect(mocks.next.mock.calls.length).toBeGreaterThan(callsBefore);
  });
});
