import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SiteQuoteDetail, SiteQuoteProposal, SiteQuoteStatus } from '../lib/commercialBackofficeContract';

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  report: vi.fn(),
  fetchSiteQuoteDetail: vi.fn(),
  publishSiteQuoteProposal: vi.fn(),
  updateSiteQuoteStatus: vi.fn(),
  closeSiteQuoteWithOutcome: vi.fn(),
  replySiteQuoteAdjustment: vi.fn(),
}));

vi.mock('../context/customerAuth', () => ({
  useCustomerAuth: () => ({ configured: true, loading: false, initializationFailed: false, user: { id: 'op1' } }),
}));
vi.mock('../components/CustomerRoute', () => ({ CustomerRoute: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../lib/commercialBackoffice', () => ({
  fetchApprovalActivityByEmail: vi.fn(async () => ({ eventos: [], links: 0 })),
  cancelNotificationBacklog: vi.fn(),
  fetchSiteNotificationDeliveryReport: mocks.report,
  fetchSiteQuoteDetail: mocks.fetchSiteQuoteDetail,
  closeSiteQuoteWithOutcome: mocks.closeSiteQuoteWithOutcome,
  listSiteQuoteRequests: mocks.list,
  publishSiteQuoteProposal: mocks.publishSiteQuoteProposal,
  replySiteQuoteAdjustment: mocks.replySiteQuoteAdjustment,
  reprocessSiteNotificationDeliveries: vi.fn(),
  updateSiteQuoteStatus: mocks.updateSiteQuoteStatus,
}));

import BackofficePage from './BackofficePage';

const proposalV1: SiteQuoteProposal = {
  id: 'p1', version: 1, title: 'Proposta 0001', validUntil: '2026-12-10',
  publishedAt: '2026-12-01T12:00:00.000Z', supersededAt: null, isCurrent: true,
};

function detailWith(status: SiteQuoteStatus, allowedStatuses: SiteQuoteStatus[], overrides: Partial<SiteQuoteDetail> = {}): SiteQuoteDetail {
  return {
    operator: 'op1', id: 'req-1', protocol: '0001', status, allowedStatuses,
    createdAt: '2026-11-30T12:00:00.000Z', submittedAt: '2026-11-30T12:00:00.000Z',
    contactName: 'Ana', company: 'Empresa', email: 'ana@empresa.test', phone: '11999999999',
    city: null, desiredDeadline: null, notes: null, pageUrl: null, isClaimed: true,
    campaign: null, briefing: null, items: [], events: [], proposals: [], adjustments: [], audit: [],
    ...overrides,
  };
}

const renderPage = () => render(
  <MemoryRouter initialEntries={['/admin/orcamentos?pedido=req-1']}><BackofficePage /></MemoryRouter>,
);

describe('formulário de publicação de proposta no back-office', () => {
  beforeEach(() => {
    mocks.list.mockReset();
    mocks.report.mockReset();
    mocks.fetchSiteQuoteDetail.mockReset();
    mocks.publishSiteQuoteProposal.mockReset();
    mocks.updateSiteQuoteStatus.mockReset();
    mocks.replySiteQuoteAdjustment.mockReset();
  });
  afterEach(() => cleanup());

  it('não reaproveita caminho e validade da versão publicada quando o pedido volta para curadoria', async () => {
    mocks.fetchSiteQuoteDetail
      .mockResolvedValueOnce(detailWith('in_progress', ['quoted']))
      .mockResolvedValueOnce(detailWith('quoted', ['in_progress'], { proposals: [proposalV1] }))
      .mockResolvedValueOnce(detailWith('in_progress', ['quoted'], { proposals: [proposalV1] }));
    mocks.publishSiteQuoteProposal.mockResolvedValue({ version: 1, status: 'quoted' });
    mocks.updateSiteQuoteStatus.mockResolvedValue({ id: 'req-1', previousStatus: 'quoted', status: 'in_progress' });

    renderPage();
    fireEvent.change(await screen.findByLabelText('Caminho do PDF no bucket'), { target: { value: '0001/proposta-v1.pdf' } });
    fireEvent.change(screen.getByLabelText('Válida até (opcional)'), { target: { value: '2026-12-10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Publicar proposta' }));

    fireEvent.click(await screen.findByRole('button', { name: 'Em curadoria' }));

    const caminho = await screen.findByLabelText('Caminho do PDF no bucket');
    expect(mocks.fetchSiteQuoteDetail).toHaveBeenCalledTimes(3);
    expect(caminho).toHaveValue('');
    expect(screen.getByLabelText('Válida até (opcional)')).toHaveValue('');
    expect(screen.getByLabelText('Título da proposta')).toHaveValue('Proposta 0001');
  });

  it('mantém o rascunho da proposta quando outra ação recarrega o mesmo pedido (E-073)', async () => {
    const adjustment = { id: 'adj-1', status: 'new', message: 'Trocar a cor', createdAt: '2026-12-01T10:00:00.000Z', updatedAt: '2026-12-01T10:00:00.000Z' };
    mocks.fetchSiteQuoteDetail
      .mockResolvedValueOnce(detailWith('in_progress', ['quoted'], { adjustments: [adjustment] }))
      .mockResolvedValueOnce(detailWith('in_progress', ['quoted'], { adjustments: [{ ...adjustment, status: 'answered' }] }));
    mocks.replySiteQuoteAdjustment.mockResolvedValue(undefined);

    renderPage();
    fireEvent.change(await screen.findByLabelText('Caminho do PDF no bucket'), { target: { value: '0001/proposta-v2.pdf' } });
    fireEvent.change(screen.getByLabelText('Resposta ao cliente'), { target: { value: 'Ajustado' } });
    fireEvent.click(screen.getByRole('button', { name: 'Registrar resposta' }));

    await waitFor(() => expect(mocks.fetchSiteQuoteDetail).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByLabelText('Resposta ao cliente')).toBeNull());
    expect(screen.getByLabelText('Caminho do PDF no bucket')).toHaveValue('0001/proposta-v2.pdf');
  });
});

