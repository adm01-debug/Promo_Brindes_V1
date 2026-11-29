import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  updateUser: vi.fn(),
  user: { id: 'u1', email: 'ana@empresa.test' } as { id: string; email: string } | null,
}));

vi.mock('../context/customerAuth', () => ({
  useCustomerAuth: () => ({ user: mocks.user, loading: false }),
}));
vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../lib/siteSupabase', () => ({ siteSupabase: { auth: { updateUser: mocks.updateUser } } }));

import SetPasswordPage from './SetPasswordPage';

const renderPage = () => render(<MemoryRouter initialEntries={['/definir-senha']}><SetPasswordPage /></MemoryRouter>);

describe('nova senha com erro por campo (N-148)', () => {
  beforeEach(() => {
    mocks.user = { id: 'u1', email: 'ana@empresa.test' };
    mocks.updateUser.mockReset();
  });
  afterEach(() => cleanup());

  it('mostra a regra de tamanho só depois que a pessoa sai do campo', () => {
    renderPage();
    const campo = screen.getByLabelText('Nova senha');
    fireEvent.change(campo, { target: { value: 'abc' } });
    expect(screen.queryByText('Use pelo menos 8 caracteres.')).toBeNull();

    fireEvent.blur(campo);
    expect(screen.getByText('Use pelo menos 8 caracteres.')).toBeInTheDocument();
    expect(campo).toHaveAttribute('aria-invalid', 'true');
    expect(campo).toHaveAccessibleDescription('Use pelo menos 8 caracteres.');
  });

  it('separa senhas diferentes da regra de tamanho', () => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Nova senha'), { target: { value: 'senhaSegura1!' } });
    const repeticao = screen.getByLabelText('Repita a senha');
    fireEvent.change(repeticao, { target: { value: 'senhaSegura2!' } });
    fireEvent.blur(repeticao);

    expect(screen.getByText('Repita a mesma senha nos dois campos.')).toBeInTheDocument();
    expect(repeticao).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByText('Use pelo menos 8 caracteres.')).toBeNull();
  });

  it('descreve a força da senha sem bloquear o envio', async () => {
    mocks.updateUser.mockResolvedValue({ error: null });
    renderPage();
    fireEvent.change(screen.getByLabelText('Nova senha'), { target: { value: 'senhaSegura1!' } });
    fireEvent.change(screen.getByLabelText('Repita a senha'), { target: { value: 'senhaSegura1!' } });

    expect(screen.getByRole('status')).toHaveTextContent('Força: Forte');
    fireEvent.click(screen.getByRole('button', { name: 'Salvar nova senha' }));
    await waitFor(() => expect(mocks.updateUser).toHaveBeenCalledWith({ password: 'senhaSegura1!' }));
  });

  it('não chama o provedor quando as regras falham e avisa no resumo', () => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Nova senha'), { target: { value: 'abc' } });
    fireEvent.change(screen.getByLabelText('Repita a senha'), { target: { value: 'abd' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar nova senha' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Use pelo menos 8 caracteres.');
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });
});