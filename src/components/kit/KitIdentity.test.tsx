/**
 * Z-178 · Cor e ícone são escolha da pessoa; a sugestão só preenche.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import KitIdentity, { type KitIdentityValue } from './KitIdentity';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function setup(value: KitIdentityValue = { nome: '', cor: null, icone: null }) {
  const onChange = vi.fn();
  render(<KitIdentity value={value} onChange={onChange} nomeComposicao="Minha composição" />);
  return { onChange };
}

describe('KitIdentity (Z-178)', () => {
  it('edita o nome e alterna cor pela lista fechada', () => {
    const { onChange } = setup();
    fireEvent.change(screen.getByLabelText(/nome do kit/i), { target: { value: 'Boas-vindas' } });
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ nome: 'Boas-vindas' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cor turquesa' }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ cor: 'turquesa' }));
  });

  it('alterna o ícone e desmarca ao clicar de novo', () => {
    const { onChange } = setup({ nome: 'Kit', cor: null, icone: 'Rocket' });
    const botao = screen.getByRole('button', { name: 'Ícone Rocket' });
    expect(botao).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(botao);
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ icone: null }));
  });

  it('aplica a sugestão do servidor', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ nome: 'Boas-vindas 2027', cor: 'verde', icone: 'Gift', source: 'model' }), { status: 200 })));
    const { onChange } = setup({ nome: 'Boas-vindas', cor: null, icone: null });
    fireEvent.click(screen.getByRole('button', { name: /sugerir identidade/i }));
    await waitFor(() => expect(onChange).toHaveBeenCalledWith({ nome: 'Boas-vindas 2027', cor: 'verde', icone: 'Gift' }));
    expect(screen.getByRole('status')).toHaveTextContent(/Sugestão aplicada/i);
  });

  it('fallback do servidor não altera nada', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ nome: null, cor: null, icone: null, source: 'fallback' }), { status: 200 })));
    const { onChange } = setup({ nome: 'Boas-vindas', cor: null, icone: null });
    fireEvent.click(screen.getByRole('button', { name: /sugerir identidade/i }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/Não deu para sugerir/i));
    expect(onChange).not.toHaveBeenCalled();
  });
});
