import { expect, test, type Page } from '@playwright/test';
import { PRODUCTS_ROUTE } from './support/catalog-mocks';

// Z-060: no celular o catalogo rola em lista continua atras da flag. Este spec
// roda so no preview com VITE_CATALOGO_CONTINUO=on (project
// mobile-catalogo-continuo), para que o resto da suite continue testando o
// build de producao, onde a flag nasce desligada.
const rootCategoryId = '11111111-1111-4111-8111-111111111111';
const childCategoryId = '22222222-2222-4222-8222-222222222222';

const product = {
  id: 'a74ae6e5-b462-4c9e-8108-663f7fd11e70',
  name: 'Mochila Executiva Sustentável',
  sku: 'MO-42',
  slug: 'mochila-executiva-sustentavel',
  primary_image_url: '/images/product-placeholder.svg',
  primary_image_fallback_url: null,
  set_image_url: null,
  og_image_url: null,
  images: [],
  category_id: childCategoryId,
  main_category_id: rootCategoryId,
  short_description: 'Mochila versátil para ações corporativas.',
  description: 'Um produto útil, elegante e pronto para receber a sua marca.',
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
  color_swatches: [{
    variant_id: 'variant-blue',
    color_name: 'Azul',
    color_hex: '#0047ab',
    stock_quantity: 0,
    is_in_stock: false,
  }],
  materials: ['Poliéster reciclado'],
  dimensions: {},
  width_cm: 30,
  height_cm: 42,
  length_cm: 12,
  capacity_ml: null,
  weight_g: 450,
  created_at: '2026-09-01T00:00:00Z',
};

// O mock padrao do catalogo devolve a lista inteira em qualquer pagina; para
// provar que a lista cresce, a resposta precisa respeitar offset e limit.
async function mockPaginated(page: Page, rows: unknown[]) {
  await page.route(PRODUCTS_ROUTE, async (route) => {
    const params = new URL(route.request().url()).searchParams;
    const offset = Number(params.get('offset') || 0);
    const limit = Number(params.get('limit') || rows.length);
    const slice = rows.slice(offset, offset + limit);
    console.log('REQ offset', offset, 'limit', limit, 'n', slice.length);
    await route.fulfill({
      contentType: 'application/json',
      // Supabase expoe content-range via CORS; sem esta linha o app so ve
      // `slice.length` e a paginacao some.
      headers: {
        'access-control-allow-origin': '*',
        'access-control-expose-headers': 'content-range',
        'content-range': `${offset}-${offset + Math.max(slice.length - 1, 0)}/${rows.length}`,
      },
      body: JSON.stringify(slice),
    });
  });
}

function muitosProdutos(quantidade: number) {
  return Array.from({ length: quantidade }, (_, index) => ({
    ...product,
    id: `${product.id.slice(0, 24)}${String(index + 1).padStart(12, '0')}`,
    sku: `MO-${index + 1}`,
    slug: `mochila-${index + 1}`,
    name: `Mochila ${index + 1}`,
  }));
}

test('no celular o catalogo empilha paginas sem paginacao numerada (Z-060)', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Cenario dedicado ao celular (Z-060).');
  await mockPaginated(page, muitosProdutos(30));
  await page.goto('/catalogo');
  await expect(page.locator('.product-card')).toHaveCount(24);
  // O desktop mantem a paginacao; no celular ela da lugar ao "ver mais".
  await expect(page.getByRole('navigation', { name: 'Paginação do catálogo' })).toHaveCount(0);
  const verMais = page.getByRole('button', { name: 'Ver mais produtos' });
  await expect(verMais).toBeVisible();
  await expect(page.locator('.catalog-load-more__count')).toHaveText('Mostrando 24 de 30 produtos');
  const primeiroNaTela = page.locator('.product-card').first();
  await expect(primeiroNaTela).toContainText('Mochila 1');

  await verMais.click();
  await expect(page).toHaveURL(/pagina=2/);
  // A pagina nova entra abaixo: os 24 de antes continuam na tela e os 6 novos
  // completam o catalogo, sem repetir produto.
  await expect(page.locator('.product-card')).toHaveCount(30);
  await expect(page.locator('.catalog-load-more__count')).toHaveText('Mostrando 30 de 30 produtos');
  await expect(page.getByRole('button', { name: 'Ver mais produtos' })).toHaveCount(0);
  await expect(primeiroNaTela).toContainText('Mochila 1');
});

test('carregar mais nao rouba o foco nem o lugar de quem esta rolando (Z-060)', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Cenario dedicado ao celular (Z-060).');
  await mockPaginated(page, muitosProdutos(30));
  await page.goto('/catalogo');
  const verMais = page.getByRole('button', { name: 'Ver mais produtos' });
  await expect(verMais).toBeVisible();
  await verMais.scrollIntoViewIfNeeded();
  await verMais.focus();
  await verMais.click();
  await expect(page.locator('.product-card')).toHaveCount(30);
  // N-064 continua valendo para paginacao; na lista continua o titulo nao pode
  // receber o foco, senao a pessoa perde a posicao onde estava lendo.
  await expect(page.locator('#catalog-results-title')).not.toBeFocused();
});
