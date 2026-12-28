import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ fetchQuote: vi.fn(), requestAdjustment: vi.fn() }));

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
  requestMyQuoteAdjustment: mocks.requestAdjustment,
}));

import CustomerQuotePage from './CustomerQuotePage';
import { ADJUSTMENT_PENDING_LIMIT_MESSAGE, CustomerAreaError } from '../lib/customerAccount';

const pedidoCliente = {
  id: '11111111-1111-4111-8111-111111111111', protocol: 'PB-2026-0001', status: 'new', createdAt: '2026-11-20T12:00:00.000Z',
  submittedAt: '2026-11-20T12:00:00.000Z', company: 'Empresa Exemplo', contactName: 'Ana', email: 'ana@empresa.test', phone: '(11) 99999-9999',
  city: null, desiredDeadline: null, notes: null, campaign: null, briefing: null, items: [], events: [], proposals: [],
};

function renderPage() {
  return render(<MemoryRouter initialEntries={[`/minha-conta/orcamentos/${pedidoCliente.id}`]}><Routes><Route path="/minha-conta/orcamentos/:id" element={<CustomerQuotePage />} /></Routes></MemoryRouter>);
}

describe('pedido de ajuste na Área do Cliente', () => {
  beforeEach(() => {
    mocks.fetchQuote.mockReset().mockResolvedValue(pedidoCliente);
    mocks.requestAdjustment.mockReset().mockResolvedValue({ ok: true });
  });

  it('mensagem curta mostra o motivo, não um erro de conexão (E-068)', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Empresa Exemplo' });
    fireEvent.change(await screen.findByLabelText('O que você gostaria de revisar?'), { target: { value: 'x' } });
    fireEvent.click(screen.getByRole('button', { name: /ajuste/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Escreva pelo menos 2 caracteres');
    expect(mocks.requestAdjustment).not.toHaveBeenCalled();
  });

  it('a confirmação de envio continua na tela depois de atualizar o orçamento (E-066)', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Empresa Exemplo' });
    fireEvent.change(await screen.findByLabelText('O que você gostaria de revisar?'), { target: { value: 'Trocar a cor para azul' } });
    fireEvent.click(screen.getByRole('button', { name: /ajuste/i }));
    await waitFor(() => expect(mocks.requestAdjustment).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(mocks.fetchQuote).toHaveBeenCalledTimes(2));
    expect(screen.getByText(/Pedido de ajuste enviado/)).toBeInTheDocument();
  });

  it('E-067: falha desconhecida da RPC vira frase gen?rica em portugu?s, sem o texto do banco', async () => {
    mocks.requestAdjustment.mockRejectedValue(Object.assign(new Error('quote_not_found (SQLSTATE P0002)'), { code: 'P0002' }));
    renderPage();
    await screen.findByRole('heading', { name: 'Empresa Exemplo' });
    fireEvent.change(await screen.findByLabelText(/revisar/i), { target: { value: 'Trocar a cor para azul' } });
    fireEvent.click(screen.getByRole('button', { name: /ajuste/i }));
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent(/^N\u00e3o conseguimos enviar o pedido de ajuste agora\. Tente novamente em alguns instantes\.$/);
    expect(alerta).not.toHaveTextContent(/quote_not_found|SQLSTATE|P0002/);
  });

  it('E-067: limite de 3 ajustes pendentes mant?m a frase espec?fica e o caminho para falar com a equipe', async () => {
    mocks.requestAdjustment.mockRejectedValue(new CustomerAreaError('too_many_pending_adjustments', 'too_many_pending_adjustments'));
    renderPage();
    await screen.findByRole('heading', { name: 'Empresa Exemplo' });
    fireEvent.change(await screen.findByLabelText(/revisar/i), { target: { value: 'Trocar a cor para azul' } });
    fireEvent.click(screen.getByRole('button', { name: /ajuste/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(ADJUSTMENT_PENDING_LIMIT_MESSAGE);
    expect(screen.getByRole('link', { name: 'Falar com a equipe' })).toHaveAttribute('href', '/contato');
  });

  it('E-067: falha de rede no envio diz que o pedido não foi enviado', async () => {
    mocks.requestAdjustment.mockRejectedValue(new CustomerAreaError('unavailable', 'TypeError: Failed to fetch'));
    renderPage();
    fireEvent.change(await screen.findByLabelText(/revisar/i), { target: { value: 'Trocar a cor para azul' } });
    fireEvent.click(screen.getByRole('button', { name: /ajuste/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/^Não conseguimos enviar o pedido de ajuste agora\. Tente novamente em alguns instantes\.$/);
  });

  it('E-067: motivo conhecido da RPC continua com a frase própria', async () => {
    mocks.requestAdjustment.mockRejectedValue(new CustomerAreaError('rate_limit_exceeded', 'rate_limit_exceeded'));
    renderPage();
    fireEvent.change(await screen.findByLabelText(/revisar/i), { target: { value: 'Trocar a cor para azul' } });
    fireEvent.click(screen.getByRole('button', { name: /ajuste/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Você enviou 5 ajustes nesta última hora.');
  });

  it('imagem do item que nao carrega e trocada pela imagem de reserva (E-082)', async () => {
    mocks.fetchQuote.mockResolvedValue({
      ...pedidoCliente,
      items: [{ key: 'item-1', name: 'Mochila', sku: 'MO-42', quantity: 100, imageUrl: '/x.webp' }],
    });
    renderPage();
    await screen.findByText('Mochila');
    const imagem = document.querySelector<HTMLImageElement>('.customer-detail-items img');
    expect(imagem).toHaveAttribute('src', '/x.webp');
    fireEvent.error(imagem!);
    expect(imagem).toHaveAttribute('src', '/images/product-placeholder.svg');
  });
});
