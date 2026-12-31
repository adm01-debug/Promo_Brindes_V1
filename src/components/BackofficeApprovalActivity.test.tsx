import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ fetch: vi.fn() }));

vi.mock('../lib/approvalResponses', async () => {
  const actual = await vi.importActual<typeof import('../lib/approvalResponses')>('../lib/approvalResponses');
  return { ...actual, fetchApprovalResponses: mocks.fetch };
});

import { BackofficeApprovalActivity, approvalActivityLine, approvalTokenFromInput } from './BackofficeApprovalActivity';

const TOKEN = '11111111-1111-4111-8111-111111111111';

afterEach(() => { cleanup(); mocks.fetch.mockReset(); });

async function consult(value: string) {
  fireEvent.change(screen.getByLabelText('Link ou código da seleção'), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'Ver respostas' }));
}

describe('respostas do link de aprovacao no back-office (Z-218)', () => {
  it('aceita o link inteiro, o codigo solto, e recusa o resto', () => {
    expect(approvalTokenFromInput(`/aprovar/${TOKEN}?c=abc.def`)).toBe(TOKEN);
    expect(approvalTokenFromInput(`https://promobrindes.com.br/aprovar/${TOKEN}`)).toBe(TOKEN);
    expect(approvalTokenFromInput(`  ${TOKEN.toUpperCase()}  `)).toBe(TOKEN);
    expect(approvalTokenFromInput('https://promobrindes.com.br/catalogo')).toBe('');
    expect(approvalTokenFromInput('')).toBe('');
  });

  it('mostra quem respondeu, quando e o que respondeu', () => {
    const line = approvalActivityLine({ acao: 'aprovo', nome: 'Ana', em: '2026-12-25T17:30:00Z' });
    expect(line).toContain('Aprovou por Ana em');
    expect(approvalActivityLine({ acao: 'quero-mudar', nome: null, em: '' })).toBe('Pediu ajuste');
  });

  it('Z-210: a linha do pedido de ajuste leva o recado de quem pediu', () => {
    expect(approvalActivityLine({ acao: 'quero-mudar', nome: null, recado: 'trocar a cor da garrafa', em: '' }))
      .toBe('Pediu ajuste: trocar a cor da garrafa');
    // Sem recado, a linha segue exatamente como antes da Z-210.
    expect(approvalActivityLine({ acao: 'quero-mudar', nome: null, em: '' })).toBe('Pediu ajuste');
  });

  it('lista as respostas que o servidor devolveu', async () => {
    mocks.fetch.mockResolvedValue({ status: 'ok', entries: [{ acao: 'aprovo', nome: 'Ana', em: '2026-12-25T17:30:00Z' }] });
    render(<BackofficeApprovalActivity />);
    await consult(`/aprovar/${TOKEN}?c=xyz`);
    await waitFor(() => expect(screen.getByText(/Aprovou por Ana em/)).toBeTruthy());
    expect(mocks.fetch).toHaveBeenCalledWith(TOKEN);
  });

  it('avisa quando ninguem respondeu', async () => {
    mocks.fetch.mockResolvedValue({ status: 'ok', entries: [] });
    render(<BackofficeApprovalActivity />);
    await consult(TOKEN);
    await waitFor(() => expect(screen.getByText('Ninguém respondeu este link ainda.')).toBeTruthy());
  });

  it('nao chama o servidor com link invalido', async () => {
    render(<BackofficeApprovalActivity />);
    await consult('https://promobrindes.com.br/catalogo');
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Não encontrei um código válido'));
    expect(mocks.fetch).not.toHaveBeenCalled();
  });

  it('avisa sem travar quando o servidor nao responde', async () => {
    mocks.fetch.mockResolvedValue({ status: 'unavailable' });
    render(<BackofficeApprovalActivity />);
    await consult(TOKEN);
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Não conseguimos ler as respostas agora'));
  });

  it('abre ja consultando quando chega pelo link de back-office', async () => {
    mocks.fetch.mockResolvedValue({ status: 'ok', entries: [] });
    render(<BackofficeApprovalActivity initialToken={TOKEN} />);
    fireEvent.click(screen.getByRole('button', { name: 'Ver respostas' }));
    await waitFor(() => expect(mocks.fetch).toHaveBeenCalledWith(TOKEN));
  });
});
