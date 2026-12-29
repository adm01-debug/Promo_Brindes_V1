import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ fetch: vi.fn() }));

vi.mock('../lib/commercialBackoffice', async () => {
  const actual = await vi.importActual<typeof import('../lib/commercialBackoffice')>('../lib/commercialBackoffice');
  return { ...actual, fetchApprovalActivityByEmail: mocks.fetch };
});

import { BackofficeQuoteApproval, approvalActivitySummary, approvalEntryLine } from './BackofficeQuoteApproval';

const TOKEN = '11111111-1111-4111-8111-111111111111';

afterEach(() => { cleanup(); mocks.fetch.mockReset(); });

const entry = { acao: 'aprovo', nome: 'Ana', item: null, em: '2026-12-25T17:30:00Z', selecao: TOKEN };

describe('resposta da aprovacao dentro do pedido (Z-218)', () => {
  it('escreve a linha com acao, nome e data', () => {
    expect(approvalEntryLine(entry)).toContain('Aprovou por Ana em');
    expect(approvalEntryLine({ ...entry, nome: null, em: '' })).toBe('Aprovou');
  });

  it('distingue respondido, enviado sem resposta e sem link', () => {
    expect(approvalActivitySummary({ eventos: [entry], links: 1 })).toContain('1 resposta');
    expect(approvalActivitySummary({ eventos: [entry, entry], links: 1 })).toContain('2 respostas');
    expect(approvalActivitySummary({ eventos: [], links: 2 })).toContain('ainda não teve resposta');
    expect(approvalActivitySummary({ eventos: [], links: 0 })).toContain('Nenhum link de aprovação');
  });

  it('busca pelo e-mail do pedido e lista quem aprovou', async () => {
    mocks.fetch.mockResolvedValue({ eventos: [entry], links: 1 });
    render(<BackofficeQuoteApproval email="ana@empresa.com.br" />);
    await waitFor(() => expect(screen.getByText(/Aprovou por Ana em/)).toBeTruthy());
    expect(mocks.fetch).toHaveBeenCalledWith('ana@empresa.com.br');
  });

  it('avisa o operador quando ele nao tem acesso', async () => {
    const denied = Object.assign(new Error('not_a_site_operator'), { code: '42501', message: 'not_a_site_operator' });
    mocks.fetch.mockRejectedValue(denied);
    render(<BackofficeQuoteApproval email="ana@empresa.com.br" />);
    await waitFor(() => expect(screen.getByText(/não tem acesso ao back-office/i)).toBeTruthy());
  });

  it('nao afirma "sem resposta" quando a leitura falha', async () => {
    mocks.fetch.mockRejectedValue(new Error('commercial_backoffice_invalid_approval_activity'));
    render(<BackofficeQuoteApproval email="ana@empresa.com.br" />);
    await waitFor(() => expect(screen.getByText(/Não foi possível ler as respostas do link/)).toBeTruthy());
    expect(screen.queryByText(/Nenhum link de aprovação/)).toBeNull();
  });
});