import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CustomerInvitesPage from './CustomerInvitesPage';
import {
  inviteCustomer,
  listCustomerInvites,
  markCustomerInvite,
  type SiteCustomerInvite,
  type SiteCustomerInvitePage,
} from '../lib/customerInvitesContract';

vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../lib/customerInvitesContract', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/customerInvitesContract')>()),
  listCustomerInvites: vi.fn(),
  inviteCustomer: vi.fn(),
  markCustomerInvite: vi.fn(),
}));

const listMock = vi.mocked(listCustomerInvites);
const inviteMock = vi.mocked(inviteCustomer);
const markMock = vi.mocked(markCustomerInvite);

const INVITE: SiteCustomerInvite = {
  id: 'inv-1',
  email: 'compras@empresa.com.br',
  state: 'pending',
  reason: 'pediu pelo telefone',
  lastError: null,
  sentAt: null,
  acceptedAt: null,
  createdAt: '2026-12-31T15:00:00Z',
};

const EMPTY_PAGE: SiteCustomerInvitePage = { items: [], total: 0, limit: 25, offset: 0, operator: 'Joaquim' };

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/admin/convites']}>
      <CustomerInvitesPage />
    </MemoryRouter>,
  );
}

afterEach(cleanup);

describe('CustomerInvitesPage', () => {
  beforeEach(() => {
    listMock.mockReset();
    inviteMock.mockReset();
    markMock.mockReset();
  });

  it('mostra a fila vazia com orientacao de primeiro convite', async () => {
    listMock.mockResolvedValue(EMPTY_PAGE);
    renderPage();
    expect(await screen.findByText(/Nenhum pedido de acesso/i)).toBeTruthy();
    expect(screen.getByText(/Administrador: Joaquim\./)).toBeTruthy();
  });

  it('registra um convite pelo e-mail e mostra o link de definir senha', async () => {
    listMock.mockResolvedValue(EMPTY_PAGE);
    inviteMock.mockResolvedValue(INVITE);
    renderPage();
    await screen.findByText(/Nenhum pedido de acesso/i);

    fireEvent.change(screen.getByLabelText(/E-mail do cliente que vai receber o acesso/i), {
      target: { value: ' compras@empresa.com.br ' },
    });
    fireEvent.change(screen.getByLabelText(/Observa\u00e7\u00e3o/i), { target: { value: 'pediu pelo telefone' } });
    fireEvent.click(screen.getByRole('button', { name: /Registrar convite/i }));

    await waitFor(() => expect(inviteMock).toHaveBeenCalledWith('compras@empresa.com.br', 'pediu pelo telefone'));
    expect(await screen.findByText('https://promobrindes.com.br/definir-senha?email=compras%40empresa.com.br')).toBeTruthy();
  });

  it('recusa e-mail que ja tem conta mostrando a orientacao de erro do contrato', async () => {
    listMock.mockResolvedValue(EMPTY_PAGE);
    inviteMock.mockRejectedValue({ message: 'invite_email_already_has_account' });
    renderPage();
    await screen.findByText(/Nenhum pedido de acesso/i);

    fireEvent.change(screen.getByLabelText(/E-mail do cliente que vai receber o acesso/i), {
      target: { value: 'compras@empresa.com.br' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Registrar convite/i }));

    expect((await screen.findByRole('alert')).textContent).toContain('Esqueci minha senha');
    expect(screen.queryByText(/Convite registrado para/i)).toBeNull();
  });

  it('bloqueia a tela quando a conta nao e operadora', async () => {
    listMock.mockRejectedValue({ code: '42501' });
    renderPage();
    expect(await screen.findByText(/Acesso restrito/i)).toBeTruthy();
  });

  it('marca o convite como enviado e recarrega a fila', async () => {
    listMock.mockResolvedValue({ ...EMPTY_PAGE, items: [INVITE], total: 1 });
    markMock.mockResolvedValue({ id: INVITE.id, state: 'sent' });
    renderPage();
    await screen.findByText('compras@empresa.com.br');

    fireEvent.click(screen.getByRole('button', { name: /Marcar como enviado/i }));

    await waitFor(() => expect(markMock).toHaveBeenCalledWith('inv-1', 'sent'));
    expect((await screen.findAllByRole('status')).some((node) => node.textContent?.includes('enviado.'))).toBe(true);
    expect(listMock).toHaveBeenCalledTimes(2);
  });
});
