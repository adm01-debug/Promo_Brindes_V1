/**
 * Z-179 · O campo de frase aplica o que o servidor devolveu e nunca afirma
 * sugestão quando a resposta é fallback.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import KitPrompt from './KitPrompt';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const FRASE = 'Quero um mimo para receber os novos estagiários em março.';

function mockFetch(body: unknown, status = 200) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('KitPrompt (Z-179)', () => {
  it('mantém o botão desabilitado até a frase ter corpo', () => {
    render(<KitPrompt onSuggest={vi.fn()} />);
    const botao = screen.getByRole('button', { name: /sugerir kit/i });
    expect(botao).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/descreva em uma frase/i), { target: { value: FRASE } });
    expect(botao).toBeEnabled();
  });

  it('aplica a sugestão do modelo e avisa que é só uma sugestão', async () => {
    mockFetch({ mode: 'kit', templateId: 'experiencia', justificativa: 'Trio cai bem em boas-vindas.', categorias: ['Canecas'], caixa: 'padrao', rejected: [], source: 'model' });
    const onSuggest = vi.fn();
    render(<KitPrompt onSuggest={onSuggest} />);
    fireEvent.change(screen.getByLabelText(/descreva em uma frase/i), { target: { value: FRASE } });
    fireEvent.click(screen.getByRole('button', { name: /sugerir kit/i }));
    await waitFor(() => expect(onSuggest).toHaveBeenCalledWith(expect.objectContaining({ templateId: 'experiencia' })));
    expect(screen.getByRole('status')).toHaveTextContent(/só uma sugestão|Aplicamos a sugestão/i);
  });

  it('não aplica nada e explica quando a resposta é fallback', async () => {
    mockFetch({ mode: 'kit', templateId: null, justificativa: '', categorias: [], caixa: null, rejected: [], source: 'fallback' });
    const onSuggest = vi.fn();
    render(<KitPrompt onSuggest={onSuggest} />);
    fireEvent.change(screen.getByLabelText(/descreva em uma frase/i), { target: { value: FRASE } });
    fireEvent.click(screen.getByRole('button', { name: /sugerir kit/i }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/Não deu para sugerir/i));
    expect(onSuggest).not.toHaveBeenCalled();
  });

  it('erro de rede não trava a tela', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    const onSuggest = vi.fn();
    render(<KitPrompt onSuggest={onSuggest} />);
    fireEvent.change(screen.getByLabelText(/descreva em uma frase/i), { target: { value: FRASE } });
    fireEvent.click(screen.getByRole('button', { name: /sugerir kit/i }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/Sem conexão/i));
    expect(onSuggest).not.toHaveBeenCalled();
  });
});
