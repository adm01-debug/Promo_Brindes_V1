import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { customerAuthRedirect } from '../lib/customerAuthRedirect';

// N-012: link de acesso vencido volta para a tela de login com o motivo nomeado
// na URL, e a tela abre direto na recuperação com a explicação certa.
describe('login com motivo (N-012)', () => {
  afterEach(() => { cleanup(); vi.resetModules(); });

  it('link vencido abre a recuperação de senha com a explicação do vencimento', async () => {
    vi.doMock('../context/customerAuth', () => ({
      useCustomerAuth: () => ({ configured: true, loading: false, initializationFailed: false, user: null, claimHistory: vi.fn() }),
    }));
    vi.doMock('../components/Seo', () => ({ Seo: () => null }));
    const { default: CustomerLoginPage } = await import('./CustomerLoginPage');
    render(
      <MemoryRouter initialEntries={['/entrar?motivo=link-expirado']}>
        <CustomerLoginPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: /Recuperar minha senha/ })).toBeInTheDocument();
    expect(screen.getByText(/link de acesso venceu ou já foi usado/i)).toBeInTheDocument();
  });

  it('sem motivo a tela abre no acesso por e-mail', async () => {
    vi.doMock('../context/customerAuth', () => ({
      useCustomerAuth: () => ({ configured: true, loading: false, initializationFailed: false, user: null, claimHistory: vi.fn() }),
    }));
    vi.doMock('../components/Seo', () => ({ Seo: () => null }));
    const { default: CustomerLoginPage } = await import('./CustomerLoginPage');
    render(
      <MemoryRouter initialEntries={['/entrar']}>
        <CustomerLoginPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: /Acessar meus orçamentos/ })).toBeInTheDocument();
  });
});

describe('redirects da Área do Cliente', () => {
  it('mantém links de autenticação na origem pública canônica', () => {
    expect(customerAuthRedirect('/minha-conta/orcamentos/123')).toBe('https://promo-brindes-v1.vercel.app/auth/confirm?next=%2Fminha-conta%2Forcamentos%2F123');
  });
});
