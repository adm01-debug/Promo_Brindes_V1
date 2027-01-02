import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SiteRpcError } from '../lib/visitorErrors';

const mocks = vi.hoisted(() => ({
  claimHistory: vi.fn(() => Promise.resolve()),
  fetchMyQuoteRequests: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  fetchMyDataAccess: vi.fn(),
  fetchMyInvite: vi.fn<() => Promise<{ state: string; sentAt: string; acceptedAt: null } | null>>(() => Promise.resolve(null)),
  correctMyData: vi.fn(() => Promise.resolve()),
  withdrawMyWhatsappConsent: vi.fn(),
  track: vi.fn(),
}));
const auth = { user: { id: 'u1', email: 'ana@empresa.test' }, identityEpoch: 1, claimHistory: mocks.claimHistory, signOut: vi.fn() };

vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../components/CustomerRoute', () => ({ CustomerRoute: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('../components/SavedSelections', () => ({ SavedSelections: () => null }));
vi.mock('../components/account/MyMagazines', () => ({ MyMagazines: () => null }));
vi.mock('../components/account/MyKits', () => ({ MyKits: () => null }));
vi.mock('../components/account/MockupGallery', () => ({ MockupGallery: () => null }));
vi.mock('../components/account/CompanyCalendar', () => ({ CompanyCalendar: () => null }));
vi.mock('../context/customerAuth', () => ({ useCustomerAuth: () => auth }));
vi.mock('../lib/analytics', () => ({ trackFunnelEvent: mocks.track }));
vi.mock('../lib/customerAccount', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/customerAccount')>()),
  fetchMyQuoteRequests: mocks.fetchMyQuoteRequests,
  fetchMyDataAccess: mocks.fetchMyDataAccess,
  fetchMyInvite: mocks.fetchMyInvite,
  correctMyData: mocks.correctMyData,
  withdrawMyWhatsappConsent: mocks.withdrawMyWhatsappConsent,
}));

import CustomerAccountPage from './CustomerAccountPage';

const report = { profile: { displayName: 'Ana', company: 'Empresa' }, counts: { quotes: 2, selections: 1, favorites: 0, contacts: 1 } };
const renderPage = () => render(<MemoryRouter initialEntries={['/minha-conta']}><CustomerAccountPage /></MemoryRouter>);

