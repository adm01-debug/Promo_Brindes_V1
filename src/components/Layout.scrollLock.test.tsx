import { act, fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../lib/hooks', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/hooks')>()),
  useCategories: () => ({ data: [], loading: false, error: null }),
}));

import { Layout } from './Layout';
import { QuoteCartProvider } from '../context/QuoteCartContext';

// Z-250: a gaveta e o feed leem a sessao para saber o nome de quem esta aqui.
vi.mock('../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: null }) }));

describe('Layout — trava de rolagem entre menu do celular e painel de seleção (N-034)', () => {
  beforeEach(() => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 0);
    document.body.style.overflow = '';
  });
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.style.overflow = '';
  });

  it('abrir o painel com o menu aberto mantém a página travada e destrava ao fechar', () => {
    render(<MemoryRouter><QuoteCartProvider><Layout><p>conteúdo</p></Layout></QuoteCartProvider></MemoryRouter>);

    fireEvent.click(screen.getByRole('button', { name: 'Abrir menu' }));
    expect(document.body.style.overflow).toBe('hidden');

    act(() => { fireEvent.click(screen.getByRole('button', { name: /Abrir seleção/ })); });
    expect(screen.getByRole('dialog', { name: 'Minha seleção' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Abrir menu' })).toHaveAttribute('aria-expanded', 'false');
    // Painel aberto: a página por baixo continua sem rolar.
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.click(screen.getByRole('button', { name: 'Fechar seleção' }));
    // Painel fechado: a rolagem volta, sem ficar presa em 'hidden'.
    expect(document.body.style.overflow).toBe('');
  });
});
