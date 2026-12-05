import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  claimHistory: vi.fn(() => Promise.resolve()),
  fetchMyQuoteRequests: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  fetchMyDataAccess: vi.fn(),
  correctMyData: vi.fn(() => Promise.resolve()),
  track: vi.fn(),
}));
const auth = { user: { id: 'u1', email: 'ana@empresa.test' }, identityEpoch: 1, claimHistory: mocks.claimHistory, signOut: vi.fn() };

vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../components/CustomerRoute', () => ({ CustomerRoute: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('../components/SavedSelections', () => ({ SavedSelections: () => null }));
vi.mock('../context/customerAuth', () => ({ useCustomerAuth: () => auth }));
vi.mock('../lib/analytics', () => ({ trackFunnelEvent: mocks.track }));
vi.mock('../lib/customerAccount', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/customerAccount')>()),
  fetchMyQuoteRequests: mocks.fetchMyQuoteRequests,
  fetchMyDataAccess: mocks.fetchMyDataAccess,
  correctMyData: mocks.correctMyData,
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
});
