import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ApprovalPrintPage from './ApprovalPrintPage';

const mocks = vi.hoisted(() => ({ track: vi.fn(), fetchProductsByIds: vi.fn(), fetchPersistent: vi.fn(), loadProductContent: vi.fn() }));

vi.mock('../lib/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/analytics')>()),
  trackFunnelEvent: mocks.track,
}));
vi.mock('../lib/catalog', () => ({ fetchProductsByIds: mocks.fetchProductsByIds }));
vi.mock('../lib/productContent', () => ({ loadProductContent: mocks.loadProductContent }));
vi.mock('../lib/siteFeatureFlags', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/siteFeatureFlags')>()),
  persistentSharedSelectionsEnabled: true,
}));
vi.mock('../lib/sharedSelection', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/sharedSelection')>()),
  fetchPersistentSharedSelection: mocks.fetchPersistent,
}));

const token = '11111111-1111-4111-8111-111111111111';
const COVER = 'eyJuIjoiS2l0IEJvYXMtdmluZGFzIDIwMjciLCJzIjoiVXRpbCBubyBwcmltZWlybyBkaWEuIiwidiI6Mn0.assinatura';

function product(id: string, name: string) {
  return {
    id, name, sku: `SK-${id}`, slug: `slug-${id}`, description: '', shortDescription: '',
    imageUrl: '/foto.webp', images: [], categoryId: 'c1', mainCategoryId: null, brand: null,
    minQuantity: 50, isNew: false, isFeatured: false, isBestseller: false, isKit: false,
    allowsPersonalization: false, hasCommercialPackaging: false, engravingType: null,
    engravingDescription: null, packagingInfo: null, leadTimeDays: null, colors: [], materials: [], dimensions: {},
  };
}

vi.mock('../lib/approval', async (importOriginal) => {
  const real = await importOriginal<typeof import('../lib/approval')>();
  const { decodeApprovalToken } = await import('../../shared/approvalToken');
  return { ...real, readApprovalCover: (value: string | null | undefined) => real.coverFromToken(decodeApprovalToken(value)) };
});

function renderPage(search = '') {
  return render(
    <MemoryRouter initialEntries={[`/aprovar/${token}/imprimir${search}`]}>
      <Routes>
        <Route path="/aprovar/:token/imprimir" element={<ApprovalPrintPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(window, 'print').mockImplementation(() => undefined);
  mocks.fetchPersistent.mockResolvedValue({
    items: [
      { id: '11111111-1111-4111-8111-aaaaaaaaaaaa', q: 120 },
      { id: '11111111-1111-4111-8111-bbbbbbbbbbbb', q: 40 },
    ],
    expiresAt: '2027-01-01T00:00:00.000Z',
    createdAt: null,
    branding: null,
  });
  mocks.fetchProductsByIds.mockResolvedValue([
    product('11111111-1111-4111-8111-aaaaaaaaaaaa', 'Caneca térmica'),
    product('11111111-1111-4111-8111-bbbbbbbbbbbb', 'Caderno'),
  ]);
  mocks.loadProductContent.mockResolvedValue({ vidaDoBrinde: { resumo: 'Fica na mesa o ano todo.' } });
});

describe('ApprovalPrintPage (Z-209)', () => {
  it('monta a capa com os fatos da campanha e chama a impressão quando fica pronta', async () => {
    renderPage(`?c=${COVER}`);
    expect(await screen.findByRole('heading', { level: 1, name: 'Kit Boas-vindas 2027' })).toBeInTheDocument();
    expect(screen.getByText('170')).toBeInTheDocument();
    expect(screen.getByText('170').parentElement?.textContent).toContain('170');
    expect(screen.getAllByText(/Boas-vindas 2027/).length).toBeGreaterThan(0);
    expect(screen.getByText(/o que está sendo aprovado/i)).toBeInTheDocument();
    await vi.waitFor(() => expect(vi.mocked(window.print)).toHaveBeenCalled(), { timeout: 6000 });
    expect(mocks.track).toHaveBeenCalledWith('approval_print', { item_count: 2 });
  });

  it('lista cada item com quantidade e por que, sem preço', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { level: 2, name: 'Caneca térmica' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Caderno' })).toBeInTheDocument();
    expect(screen.getAllByText('120').length).toBeGreaterThan(0);
    expect((await screen.findAllByText('Fica na mesa o ano todo.')).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/R\$/);
  });

  it('avisa quando o link não vale mais', async () => {
    mocks.fetchPersistent.mockResolvedValue(null);
    renderPage();
    expect(await screen.findByText('Esta campanha não está mais disponível')).toBeInTheDocument();
    expect(window.print).not.toHaveBeenCalled();
  });

  it('Z-243: com marca no link, a capa impressa assina com nome, cor e logo', async () => {
    mocks.fetchPersistent.mockResolvedValue({
      items: [
        { id: '11111111-1111-4111-8111-aaaaaaaaaaaa', q: 120 },
        { id: '11111111-1111-4111-8111-bbbbbbbbbbbb', q: 40 },
      ],
      expiresAt: '2027-01-01T00:00:00.000Z',
      createdAt: null,
      branding: { marca: 'Grupo Aurora', principal: '#112233', paleta: ['#112233'] },
      logoUrl: 'https://proj.supabase.co/storage/v1/object/sign/customer-briefing-assets/logo.png?token=t',
    });
    renderPage(`?c=${COVER}`);
    expect(await screen.findByText('Grupo Aurora · Para aprovar')).toBeInTheDocument();
    expect(screen.getByAltText('Logotipo de Grupo Aurora')).toHaveAttribute('src', expect.stringContaining('customer-briefing-assets'));
    expect(document.querySelector('.approval-sheet')).toHaveClass('approval-sheet--brand');
    expect(document.querySelector('.approval-sheet__counter')?.textContent).toContain('Grupo Aurora');
  });

  it('Z-243: sem marca, a capa impressa mantem o padrao do site', async () => {
    renderPage(`?c=${COVER}`);
    expect(await screen.findByText('Promo Brindes · Para aprovar')).toBeInTheDocument();
    expect(document.querySelector('.approval-sheet__brand')).toBeNull();
    expect(document.querySelector('.approval-sheet')).not.toHaveClass('approval-sheet--brand');
  });
});
