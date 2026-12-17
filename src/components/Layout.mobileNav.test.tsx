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

describe('Layout — fundo do menu de celular (N-035)', () => {
  beforeEach(() => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 0);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function renderLayout() {
    render(<MemoryRouter><QuoteCartProvider><Layout><p>conteúdo</p></Layout></QuoteCartProvider></MemoryRouter>);
  }

  it('toque fora do menu fecha e devolve o foco ao botão', () => {
    renderLayout();
    fireEvent.click(screen.getByRole('button', { name: 'Abrir menu' }));
    expect(screen.getByRole('dialog', { name: 'Menu de navegação' })).toBeInTheDocument();

    const backdrop = document.querySelector('.mobile-nav-backdrop');
    expect(backdrop).not.toBeNull();
    fireEvent.click(backdrop as Element);

    expect(screen.queryByRole('dialog', { name: 'Menu de navegação' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Abrir menu' })).toHaveFocus();
  });

  it('escolher um item do menu também fecha o menu', () => {
    renderLayout();
    fireEvent.click(screen.getByRole('button', { name: 'Abrir menu' }));
    const dialog = screen.getByRole('dialog', { name: 'Menu de navegação' });
    act(() => { fireEvent.click(dialog.querySelector('nav a') as Element); });
    expect(screen.queryByRole('dialog', { name: 'Menu de navegação' })).not.toBeInTheDocument();
  });
});
