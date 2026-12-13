import { expect, test, type Page } from '@playwright/test';
import { mockCatalog } from './support/catalog-mocks';

// Z-078: o feed mobile nasceu atras de um portao por viewport. Este spec congela
// o que o desktop mostrava antes do bloco e reprova se o portao vazar para
// /, /catalogo ou /produto/<slug>. Nao usa toHaveScreenshot porque a home tem
// contagem regressiva de datas comemorativas (texto muda a cada dia) e o repo
// nao versiona baselines de pixel; as assertivas sao sobre estrutura e conteudo
// estavel, que e o que o portao pode quebrar.
const categoria = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Brindes',
  slug: 'brindes',
  parent_id: null,
  sort_order: 1,
};

const imagem = '/images/product-placeholder.svg';

const produto = {
  id: 'a74ae6e5-b462-4c9e-8108-663f7fd11e70',
  name: 'Mochila Executiva Sustentavel',
  sku: 'MO-42',
  slug: 'mochila-executiva-sustentavel',
  primary_image_url: imagem,
  primary_image_fallback_url: null,
  set_image_url: null,
  og_image_url: null,
  images: [],
  category_id: categoria.id,
  main_category_id: categoria.id,
  short_description: 'Mochila versatil para acoes corporativas.',
  description: 'Um produto util, elegante e pronto para receber a sua marca.',
  ai_title: null,
  ai_summary: null,
  ai_description: null,
  brand: null,
  stock_quantity: 0,
  min_quantity: 50,
  is_new: true,
  is_featured: true,
  is_bestseller: true,
  is_kit: false,
  allows_personalization: true,
  has_commercial_packaging: false,
  color_swatches: [{ variant_id: 'variant-blue', color_name: 'Azul', color_hex: '#0047ab', stock_quantity: 0, is_in_stock: false }],
  materials: ['Poliester reciclado'],
  dimensions: {},
  width_cm: 30,
  height_cm: 42,
  length_cm: 12,
  capacity_ml: null,
  weight_g: 450,
  created_at: '2026-09-01T00:00:00Z',
};

function produtosParaDuasPaginas() {
  return Array.from({ length: 25 }, (_, index) => ({
    ...produto,
    id: `a74ae6e5-b462-4c9e-8108-663f7fd11e${String(index).padStart(2, '0')}`,
    sku: `MO-${42 + index}`,
    slug: `mochila-executiva-sustentavel-${index}`,
    name: `Mochila Executiva Sustentavel ${index}`,
  }));
}

async function fecharOverlays(page: Page) {
  await page.evaluate(() => {
    document.querySelectorAll('[role="dialog"], .cart-drawer, .newsletter-modal').forEach((node) => node.remove());
  });
}

test.describe('desktop inalterado (Z-078)', () => {
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'desktop-chromium', 'Retrato do desktop antes do portao do feed.');
  });

  test('/ continua sendo a home classica, sem feed', async ({ page }) => {
    await mockCatalog(page, { categories: [categoria], products: [produto] });
    await page.goto('/');
    await fecharOverlays(page);
    await expect(page.locator('.hero')).toBeVisible();
    await expect(page.locator('#hero-title')).toHaveAttribute('aria-label', /brinde/i);
    await expect(page.locator('.feed, .feed-bar, [data-feed]')).toHaveCount(0);
    await expect(page.locator('.site-header')).toBeVisible();
    await expect(page.locator('.hero__actions a[href="/catalogo"]')).toBeVisible();
  });

  test('/catalogo mantem a grade com paginacao numerada', async ({ page }) => {
    await mockCatalog(page, { categories: [categoria], products: produtosParaDuasPaginas() });
    await page.goto('/catalogo');
    await fecharOverlays(page);
    const paginacao = page.locator('nav.pagination');
    await expect(paginacao).toBeVisible();
    await expect(paginacao).toContainText('Página');
    await expect(page.locator('.feed, .feed-bar, [data-feed]')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('.product-card').first()).toBeVisible();
  });

  test('/produto/<slug> mantem a selecao com o botao de adicionar', async ({ page }) => {
    await mockCatalog(page, { categories: [categoria], products: [produto] });
    await page.goto(`/produto/${produto.slug}`);
    await fecharOverlays(page);
    await expect(page.getByRole('heading', { name: produto.name })).toBeVisible();
    await expect(page.locator('.product-gallery')).toBeVisible();
    await expect(page.getByRole('button', { name: /Adicionar à minha seleção/i })).toBeVisible();
    await expect(page.locator('.feed, .feed-bar, [data-feed]')).toHaveCount(0);
  });
});