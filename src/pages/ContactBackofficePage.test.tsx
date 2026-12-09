import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SiteContactListPage } from '../lib/contactBackofficeContract';

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  update: vi.fn(),
}));

vi.mock('../context/customerAuth', () => ({
  useCustomerAuth: () => ({ configured: true, loading: false, initializationFailed: false, user: { id: 'op1' } }),
}));
vi.mock('../components/CustomerRoute', () => ({ CustomerRoute: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../lib/commercialBackoffice', () => ({
  listContactRequests: mocks.list,
  updateContactStatus: mocks.update,
}));

import ContactBackofficePage from './ContactBackofficePage';

const page: SiteContactListPage = {
  operator: 'op1',
  total: 1,
  limit: 25,
  offset: 0,
  rows: [{
    id: 'c1',
    status: 'new',
    contactName: 'Ana',
    email: 'ana@empresa.test',
    phone: '11999999999',
    preferredChannel: 'whatsapp',
    message: 'Quero brindes para 300 pessoas.',
    pageUrl: '/catalogo',
    createdAt: '2026-12-03T12:00:00.000Z',
  }],
};

const renderPage = (search = '') => render(
  <MemoryRouter initialEntries={[`/admin/contatos${search}`]}>
    <Routes><Route path="/admin/contatos" element={<ContactBackofficePage />} /></Routes>
  </MemoryRouter>,
);

describe('fila de contatos do back-office', () => {
  beforeEach(() => {
    mocks.list.mockReset();
    mocks.update.mockReset();
  });
  afterEach(() => cleanup());

  it('lista os contatos e pede a fila de orçamentos ao operador da lista', async () => {
    mocks.list.mockResolvedValue(page);
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Ana', level: 2 })).toBeInTheDocument();
    expect(screen.getByText('Quero brindes para 300 pessoas.')).toBeInTheDocument();
    expect(screen.getByText(/Operador: op1/)).toBeInTheDocument();
    expect(mocks.list).toHaveBeenCalledWith({ status: null, search: '', limit: 25, offset: 0 });
  });

  it('muda o estágio pelo botão do contato e confirma o novo estado', async () => {
    mocks.list.mockResolvedValue(page);
    mocks.update.mockResolvedValue({ id: 'c1', previousStatus: 'new', status: 'triaged' });
    renderPage();
    await screen.findByRole('heading', { name: 'Ana', level: 2 });

    within(screen.getByRole('group', { name: 'Mudar estágio de Ana' })).getByRole('button', { name: 'Triado' }).click();

    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith('c1', 'triaged'));
    expect(await screen.findByText('Contato passou de novo para triado.')).toBeInTheDocument();
  });

  it('recusa do banco vira mensagem e não derruba a fila', async () => {
    mocks.list.mockResolvedValue(page);
    mocks.update.mockRejectedValue({ message: 'invalid_status_transition' });
    renderPage();
    await screen.findByRole('heading', { name: 'Ana', level: 2 });

    within(screen.getByRole('group', { name: 'Mudar estágio de Ana' })).getByRole('button', { name: 'Encerrado' }).click();

    expect(await screen.findByRole('alert')).toHaveTextContent('Essa mudança de status não é permitida pela máquina de estados.');
    expect(screen.getByRole('heading', { name: 'Ana', level: 2 })).toBeInTheDocument();
  });

  it('conta sem acesso ao back-office vê acesso restrito em vez da fila', async () => {
    mocks.list.mockRejectedValue({ code: '42501', message: 'not_a_site_operator' });
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Acesso restrito.' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Fila de contatos' })).toBeNull();
  });

  it('filtro de estágio da URL vai para a RPC', async () => {
    mocks.list.mockResolvedValue({ ...page, rows: [] });
    renderPage('?status=spam');
    await waitFor(() => expect(mocks.list).toHaveBeenCalledWith({ status: 'spam', search: '', limit: 25, offset: 0 }));
    expect(await screen.findByText('Nenhum contato neste estágio.')).toBeInTheDocument();
  });
});
