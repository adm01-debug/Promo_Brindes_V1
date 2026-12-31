import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ApprovalPage from './ApprovalPage';
import { QuoteCartProvider } from '../context/QuoteCartContext';
import { approvalCardImage, kitBoxSocialImage } from '../../shared/socialImages';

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
    <MemoryRouter initialEntries={[`/aprovar/${token}${search}`]}>
      <QuoteCartProvider>
        <Routes>
          <Route path="/aprovar/:token" element={<ApprovalPage />} />
        </Routes>
      </QuoteCartProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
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

describe('ApprovalPage (Z-206)', () => {
  it('mostra o resumo de 30 s que veio na capa assinada', async () => {
    renderPage(`?c=${COVER}`);
    expect(await screen.findByRole('heading', { level: 1, name: 'Kit Boas-vindas 2027' })).toBeInTheDocument();
    expect(screen.getByText(/Util no primeiro dia/)).toBeInTheDocument();
    expect(screen.getByText(/gerada em/)).toBeInTheDocument();
    expect((await screen.findAllByText(/Versão/)).length).toBeGreaterThan(0);
    expect(await screen.findByText('170')).toBeInTheDocument();
    expect(mocks.track).toHaveBeenCalledWith('approval_open', { item_count: 2, origem: 'link' });
  });

  // Z-176 + Z-212: com itens a capa continua sendo a caixa do kit; o card da
  // capa assinada só entra quando ainda não há item para mostrar.
  it('com itens, o card social mostra a caixa do kit (Z-176)', () => {
    expect(kitBoxSocialImage).toBe('/images/og/kit-caixa.png');
    expect(approvalCardImage(COVER)).toBe(`/api/og-card?tipo=aprovacao&token=${encodeURIComponent(COVER)}`);
  });

  it('o card da capa assinada desenha o nome da campanha quando ainda não há item (Z-212)', () => {
    expect(approvalCardImage(COVER)).toBe(`/api/og-card?tipo=aprovacao&token=${encodeURIComponent(COVER)}`);
    expect(approvalCardImage(null)).toBe('/images/og/aprovacao-capa.png');
  });

  it('abre sem o token da capa como a própria pessoa que montou (Z-229)', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { level: 2, name: 'Caneca térmica' })).toBeInTheDocument();
    await waitFor(() => expect(mocks.track).toHaveBeenCalledWith('approval_open', { item_count: 2, origem: 'propria' }));
  });

  it('lista as peças com o motivo da curadoria', async () => {
    renderPage(`?c=${COVER}`);
    expect(await screen.findByRole('heading', { level: 2, name: 'Caneca térmica' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByText(/Fica na mesa o ano todo\./).length).toBeGreaterThan(0));
  });

  it('sem capa, oferece preparar o resumo em vez de inventar título', async () => {
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByRole('button', { name: 'Preparar a capa' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Preparar a capa' }));
    await user.type(screen.getByLabelText('Nome da campanha'), 'Kit onboarding');
    await user.click(screen.getByRole('button', { name: 'Gerar link de aprovação' }));
    // Sem servidor no teste, a falha é anunciada e nada navega.
    expect(await screen.findByRole('alert')).toHaveTextContent(/Não deu para gerar o resumo agora/);
  });

  it('link revogado ou fora do formato explica a saída', async () => {
    render(
      <MemoryRouter initialEntries={['/aprovar/nao-e-token']}>
        <QuoteCartProvider>
          <Routes>
            <Route path="/aprovar/:token" element={<ApprovalPage />} />
          </Routes>
        </QuoteCartProvider>
      </MemoryRouter>,
    );
    expect(await screen.findByText(/não está mais disponível/)).toBeInTheDocument();
  });

  describe.each([
    ['desligado', '', '/montar-kit'],
    ['ligado', 'on', '/escolher'],
  ])('saída com o Modo escolha %s', (_estado, flag, destino) => {
    beforeEach(() => { vi.stubEnv('VITE_SWIPE', flag); });
    afterEach(() => vi.unstubAllEnvs());

    it('o convite no fim da aprovação leva a uma página que existe', async () => {
      renderPage(`?c=${COVER}`);
      expect(await screen.findByRole('link', { name: 'Montar a minha campanha' })).toHaveAttribute('href', destino);
    });

    it('os dois caminhos do link expirado também', async () => {
      render(
        <MemoryRouter initialEntries={['/aprovar/nao-e-token']}>
          <QuoteCartProvider>
            <Routes>
              <Route path="/aprovar/:token" element={<ApprovalPage />} />
            </Routes>
          </QuoteCartProvider>
        </MemoryRouter>,
      );
      const links = await screen.findAllByRole('link', { name: 'Montar a minha campanha' });
      expect(links.map((link) => link.getAttribute('href'))).toEqual([destino, destino]);
    });
  });

  it('Z-243: com marca no link, o hero mostra nome, acento e logo', async () => {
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
    expect(await screen.findByText('Grupo Aurora')).toBeInTheDocument();
    expect(screen.getByAltText('Logotipo de Grupo Aurora')).toHaveAttribute('src', expect.stringContaining('customer-briefing-assets'));
    const hero = document.querySelector('.approval-hero') as HTMLElement;
    expect(hero).toHaveClass('approval-hero--brand');
    expect(hero.getAttribute('style')).toContain('--approval-brand');
  });

  it('Z-243: sem marca, o hero segue no padrao do site', async () => {
    renderPage(`?c=${COVER}`);
    expect(await screen.findByRole('heading', { level: 1, name: 'Kit Boas-vindas 2027' })).toBeInTheDocument();
    expect(document.querySelector('.approval-hero__brand')).toBeNull();
    expect(document.querySelector('.approval-hero')).not.toHaveClass('approval-hero--brand');
  });
});
