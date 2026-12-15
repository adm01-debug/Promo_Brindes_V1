import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ fetchQuote: vi.fn(), correctPhone: vi.fn(), withdrawConsent: vi.fn(), withdrawWhatsapp: vi.fn() }));

vi.mock('../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: { id: 'u1', email: 'ana@empresa.test' }, loading: false, configured: true, identityEpoch: 0 }) }));
vi.mock('../components/CustomerRoute', () => ({ CustomerRoute: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../context/quoteCart', () => ({ useQuoteCart: () => ({ items: [] }) }));
vi.mock('../lib/siteFeatureFlags', () => ({ customerAdjustmentsEnabled: true, quoteDecisionGroupsEnabled: false }));
vi.mock('../lib/siteSupabase', () => ({ siteSupabase: null }));
vi.mock('../lib/analytics', () => ({ trackFunnelEvent: vi.fn() }));
vi.mock('../lib/customerAccount', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/customerAccount')>()),
  fetchMyQuoteRequest: mocks.fetchQuote,
  correctMyQuotePhone: mocks.correctPhone,
  withdrawMyQuoteContactConsent: mocks.withdrawConsent,
  withdrawMyWhatsappConsent: mocks.withdrawWhatsapp,
}));

import CustomerQuotePage from './CustomerQuotePage';
import { CustomerAreaError } from '../lib/customerAccount';

const customerAreaError = (reason: string) => new CustomerAreaError(reason, reason);

const pedidoCliente = {
  id: '11111111-1111-4111-8111-111111111111', protocol: 'PB-2026-0001', status: 'in_progress', createdAt: '2026-11-20T12:00:00.000Z',
  submittedAt: '2026-11-20T12:00:00.000Z', company: 'Empresa Exemplo', contactName: 'Ana', email: 'ana@empresa.test', phone: '(11) 99999-9999',
  city: null, desiredDeadline: null, notes: null, campaign: null, briefing: null, items: [], events: [], proposals: [],
};

function renderPage() {
  return render(<MemoryRouter initialEntries={[`/minha-conta/orcamentos/${pedidoCliente.id}`]}><Routes><Route path="/minha-conta/orcamentos/:id" element={<CustomerQuotePage />} /></Routes></MemoryRouter>);
}

describe('Seus dados neste pedido (Área do Cliente)', () => {
  beforeEach(() => {
    mocks.fetchQuote.mockReset().mockResolvedValue(pedidoCliente);
    mocks.correctPhone.mockReset().mockResolvedValue('(11) 91234-5678');
    mocks.withdrawConsent.mockReset().mockResolvedValue({ notificationsCancelled: 1 });
    mocks.withdrawWhatsapp.mockReset().mockResolvedValue({ requests: 1, notificationsCancelled: 0 });
  });

  it.each(['new', 'triaged', 'in_progress', 'quoted'])('mostra a seção com o pedido em aberto (%s)', async (status) => {
    mocks.fetchQuote.mockResolvedValue({ ...pedidoCliente, status });
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Seus dados neste pedido' })).toBeInTheDocument();
  });

  it('esconde a seção quando o pedido está encerrado', async () => {
    mocks.fetchQuote.mockResolvedValue({ ...pedidoCliente, status: 'closed' });
    renderPage();
    await screen.findByRole('heading', { name: 'Empresa Exemplo' });
    expect(screen.queryByRole('heading', { name: 'Seus dados neste pedido' })).not.toBeInTheDocument();
  });

  it('telefone inválido mostra a frase do contrato e a página não recarrega', async () => {
    mocks.correctPhone.mockRejectedValue(customerAreaError('invalid_phone'));
    renderPage();
    fireEvent.change(await screen.findByLabelText('Novo telefone'), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar telefone' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('telefone válido');
    expect(mocks.correctPhone).toHaveBeenCalledWith(pedidoCliente.id, '123');
    expect(mocks.fetchQuote).toHaveBeenCalledTimes(1);
  });

  it('telefone salvo atualiza o Briefing original sem recarregar', async () => {
    renderPage();
    fireEvent.change(await screen.findByLabelText('Novo telefone'), { target: { value: '(11) 91234-5678' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar telefone' }));
    expect(await screen.findByText(/Telefone atualizado/)).toBeInTheDocument();
    expect(screen.getByText(/Telefone atualizado/).closest('[role="status"]')).toBeInTheDocument();
    const briefing = screen.getByRole('heading', { name: 'Briefing original' }).closest('section') as HTMLElement;
    expect(within(briefing).getByText(/\(11\) 91234-5678/)).toBeInTheDocument();
    expect(mocks.fetchQuote).toHaveBeenCalledTimes(1);
  });

  it('pedido fechado no servidor mostra a mensagem traduzida de quote_request_not_open', async () => {
    mocks.correctPhone.mockRejectedValue(customerAreaError('quote_request_not_open'));
    renderPage();
    fireEvent.change(await screen.findByLabelText('Novo telefone'), { target: { value: '(11) 91234-5678' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar telefone' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('não aceita mais alterações');
  });

  it('mantém as regiões de status de telefone e WhatsApp montadas e vazias antes do sucesso', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Seus dados neste pedido' });
    const regioes = screen.getAllByRole('status');
    expect(regioes).toHaveLength(2);
    regioes.forEach((regiao) => expect(regiao).toBeEmptyDOMElement());
  });

  it('o subtítulo do briefing admite a correção do telefone', async () => {
    renderPage();
    expect(await screen.findByText(/exceto o telefone, que você pode corrigir/)).toBeInTheDocument();
    expect(screen.queryByText('Os dados abaixo não mudam depois do envio.')).not.toBeInTheDocument();
  });

  it('o cartão de WhatsApp não presume que o cliente autorizou a cópia', async () => {
    renderPage();
    expect(await screen.findByText('Se você autorizou a cópia por WhatsApp, pode parar aqui.')).toBeInTheDocument();
  });

  it('parar cópias por WhatsApp chama o pedido atual e confirma', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Parar cópias por WhatsApp deste pedido' }));
    expect(await screen.findByText('Pronto. Você não receberá mais cópias por WhatsApp deste pedido.')).toBeInTheDocument();
    expect(mocks.withdrawWhatsapp).toHaveBeenCalledWith(pedidoCliente.id);
  });

  it('retirar consentimento exige confirmação e cancelar não chama o servidor', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Retirar consentimento e encerrar pedido' }));
    const dialog = await screen.findByRole('dialog', { name: 'Encerrar este pedido?' });
    expect(mocks.withdrawConsent).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Manter pedido aberto' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(mocks.withdrawConsent).not.toHaveBeenCalled();
  });

  it('confirmar encerra o pedido, recarrega o detalhe e a seção some', async () => {
    mocks.fetchQuote.mockResolvedValueOnce(pedidoCliente).mockResolvedValueOnce({ ...pedidoCliente, status: 'closed' });
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Retirar consentimento e encerrar pedido' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Retirar consentimento e encerrar' }));
    await waitFor(() => expect(mocks.withdrawConsent).toHaveBeenCalledWith(pedidoCliente.id));
    expect(await screen.findByText(/Consentimento retirado/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Seus dados neste pedido' })).toHaveFocus());
    expect(screen.getByText('Encerrada', { selector: '.customer-status' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retirar consentimento e encerrar pedido' })).not.toBeInTheDocument();
    expect(mocks.fetchQuote).toHaveBeenCalledTimes(2);
  });

  it('erro ao encerrar mantém o diálogo aberto com a mensagem', async () => {
    mocks.withdrawConsent.mockRejectedValue(customerAreaError('quote_request_not_open'));
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Retirar consentimento e encerrar pedido' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Retirar consentimento e encerrar' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('não aceita mais alterações');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