describe('desfecho comercial: ganho ou perdido', () => {
  beforeEach(() => {
    mocks.list.mockReset();
    mocks.report.mockReset();
    mocks.fetchSiteQuoteDetail.mockReset();
    mocks.closeSiteQuoteWithOutcome.mockReset();
  });
  afterEach(() => cleanup());

  it('so oferece o resultado quando o pedido pode ser fechado', async () => {
    mocks.fetchSiteQuoteDetail.mockResolvedValueOnce(detailWith('new', ['triaged']));
    renderPage();
    await screen.findByRole('heading', { name: /atendimento/ });
    expect(screen.queryByRole('button', { name: 'Ganho' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Perdido' })).toBeNull();
  });

  it('marca ganho sem pedir motivo e recarrega o pedido', async () => {
    mocks.fetchSiteQuoteDetail
      .mockResolvedValueOnce(detailWith('quoted', ['closed'], { proposals: [proposalV1] }))
      .mockResolvedValueOnce(detailWith('closed', [], { proposals: [proposalV1] }));
    mocks.closeSiteQuoteWithOutcome.mockResolvedValue({ status: 'closed', outcome: 'won', lossReason: null, protocol: '0001' });

    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Ganho' }));

    await waitFor(() => expect(mocks.closeSiteQuoteWithOutcome).toHaveBeenCalledWith('req-1', 'won', null));
    expect(await screen.findByText('Pedido marcado como ganho.')).toBeTruthy();
  });

  it('so envia perdido depois do motivo, porque a RPC recusa perdido sem motivo', async () => {
    mocks.fetchSiteQuoteDetail.mockResolvedValue(detailWith('quoted', ['closed'], { proposals: [proposalV1] }));
    mocks.closeSiteQuoteWithOutcome.mockResolvedValue({ status: 'closed', outcome: 'lost', lossReason: 'preco', protocol: '0001' });

    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Perdido' }));
    const confirmar = await screen.findByRole('button', { name: 'Confirmar perda' });
    expect(confirmar).toBeDisabled();

    fireEvent.change(screen.getByLabelText('Motivo da perda'), { target: { value: 'preco' } });
    expect(confirmar).not.toBeDisabled();
    fireEvent.click(confirmar);

    await waitFor(() => expect(mocks.closeSiteQuoteWithOutcome).toHaveBeenCalledWith('req-1', 'lost', 'preco'));
    expect(await screen.findByText('Pedido marcado como perdido.')).toBeTruthy();
  });
});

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
    mocks.fetchSiteQuoteDetail.mockReset().mockResolvedValue(detail);
    mocks.updateSiteQuoteStatus.mockReset();
    mocks.report.mockReset().mockResolvedValue({ deliveries: [], summary: {} });
  });

  it('mostra o kit, a caixa e o recado que o cliente escreveu (Z-174)', async () => {
    const base = { productId: REQUEST_ID, slug: 'garrafa', sku: 'PB-100', imageUrl: null, quantity: 100, minQuantity: 50, variantId: null, colorName: null, colorHex: null, decisionGroup: null };
    mocks.fetchSiteQuoteDetail.mockResolvedValue({ ...detail, items: [
      { ...base, key: 'a', name: 'Garrafa', kit: { name: 'Boas-vindas', quantity: 50, unitsPerKit: 2, boxName: 'Caixa Média', message: 'Obrigado pela parceria\nEquipe Promo', customPackaging: true } },
      { ...base, key: 'b', name: 'Caderno', kit: null },
    ] });
    renderAt(`?pedido=${REQUEST_ID}`);
    expect(await screen.findByText('Kit Boas-vindas · 50 kits · 2 por kit · Caixa: Caixa Média · Embalagem personalizada a combinar')).toBeInTheDocument();
    expect(document.querySelector('.kit-message-lines')?.textContent).toBe('“Obrigado pela parceria\nEquipe Promo”');
    expect(screen.getAllByText(/^Kit /)).toHaveLength(1);
  });

  it('mostra ao comercial o briefing que o cliente preencheu', async () => {
    mocks.fetchSiteQuoteDetail.mockResolvedValue({
      ...detail, city: 'Campinas', desiredDeadline: '2026-12-05', notes: 'Logo em uma cor',
      briefing: { actionName: 'Convenção 2027', budgetRange: '26-50', budgetScope: 'por-pessoa', responseChannel: 'whatsapp' },
    });
    renderAt(`?pedido=${REQUEST_ID}`);
    const section = (await screen.findByRole('heading', { name: 'Briefing do cliente' })).closest('section');
    expect(section).toHaveTextContent('Campinas');
    expect(section).toHaveTextContent('Quer receber até 05/12/2026');
    expect(section).toHaveTextContent('Ação: Convenção 2027');
    expect(section).toHaveTextContent(/por pessoa/i);
    expect(section).toHaveTextContent(/WhatsApp/);
    expect(section).toHaveTextContent('Logo em uma cor');
  });

  it('diz quando o cliente não preencheu o briefing, em vez de esconder o bloco', async () => {
    renderAt(`?pedido=${REQUEST_ID}`);
    const section = (await screen.findByRole('heading', { name: 'Briefing do cliente' })).closest('section');
    expect(section).toHaveTextContent('Data de recebimento a combinar');
    expect(section).toHaveTextContent('O cliente não preencheu esta parte.');
  });

  it('falha ao mudar o estágio vira aviso e o pedido continua na tela (E-072)', async () => {
    mocks.updateSiteQuoteStatus.mockRejectedValue(new Error('site_quote_status_failed'));
    renderAt(`?pedido=${REQUEST_ID}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Triada' }));
    await waitFor(() => expect(mocks.updateSiteQuoteStatus).toHaveBeenCalledWith(REQUEST_ID, 'triaged'));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Empresa Exemplo' })).toBeInTheDocument();
  });

  // D30: os botões desta tela usavam `btn`/`btn-outline`/`btn-primary`, que
  // nenhum CSS define (`git grep -E '\\.btn\\b|\\.btn-' -- '*.css'` = 0), e por isso
  // apareciam com o padrão do navegador. Esta asserção impede a volta: classe
  // `btn` nesta tela é classe sem estilo.
  it('D30: nenhum botão volta a usar classe btn, que nenhum CSS define', async () => {
    const view = renderAt(`?pedido=${REQUEST_ID}`);
    await screen.findByRole('heading', { name: 'Empresa Exemplo' });
    expect(view.container.querySelectorAll('[class~="btn"], [class*="btn-"]')).toHaveLength(0);
    expect(view.container.querySelectorAll('.button--compact').length).toBeGreaterThan(0);
  });

  it('página além do total volta para a última página válida (E-084)', async () => {
    mocks.list.mockResolvedValue({ operator: 'op', total: 30, limit: 25, offset: 500, requests: [] });
    renderAt('?pagina=500');
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent('?pagina=25'));
    mocks.list.mockResolvedValue({ operator: 'op', total: 0, limit: 25, offset: 25, requests: [] });
  });

  it('fila menor que uma página corrige a página 50 para a fila inteira de 12 pedidos (E-084)', async () => {
    const requests = Array.from({ length: 12 }, (_, index) => ({
      ...detail,
      id: `req-${index + 1}`,
      protocol: String(index + 1).padStart(4, '0'),
    }));
    mocks.list.mockImplementation(({ offset }: { offset: number }) => Promise.resolve({
      operator: 'op', total: 12, limit: 25, offset,
      requests: offset === 0 ? requests : [],
    }));
    renderAt('?pagina=50');
    await waitFor(() => expect(mocks.list).toHaveBeenLastCalledWith(expect.objectContaining({ offset: 0 })));
    await waitFor(() => expect(screen.getByTestId('url')).not.toHaveTextContent('pagina=50'));
    expect(await screen.findByText('1–12 de 12')).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(12);
    expect(mocks.list).toHaveBeenLastCalledWith(expect.objectContaining({ offset: 0 }));
  });
});
