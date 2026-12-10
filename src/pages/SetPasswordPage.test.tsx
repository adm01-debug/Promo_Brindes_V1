import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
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

// N-012: link de definição de senha sem sessão válida não pode virar tela morta;
// volta ao acesso com o motivo, que abre a recuperação com a explicação.
it('link vencido devolve a pessoa ao acesso com o motivo (N-012)', () => {
  mocks.user = null;
  render(<MemoryRouter initialEntries={['/definir-senha']}><Routes><Route path="/definir-senha" element={<SetPasswordPage />} /><Route path="/entrar" element={<div>acesso</div>} /></Routes></MemoryRouter>);
  expect(screen.getByText('acesso')).toBeInTheDocument();
});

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

  async function submitWith(error: { code?: string; message?: string } | null, rejects = false) {
    if (rejects) mocks.updateUser.mockRejectedValue(new Error('rede'));
    else mocks.updateUser.mockResolvedValue({ error });
    renderPage();
    fireEvent.change(screen.getByLabelText('Nova senha'), { target: { value: 'senhaSegura1!' } });
    fireEvent.change(screen.getByLabelText('Repita a senha'), { target: { value: 'senhaSegura1!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar nova senha' }));
    return screen.findByRole('alert');
  }

  it('link vencido explica a causa e oferece o link para pedir novo acesso (E-157)', async () => {
    const alert = await submitWith({ code: 'session_not_found', message: 'Auth session missing!' });
    expect(alert).toHaveTextContent('Seu link de acesso venceu ou já foi usado.');
    expect(screen.getByRole('link', { name: 'Peça um novo link de acesso' })).toHaveAttribute('href', '/entrar');
  });

  it('senha igual à atual e senha fraca têm frases próprias, sem mandar pedir novo link (E-157)', async () => {
    const same = await submitWith({ code: 'same_password' });
    expect(same).toHaveTextContent('Esta já é a sua senha atual.');
    expect(screen.queryByRole('link', { name: /novo link/ })).toBeNull();
    cleanup();
    const weak = await submitWith({ code: 'weak_password' });
    expect(weak).toHaveTextContent('fácil de adivinhar');
  });

  it('falha de rede também cai no caminho de novo link (E-157)', async () => {
    await submitWith(null, true);
    expect(screen.getByRole('link', { name: 'Peça um novo link de acesso' })).toBeInTheDocument();
  });
});
