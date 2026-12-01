import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ list: vi.fn(), detail: vi.fn(), status: vi.fn(), report: vi.fn() }));

vi.mock('../components/CustomerRoute', () => ({ CustomerRoute: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../lib/commercialBackoffice', () => ({
  listSiteQuoteRequests: mocks.list,
  fetchSiteQuoteDetail: mocks.detail,
  updateSiteQuoteStatus: mocks.status,
  fetchSiteNotificationDeliveryReport: mocks.report,
  cancelNotificationBacklog: vi.fn(),
  publishSiteQuoteProposal: vi.fn(),
  replySiteQuoteAdjustment: vi.fn(),
  reprocessSiteNotificationDeliveries: vi.fn(),
}));

import BackofficePage from './BackofficePage';

const REQUEST_ID = '11111111-1111-4111-8111-111111111111';
const detail = {
  operator: 'op', id: REQUEST_ID, protocol: 'PB-2026-0001', status: 'new', allowedStatuses: ['triaged'], createdAt: '2026-11-20T12:00:00.000Z',
  submittedAt: '2026-11-20T12:00:00.000Z', contactName: 'Ana', company: 'Empresa Exemplo', email: 'ana@empresa.test', phone: '(11) 99999-9999',
  city: null, desiredDeadline: null, notes: null, pageUrl: null, isClaimed: false, campaign: null, briefing: null,
  items: [], events: [], proposals: [], adjustments: [], audit: [],
};

function Url() {
  const location = useLocation();
  return <output data-testid="url">{location.search}</output>;
}

function renderAt(search: string) {
  return render(<MemoryRouter initialEntries={[`/admin/orcamentos${search}`]}><Routes><Route path="/admin/orcamentos" element={<><BackofficePage /><Url /></>} /></Routes></MemoryRouter>);
}

describe('back-office comercial', () => {
  beforeEach(() => {
    mocks.list.mockReset();
    mocks.detail.mockReset().mockResolvedValue(detail);
    mocks.status.mockReset();
    mocks.report.mockReset().mockResolvedValue({ deliveries: [], summary: {} });
  });

  it('falha ao mudar o estágio vira aviso e o pedido continua na tela (E-072)', async () => {
    mocks.status.mockRejectedValue(new Error('site_quote_status_failed'));
    renderAt(`?pedido=${REQUEST_ID}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Triada' }));
    await waitFor(() => expect(mocks.status).toHaveBeenCalledWith(REQUEST_ID, 'triaged'));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Empresa Exemplo' })).toBeInTheDocument();
  });

  it('página além do total volta para a última página válida (E-084)', async () => {
    mocks.list.mockResolvedValue({ operator: 'op', total: 30, limit: 25, offset: 500, requests: [] });
    renderAt('?pagina=500');
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent('?pagina=25'));
    mocks.list.mockResolvedValue({ operator: 'op', total: 0, limit: 25, offset: 25, requests: [] });
  });
});
