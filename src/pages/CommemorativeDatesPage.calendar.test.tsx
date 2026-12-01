import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CommemorativeDatesPage from './CommemorativeDatesPage';

vi.mock('../context/customerAuth', () => ({
  useCustomerAuth: () => ({ user: null, loading: false, configured: true }),
}));
vi.mock('../lib/customerOccasionFavorites', () => ({
  listMyOccasionFavorites: vi.fn().mockResolvedValue([]),
  setMyOccasionFavorite: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../lib/analytics', () => ({ trackFunnelEvent: vi.fn() }));
vi.mock('../components/Seo', () => ({ Seo: () => null }));

describe('calendário de datas acessível (E-100)', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    });
    window.localStorage.clear();
    // A página só aceita o ano corrente e o seguinte (normalizeCampaignYear); sem
    // congelar o relógio, a partir de 2027 ano=2026 vira 2027 e 15/09 cai numa quarta.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-06-01T12:00:00Z'));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('nomeia cada evento com dia da semana, dia do mês e tipo, sem depender da cor', () => {
    const view = render(
      <MemoryRouter initialEntries={['/datas-comemorativas?ano=2026&mes=9&visualizacao=calendario']}>
        <CommemorativeDatesPage />
      </MemoryRouter>,
    );

    const calendar = view.container.querySelector('.dates-calendar') as HTMLElement;
    expect(calendar).not.toBeNull();
    // 15/09/2026 cai numa terça-feira; o tipo "relacionamento" só aparecia como classe de cor.
    const event = within(calendar).getByRole('button', { name: 'Dia do Cliente, terça-feira, dia 15, Relacionamento' });
    expect(event).toHaveClass('is-relacionamento');
    expect(event).toHaveTextContent('Dia do Cliente');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
