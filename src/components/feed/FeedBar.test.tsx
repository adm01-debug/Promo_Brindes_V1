import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { FeedBar } from './FeedBar';

const mocks = vi.hoisted(() => ({ openDrawer: vi.fn(), track: vi.fn(), user: null as null | { id: string } }));

vi.mock('../../context/quoteCart', () => ({
  useQuoteCart: () => ({ itemCount: 3, setDrawerOpen: mocks.openDrawer }),
}));
vi.mock('../../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: mocks.user, loading: false }) }));
vi.mock('../../lib/analytics', () => ({ trackFunnelEvent: mocks.track }));

describe('FeedBar (Z-053)', () => {
  it('leva ao início, à busca, à seleção e ao login, mostrando o contador', () => {
    mocks.user = null;
    render(<MemoryRouter><FeedBar /></MemoryRouter>);
    expect(screen.getByRole('link', { name: /Início/ })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: /Buscar/ })).toHaveAttribute('href', '/catalogo');
    expect(screen.getByRole('button', { name: /Salvar/ })).toHaveAccessibleDescription('3 de 50');
    expect(screen.getByRole('link', { name: /Entrar/ })).toHaveAttribute('href', '/entrar');
  });

  it('troca o login pela conta quando o cliente já entrou', () => {
    mocks.user = { id: 'cliente' };
    render(<MemoryRouter><FeedBar /></MemoryRouter>);
    expect(screen.getByRole('link', { name: /Conta/ })).toHaveAttribute('href', '/minha-conta');
  });

  // Z-080: a saida para a pagina classica no celular.
  it('tem link para a versao completa e grava a escolha por 7 dias', () => {
    mocks.user = null;
    mocks.track.mockClear();
    window.localStorage.removeItem('promo-brindes:feed-classic:v1');
    render(<MemoryRouter><FeedBar /></MemoryRouter>);
    const link = screen.getByRole('link', { name: /vers.o completa do site/i });
    expect(link).toHaveAttribute('href', '/?classico=1');
    link.click();
    expect(window.localStorage.getItem('promo-brindes:feed-classic:v1')).not.toBeNull();
    expect(mocks.track).toHaveBeenCalledWith('feed_classic_open', { origem: 'feed' });
  });
});
