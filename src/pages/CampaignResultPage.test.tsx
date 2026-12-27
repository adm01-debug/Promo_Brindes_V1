import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CampaignResultPage from './CampaignResultPage';
import { signCampaignToken } from '../../shared/campaignToken';

const mocks = vi.hoisted(() => ({ fetchCatalog: vi.fn() }));

vi.mock('../lib/catalog', () => ({ fetchCatalog: mocks.fetchCatalog }));

function product(sku: string, name: string, slug: string) {
  return {
    id: `id-${sku}`, name, sku, slug, description: '', shortDescription: '',
    imageUrl: '/foto.webp', images: [], categoryId: 'c1', mainCategoryId: null, brand: null,
    minQuantity: 50, isNew: false, isFeatured: false, isBestseller: false, isKit: false,
    allowsPersonalization: false, hasCommercialPackaging: false, engravingType: null,
    engravingDescription: null, packagingInfo: null, leadTimeDays: null, colors: [], materials: [],
    colorSwatches: [],
  };
}

function renderAt(token: string) {
  return render(
    <MemoryRouter initialEntries={[`/campanha/${token}`]}>
      <Routes>
        <Route path="/campanha/:token" element={<CampaignResultPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('Z-093: página do resultado da campanha', () => {
  beforeEach(() => {
    mocks.fetchCatalog.mockReset();
    mocks.fetchCatalog.mockResolvedValue({ products: [product('SKU-1', 'Caneca térmica', 'caneca-termica')], total: 1, page: 1, pageSize: 1 });
    vi.stubEnv('VITE_QUIZ_V2', 'on');
    vi.stubEnv('VITE_SWIPE', 'on');
  });

  afterEach(() => vi.unstubAllEnvs());

  it('mostra nome, estilo, rótulos e os produtos escolhidos a partir do token', async () => {
    const token = (await signCampaignToken({
      n: 'Boas-vindas de janeiro',
      r: ['Momento: onboarding', 'Público: time interno'],
      s: 'Peças que duram e falam da cultura.',
      k: ['SKU-1'],
    }, 'segredo-de-teste'))!;
    renderAt(token);

    expect(screen.getByRole('heading', { name: 'Boas-vindas de janeiro' })).toBeTruthy();
    expect(screen.getByText(/Peças que duram e falam da cultura/)).toBeTruthy();
    expect(screen.getByText('Momento: onboarding')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Montar a minha campanha' })).toHaveAttribute('href', '/quiz');
    await waitFor(() => expect(screen.getByText('Caneca térmica')).toBeTruthy());
    expect(screen.getByRole('link', { name: 'Ver a ficha' })).toHaveAttribute('href', '/produto/caneca-termica');
    // O nome da campanha é o título da aba, com o sufixo da marca vindo do Seo.
    await waitFor(() => expect(document.title).toBe('Boas-vindas de janeiro | Promo Brindes'));
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex,nofollow');
  });

  it('token inválido cai no convite para montar a própria campanha', () => {
    renderAt('nao-e-um-token');
    expect(screen.getByRole('heading', { name: 'Este link não abre mais' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Montar a minha campanha' })).toHaveAttribute('href', '/quiz');
    expect(mocks.fetchCatalog).not.toHaveBeenCalled();
  });

  it('com quiz e Modo escolha desligados, nenhum convite leva a rota que não existe', async () => {
    vi.stubEnv('VITE_QUIZ_V2', '');
    vi.stubEnv('VITE_SWIPE', '');
    const hrefs = () => screen.getAllByRole('link').map((link) => link.getAttribute('href'));
    const invalido = renderAt('nao-e-um-token');
    expect(screen.getByRole('link', { name: 'Montar a minha campanha' })).toHaveAttribute('href', '/montar-kit');
    expect(hrefs()).toEqual(['/montar-kit', '/catalogo']);
    invalido.unmount();

    renderAt((await signCampaignToken({ n: 'Campanha', r: [], s: '', k: [] }, 'segredo-de-teste'))!);
    expect(screen.getByRole('link', { name: 'Montar a minha campanha' })).toHaveAttribute('href', '/montar-kit');
    expect(hrefs()).not.toContain('/quiz');
    expect(hrefs()).not.toContain('/escolher');
  });

  it('só com o Modo escolha ligado, o convite principal vai para /escolher', () => {
    vi.stubEnv('VITE_QUIZ_V2', '');
    renderAt('nao-e-um-token');
    expect(screen.getByRole('link', { name: 'Montar a minha campanha' })).toHaveAttribute('href', '/escolher');
  });
});