describe('Área do Cliente', () => {
  afterEach(() => { cleanup(); vi.clearAllMocks(); });

  it('reivindica o histórico uma vez por identidade e só refaz a listagem ao filtrar (E-076)', async () => {
    mocks.fetchMyDataAccess.mockResolvedValue(report);
    renderPage();
    await waitFor(() => expect(mocks.fetchMyQuoteRequests).toHaveBeenCalledTimes(1));
    const status = screen.getByLabelText('Status');
    for (const value of ['new', 'triaged', '']) {
      const calls = mocks.fetchMyQuoteRequests.mock.calls.length;
      fireEvent.change(status, { target: { value } });
      await waitFor(() => expect(mocks.fetchMyQuoteRequests.mock.calls.length).toBe(calls + 1));
    }
    expect(mocks.claimHistory).toHaveBeenCalledTimes(1);
    expect(mocks.track.mock.calls.filter(([event]) => event === 'customer_history_viewed')).toHaveLength(1);
  });

  it('mostra o estado do acesso quando o administrador criou o convite', async () => {
    mocks.fetchMyDataAccess.mockResolvedValue(report);
    mocks.fetchMyInvite.mockResolvedValue({ state: 'sent', sentAt: '2026-12-31T12:00:00Z', acceptedAt: null });
    renderPage();
    expect(await screen.findByText(/Seu acesso foi criado pelo administrador/)).toBeInTheDocument();
  });

  it('sem convite nao aparece o cartao de acesso', async () => {
    mocks.fetchMyDataAccess.mockResolvedValue(report);
    mocks.fetchMyInvite.mockResolvedValue(null);
    renderPage();
    await waitFor(() => expect(mocks.fetchMyDataAccess).toHaveBeenCalled());
    expect(screen.queryByText(/Seu acesso foi criado pelo administrador/)).not.toBeInTheDocument();
  });

  it('falha no resumo dos dados mostra erro com nova tentativa, sem "Carregando…" junto (E-075)', async () => {
    mocks.fetchMyDataAccess.mockRejectedValueOnce(new Error('falhou')).mockResolvedValue(report);
    renderPage();
    const retry = await screen.findByRole('button', { name: 'Carregar meus dados de novo' });
    expect(screen.getByText('Não conseguimos carregar seus dados agora.')).toBeInTheDocument();
    expect(screen.queryByText('Carregando…')).not.toBeInTheDocument();
    fireEvent.click(retry);
    await waitFor(() => expect(mocks.fetchMyDataAccess).toHaveBeenCalledTimes(2));
    expect(await screen.findByText('Orçamentos')).toBeInTheDocument();
  });

  it('falha ao recarregar o resumo depois de salvar o perfil avisa e oferece nova tentativa (E-075)', async () => {
    mocks.fetchMyDataAccess.mockResolvedValueOnce(report).mockRejectedValueOnce(new Error('falhou')).mockResolvedValue(report);
    renderPage();
    expect(await screen.findByText('Orçamentos')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Salvar correção' }));
    const retry = await screen.findByRole('button', { name: 'Carregar meus dados de novo' });
    expect(mocks.correctMyData).toHaveBeenCalledWith('Ana', 'Empresa');
    expect(screen.getByText('Não conseguimos carregar seus dados agora.')).toBeInTheDocument();
    fireEvent.click(retry);
    await waitFor(() => expect(mocks.fetchMyDataAccess).toHaveBeenCalledTimes(3));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Carregar meus dados de novo' })).not.toBeInTheDocument());
    expect(screen.getByText('Orçamentos')).toBeInTheDocument();
  });

  // D29: a comparação passou de `error.message` para `.code` — este teste
  // garante que o SiteRpcError real (não um mock) ainda é traduzido certo.
  it('correção de perfil com campos inválidos mostra o texto traduzido pelo código', async () => {
    mocks.fetchMyDataAccess.mockResolvedValue(report);
    mocks.correctMyData.mockRejectedValueOnce(new SiteRpcError('invalid_profile_fields'));
    renderPage();
    expect(await screen.findByText('Orçamentos')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Salvar correção' }));
    expect(await screen.findByText('Confira os campos: nome de 2 a 100 caracteres e empresa de 2 a 150.')).toBeInTheDocument();
  });

  describe('Privacidade e comunicações', () => {
    const stopButton = () => screen.getByRole('button', { name: 'Parar cópias por WhatsApp em todos os pedidos' });

    it('pede confirmação e não chama a RPC ao cancelar', () => {
      mocks.fetchMyDataAccess.mockResolvedValue(report);
      renderPage();
      fireEvent.click(stopButton());
      fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
      expect(mocks.withdrawMyWhatsappConsent).not.toHaveBeenCalled();
      expect(stopButton()).toBeInTheDocument();
    });

    it('confirma, mostra enviando e informa pedidos atualizados e mensagens canceladas', async () => {
      mocks.fetchMyDataAccess.mockResolvedValue(report);
      let finish: (value: { requests: number; preferencesUpdated: number; notificationsCancelled: number }) => void = () => undefined;
      mocks.withdrawMyWhatsappConsent.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
      renderPage();
      fireEvent.click(stopButton());
      fireEvent.click(screen.getByRole('button', { name: 'Sim, parar as cópias' }));
      expect(mocks.withdrawMyWhatsappConsent).toHaveBeenCalledWith(null);
      expect(screen.getByRole('button', { name: 'Parando cópias…' })).toBeDisabled();
      finish({ requests: 3, preferencesUpdated: 3, notificationsCancelled: 1 });
      expect(await screen.findByText('✓ 3 pedidos atualizados · 1 mensagem pendente cancelada')).toBeInTheDocument();
      expect(stopButton()).toBeEnabled();
    });

    it('avisa quando nenhum pedido tinha cópia ativa', async () => {
      mocks.fetchMyDataAccess.mockResolvedValue(report);
      mocks.withdrawMyWhatsappConsent.mockResolvedValue({ requests: 3, preferencesUpdated: 0, notificationsCancelled: 0 });
      renderPage();
      fireEvent.click(stopButton());
      fireEvent.click(screen.getByRole('button', { name: 'Sim, parar as cópias' }));
      expect(await screen.findByText('Nenhum pedido seu tinha cópia por WhatsApp ativa.')).toBeInTheDocument();
    });

    it('sem pedido alterado, ainda informa as mensagens pendentes canceladas', async () => {
      mocks.fetchMyDataAccess.mockResolvedValue(report);
      mocks.withdrawMyWhatsappConsent.mockResolvedValue({ requests: 3, preferencesUpdated: 0, notificationsCancelled: 2 });
      renderPage();
      fireEvent.click(stopButton());
      fireEvent.click(screen.getByRole('button', { name: 'Sim, parar as cópias' }));
      expect(await screen.findByText('Nenhum pedido seu tinha cópia por WhatsApp ativa. · 2 mensagens pendentes canceladas')).toBeInTheDocument();
    });

    it('foca Cancelar ao abrir a confirmação, devolve o foco ao gatilho ao cancelar e Escape também cancela', () => {
      mocks.fetchMyDataAccess.mockResolvedValue(report);
      renderPage();
      fireEvent.click(stopButton());
      expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
      fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
      expect(stopButton()).toHaveFocus();
      fireEvent.click(stopButton());
      fireEvent.keyDown(screen.getByRole('button', { name: 'Cancelar' }), { key: 'Escape' });
      expect(stopButton()).toHaveFocus();
      expect(mocks.withdrawMyWhatsappConsent).not.toHaveBeenCalled();
    });

    it('falha mostra erro traduzido e permite tentar de novo', async () => {
      mocks.fetchMyDataAccess.mockResolvedValue(report);
      mocks.withdrawMyWhatsappConsent.mockRejectedValueOnce(new Error('rpc')).mockResolvedValue({ requests: 1, preferencesUpdated: 1, notificationsCancelled: 0 });
      renderPage();
      fireEvent.click(stopButton());
      fireEvent.click(screen.getByRole('button', { name: 'Sim, parar as cópias' }));
      expect(await screen.findByRole('alert')).toHaveTextContent(/.+/);
      fireEvent.click(screen.getByRole('button', { name: 'Sim, parar as cópias' }));
      expect(await screen.findByText('✓ 1 pedido atualizado')).toBeInTheDocument();
    });
  });
});
