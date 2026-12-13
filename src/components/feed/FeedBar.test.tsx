import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { FeedBar } from './FeedBar';

const mocks = vi.hoisted(() => ({ openDrawer: vi.fn(), user: null as null | { id: string } }));

vi.mock('../../context/quoteCart', () => ({
  useQuoteCart: () => ({ itemCount: 3, setDrawerOpen: mocks.openDrawer }),
}));
vi.mock('../../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: mocks.user, loading: false }) }));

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
});