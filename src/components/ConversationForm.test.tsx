import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadContactDraft, saveContactDraft, EMPTY_CONTACT_LEAD } from '../lib/contactDraft';
import { ConversationForm } from './ConversationForm';
import { ClientRequestError } from '../lib/http';

const mocks = vi.hoisted(() => ({ submit: vi.fn(), build: vi.fn(() => ({})), track: vi.fn() }));

vi.mock('../lib/contactRequest', () => ({
  buildContactPayload: mocks.build,
  submitContactRequest: mocks.submit,
}));

vi.mock('../lib/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/analytics')>()),
  trackFunnelEvent: mocks.track,
}));

describe('formulário de conversa', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    mocks.submit.mockReset().mockImplementation(() => new Promise(() => undefined));
    mocks.build.mockClear();
    mocks.track.mockClear();
  });

  it('congela os dados enquanto o envio está em andamento para não apagar edições tardias', async () => {
    render(<MemoryRouter><ConversationForm /></MemoryRouter>);

    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText('E-mail *'), { target: { value: 'ana@example.test' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
    fireEvent.click(screen.getByRole('button', { name: /Falar com a Promo/ }));

    await waitFor(() => expect(mocks.submit).toHaveBeenCalledTimes(1));
    expect(screen.getByLabelText('Seu nome *')).toBeDisabled();
    expect(screen.getByLabelText('E-mail *')).toBeDisabled();
    expect(screen.getByLabelText(/Li o aviso de privacidade/)).toBeDisabled();
    const enviando = screen.getByRole('button', { name: 'Enviando…' });
    expect(enviando).toBeDisabled();
    // N-082: o envio é anunciado e o botão se marca como ocupado.
    expect(enviando).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Enviando sua mensagem.')).toBeInTheDocument();
  });

  it('registra contact_submitted no canal do formulário quando a API aceita', async () => {
    mocks.submit.mockResolvedValue({ mode: 'api', requestId: 'ORC-1' });
    render(<MemoryRouter><ConversationForm /></MemoryRouter>);

    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText('E-mail *'), { target: { value: 'ana@example.test' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
    fireEvent.click(screen.getByRole('button', { name: /Falar com a Promo/ }));

    await waitFor(() => expect(mocks.track).toHaveBeenCalledWith('contact_submitted', { channel: 'form', has_message: false }));
    expect(mocks.track).toHaveBeenCalledTimes(1);
  });

  // Z-106: falha de envio tem que dizer o que houve, que o texto continua salvo
  // e qual o proximo passo ? sem isso o visitante reescreve tudo por achar que perdeu.
  it('quando o envio falha, avisa que o rascunho continua salvo e oferece o WhatsApp (Z-106)', async () => {
    mocks.submit.mockRejectedValue(new ClientRequestError('falha de rede', 0));
    render(<MemoryRouter><ConversationForm /></MemoryRouter>);

    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText('E-mail *'), { target: { value: 'ana@example.test' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
    fireEvent.click(screen.getByRole('button', { name: /Falar com a Promo/ }));

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent(/continua salvo neste navegador/i);
    expect(alerta).toHaveTextContent(/WhatsApp/i);
    expect(loadContactDraft()?.name).toBe('Ana Souza');
  });

  it('registra rascunho de e-mail, e não contato enviado, quando o envio cai no fallback', async () => {
    mocks.submit.mockResolvedValue({ mode: 'email', href: 'mailto:contato@promo.test' });
    render(<MemoryRouter><ConversationForm /></MemoryRouter>);

    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText('E-mail *'), { target: { value: 'ana@example.test' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
    fireEvent.click(screen.getByRole('button', { name: /Falar com a Promo/ }));

    await waitFor(() => expect(mocks.track).toHaveBeenCalledWith('contact_draft_opened', { has_message: false }));
    expect(mocks.track).not.toHaveBeenCalledWith('contact_submitted', expect.anything());
  });

  it('não registra contact_submitted quando o envio falha', async () => {
    mocks.submit.mockRejectedValue(new Error('falhou'));
    render(<MemoryRouter><ConversationForm /></MemoryRouter>);

    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText('E-mail *'), { target: { value: 'ana@example.test' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
    fireEvent.click(screen.getByRole('button', { name: /Falar com a Promo/ }));

    await waitFor(() => expect(screen.getByText('falhou')).toBeInTheDocument());
    expect(mocks.track).not.toHaveBeenCalled();
  });
  it('retoma o que foi escrito antes e avisa que recuperou', () => {
    saveContactDraft({ ...EMPTY_CONTACT_LEAD, name: 'Ana Souza', message: 'Kit para 200 pessoas' });
    render(<MemoryRouter><ConversationForm /></MemoryRouter>);

    expect(screen.getByLabelText('Seu nome *')).toHaveValue('Ana Souza');
    expect(screen.getByLabelText(/O que você quer fazer acontecer/)).toHaveValue('Kit para 200 pessoas');
    expect(screen.getByText(/Recuperamos o que você estava escrevendo/)).toBeVisible();
    expect(screen.getByLabelText(/Li o aviso de privacidade/)).not.toBeChecked();
  });

  it('apaga o rascunho a pedido', () => {
    render(<MemoryRouter><ConversationForm /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    expect(loadContactDraft().name).toBe('Ana Souza');

    fireEvent.click(screen.getByRole('button', { name: 'Apagar rascunho' }));

    expect(screen.getByLabelText('Seu nome *')).toHaveValue('');
    expect(loadContactDraft().name).toBe('');
    expect(screen.getByText(/O rascunho foi apagado deste navegador/)).toBeVisible();
  });

  // N-143: apagar o rascunho do contato tem volta, como na seleção de produtos.
  it('desfazer devolve o que foi apagado e regrava o rascunho', () => {
    render(<MemoryRouter><ConversationForm /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apagar rascunho' }));
    fireEvent.click(screen.getByRole('button', { name: 'Desfazer' }));

    expect(screen.getByLabelText('Seu nome *')).toHaveValue('Ana Souza');
    expect(loadContactDraft().name).toBe('Ana Souza');
    expect(screen.queryByRole('button', { name: 'Desfazer' })).toBeNull();
  });

  it('exige telefone quando o canal escolhido é WhatsApp ou telefone (E-158)', () => {
    render(<MemoryRouter><ConversationForm /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText('E-mail *'), { target: { value: 'ana@example.test' } });
    fireEvent.change(screen.getByLabelText(/Como prefere conversar/), { target: { value: 'whatsapp' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
    fireEvent.click(screen.getByRole('button', { name: /Falar com a Promo/ }));
    expect(mocks.submit).not.toHaveBeenCalled();
    const phone = screen.getByLabelText(/Telefone \/ WhatsApp/);
    expect(phone).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText(/Informe um telefone com DDD para conversarmos pelo WhatsApp/)).toBeInTheDocument();
  });

  it('oferece o WhatsApp como saída quando o envio falha (E-159)', async () => {
    mocks.submit.mockRejectedValueOnce(new Error('Não conseguimos enviar agora.'));
    render(<MemoryRouter><ConversationForm /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText('E-mail *'), { target: { value: 'ana@example.test' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
    fireEvent.click(screen.getByRole('button', { name: /Falar com a Promo/ }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Não conseguimos enviar agora.');
    expect(screen.getByRole('link', { name: /fale com a gente pelo WhatsApp/ })).toHaveAttribute('href', expect.stringMatching(/^https:\/\/wa\.me\/\d+\?text=/));
  });

  // D29: quando o backend não está configurado, o texto principal já cita
  // WhatsApp/telefone — a frase extra do rodapé seria repetida e some.
  it('não repete o link do WhatsApp quando o texto principal já cita o canal', async () => {
    mocks.submit.mockRejectedValueOnce(new ClientRequestError('indisponível', 503, 'backend_not_configured'));
    render(<MemoryRouter><ConversationForm /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText('E-mail *'), { target: { value: 'ana@example.test' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
    fireEvent.click(screen.getByRole('button', { name: /Falar com a Promo/ }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Fale com a gente pelo WhatsApp ou telefone');
    expect(screen.queryByRole('link', { name: /fale com a gente pelo WhatsApp/ })).toBeNull();
  });

  // D29: a incerteza do contato nunca cita "Meus orçamentos" (a mensagem de
  // contato não aparece na conta) e apaga a tentativa guardada no 409.
  it('timeout no contato não cita a conta do cliente', async () => {
    mocks.submit.mockRejectedValueOnce(new ClientRequestError('timeout', undefined, 'client_timeout'));
    render(<MemoryRouter><ConversationForm /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText('E-mail *'), { target: { value: 'ana@example.test' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
    fireEvent.click(screen.getByRole('button', { name: /Falar com a Promo/ }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('não sabemos se chegou');
    expect(alert).not.toHaveTextContent('Meus orçamentos');
  });

  it('409 de conflito apaga a tentativa guardada', async () => {
    mocks.submit.mockRejectedValueOnce(new ClientRequestError('conflito', 409, 'idempotency_conflict'));
    render(<MemoryRouter><ConversationForm /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText('E-mail *'), { target: { value: 'ana@example.test' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
    fireEvent.click(screen.getByRole('button', { name: /Falar com a Promo/ }));
    await screen.findByRole('alert');
    expect(window.sessionStorage.getItem('promo-brindes:contact-attempt')).toBeNull();
  });

  it('lista cada canal uma única vez, com a opção vazia como instrução (E-152)', () => {
    render(<MemoryRouter><ConversationForm /></MemoryRouter>);
    const labels = Array.from((screen.getByLabelText(/Como prefere conversar/) as HTMLSelectElement).options).map((option) => option.textContent);
    // E-152: a opção vazia já é a instrução; "Sem preferência" não se repete na lista.
    expect(labels).toEqual(['Selecione um canal', 'Por e-mail', 'Por telefone', 'Por WhatsApp']);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it('marca no próprio campo o erro que o servidor devolveu em fields (E-035)', async () => {
    mocks.submit.mockRejectedValueOnce(new ClientRequestError('Informe um e-mail válido.', 422, 'validation_failed', [
      { field: 'contact.email', code: 'invalid_format', message: 'Informe um e-mail válido.' },
    ]));
    render(<MemoryRouter><ConversationForm /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText('E-mail *'), { target: { value: 'ana@example.test' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
    fireEvent.click(screen.getByRole('button', { name: /Falar com a Promo/ }));
    await waitFor(() => expect(screen.getByLabelText('E-mail *')).toHaveAttribute('aria-invalid', 'true'));
    expect(screen.getByLabelText('E-mail *')).toHaveAccessibleDescription('Informe um e-mail válido.');
    await waitFor(() => expect(screen.getByLabelText('E-mail *')).toHaveFocus());
  });

  it('aponta nome, e-mail e telefone ao sair do campo, sem esperar o envio (Z-105)', () => {
    render(<MemoryRouter><ConversationForm /></MemoryRouter>);
    const name = screen.getByLabelText('Seu nome *');
    const email = screen.getByLabelText('E-mail *');
    const phone = screen.getByLabelText(/Telefone \/ WhatsApp/);

    fireEvent.blur(name);
    fireEvent.change(email, { target: { value: 'ana@' } });
    fireEvent.blur(email);
    fireEvent.change(phone, { target: { value: '11' } });
    fireEvent.blur(phone);

    expect(name).toHaveAccessibleDescription('Conte para a gente como chamar você.');
    expect(email).toHaveAccessibleDescription('Informe um e-mail válido.');
    expect(phone).toHaveAccessibleDescription('Inclua o DDD ou deixe o telefone em branco.');
    expect(phone).toHaveAttribute('aria-invalid', 'true');

    fireEvent.change(email, { target: { value: 'ana@example.test' } });
    expect(email).toHaveAttribute('aria-invalid', 'false');
    expect(mocks.submit).not.toHaveBeenCalled();
  });

  it('não cobra o telefone opcional deixado em branco ao sair do campo (Z-105)', () => {
    render(<MemoryRouter><ConversationForm /></MemoryRouter>);
    const phone = screen.getByLabelText(/Telefone \/ WhatsApp/);
    fireEvent.blur(phone);
    expect(phone).toHaveAttribute('aria-invalid', 'false');
  });

  it('reavalia o erro de telefone já exibido quando o canal muda (Z-105)', () => {
    render(<MemoryRouter><ConversationForm /></MemoryRouter>);
    const phone = screen.getByLabelText(/Telefone \/ WhatsApp/);
    const channel = screen.getByLabelText(/Como prefere conversar/);

    fireEvent.change(channel, { target: { value: 'telefone' } });
    fireEvent.blur(phone);
    expect(phone).toHaveAccessibleDescription(/conversarmos por telefone/);

    fireEvent.change(channel, { target: { value: 'whatsapp' } });
    expect(phone).toHaveAccessibleDescription(/conversarmos pelo WhatsApp/);

    fireEvent.change(channel, { target: { value: 'email' } });
    expect(phone).toHaveAttribute('aria-invalid', 'false');
  });
});
