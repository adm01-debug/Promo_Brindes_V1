import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ list: vi.fn(), detail: vi.fn(), report: vi.fn() }));

vi.mock('../components/CustomerRoute', () => ({ CustomerRoute: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../lib/commercialBackoffice', () => ({
  fetchApprovalActivityByEmail: vi.fn(async () => ({ eventos: [], links: 0 })),
  listSiteQuoteRequests: mocks.list,
  fetchSiteQuoteDetail: mocks.detail,
  fetchSiteNotificationDeliveryReport: mocks.report,
  updateSiteQuoteStatus: vi.fn(),
  cancelNotificationBacklog: vi.fn(),
  publishSiteQuoteProposal: vi.fn(),
  replySiteQuoteAdjustment: vi.fn(),
  reprocessSiteNotificationDeliveries: vi.fn(),
}));

import BackofficePage from './BackofficePage';

const REQUEST_ID = '11111111-1111-4111-8111-111111111111';
const listItem = {
  id: REQUEST_ID, protocol: 'PB-2026-0001', status: 'new', contactName: 'Ana', company: 'Empresa Exemplo',
  email: 'ana@empresa.test', phone: '(11) 99999-9999', city: null, desiredDeadline: null,
  createdAt: '2026-11-20T12:00:00.000Z', clientSubmittedAt: '2026-11-20T12:00:00.000Z', isClaimed: false,
  itemCount: 1, pendingAdjustments: 0, currentProposalVersion: null,
};
const detail = {
  operator: 'op', id: REQUEST_ID, protocol: 'PB-2026-0001', status: 'new', allowedStatuses: ['triaged'],
  createdAt: '2026-11-20T12:00:00.000Z', submittedAt: '2026-11-20T12:00:00.000Z', contactName: 'Ana',
  company: 'Empresa Exemplo', email: 'ana@empresa.test', phone: '(11) 99999-9999', city: null,
  desiredDeadline: null, notes: null, pageUrl: null, isClaimed: false, campaign: null, briefing: null,
  items: [], events: [], proposals: [], adjustments: [], audit: [],
};

// Simula os botões voltar/avançar do navegador sobre o histórico do roteador.
function HistoryProbe() {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output data-testid="url">{location.pathname + location.search}</output>
      <button type="button" onClick={() => { void navigate(-1); }}>histórico: voltar</button>
      <button type="button" onClick={() => { void navigate(1); }}>histórico: avançar</button>
    </>
  );
}

function renderQueue() {
  return render(
    <MemoryRouter initialEntries={['/inicio', '/admin/orcamentos']} initialIndex={1}>
      <Routes>
        <Route path="/inicio" element={<HistoryProbe />} />
        <Route path="/admin/orcamentos" element={<><BackofficePage /><HistoryProbe /></>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('histórico do back-office (N-017)', () => {
  beforeEach(() => {
    mocks.list.mockReset().mockResolvedValue({ operator: 'op', total: 1, limit: 25, offset: 0, requests: [listItem] });
    mocks.detail.mockReset().mockResolvedValue(detail);
    mocks.report.mockReset().mockResolvedValue({ exhausted: [], orphanEventCount: 0, reconcilableOrphanCount: 0, orphanEventOldestAt: null });
  });
  afterEach(() => cleanup());

  it('abrir um pedido empilha: voltar fecha o pedido e avançar reabre', async () => {
    renderQueue();
    fireEvent.click(await screen.findByRole('button', { name: /Abrir pedido/ }));
    expect(await screen.findByRole('heading', { name: 'Empresa Exemplo', level: 1 })).toBeInTheDocument();
    expect(screen.getByTestId('url').textContent).toBe(`/admin/orcamentos?pedido=${REQUEST_ID}`);

    fireEvent.click(screen.getByRole('button', { name: 'histórico: voltar' }));
    expect(await screen.findByRole('button', { name: /Abrir pedido/ })).toBeInTheDocument();
    expect(screen.getByTestId('url').textContent).toBe('/admin/orcamentos');

    fireEvent.click(screen.getByRole('button', { name: 'histórico: avançar' }));
    expect(await screen.findByRole('heading', { name: 'Empresa Exemplo', level: 1 })).toBeInTheDocument();
  });

  it('fechar pelo botão da tela também empilha: voltar reabre o pedido', async () => {
    renderQueue();
    fireEvent.click(await screen.findByRole('button', { name: /Abrir pedido/ }));
    await screen.findByRole('heading', { name: 'Empresa Exemplo', level: 1 });
    fireEvent.click(screen.getByRole('button', { name: /Voltar para a fila/ }));
    expect(await screen.findByRole('button', { name: /Abrir pedido/ })).toBeInTheDocument();
    expect(screen.getByTestId('url').textContent).toBe('/admin/orcamentos');

    fireEvent.click(screen.getByRole('button', { name: 'histórico: voltar' }));
    expect(await screen.findByRole('heading', { name: 'Empresa Exemplo', level: 1 })).toBeInTheDocument();
  });

  it('filtro de estágio continua substituindo: voltar sai da fila em vez de desfazer o filtro', async () => {
    renderQueue();
    await screen.findByRole('button', { name: /Abrir pedido/ });
    fireEvent.click(screen.getByRole('button', { name: 'Triada' }));
    expect(screen.getByTestId('url').textContent).toBe('/admin/orcamentos?status=triaged');

    fireEvent.click(screen.getByRole('button', { name: 'histórico: voltar' }));
    expect(screen.getByTestId('url').textContent).toBe('/inicio');
  });
});
