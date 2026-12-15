import { expect, test, type Page, type Request } from '@playwright/test';

// Bloco 5 do plano de 190 etapas (rede): E-110, E-114, E-115, E-117 e E-126.
const rootCategoryId = '11111111-1111-4111-8111-111111111111';
const categories = [
  { id: rootCategoryId, name: 'Tecnologia', parent_id: null },
  { id: '22222222-2222-4222-8222-222222222222', name: 'Áudio', parent_id: rootCategoryId },
  { id: '33333333-3333-4333-8333-333333333333', name: 'Casa e cozinha', parent_id: null },
];

function productRow(index: number) {
  const suffix = String(index).padStart(12, '0');
  return {
    id: `a74ae6e5-b462-4c9e-8108-${suffix}`,
    name: `Mochila de teste ${index}`,
    sku: `MO-${index}`,
    slug: `mochila-de-teste-${index}`,
    primary_image_url: '/images/product-placeholder.svg',
    primary_image_fallback_url: null,
    images: [],
    category_id: rootCategoryId,
    main_category_id: rootCategoryId,
    short_description: 'Mochila versátil para ações corporativas.',
    min_quantity: 50,
    color_swatches: [],
    materials: [],
  };
}

const products = Array.from({ length: 24 }, (_, index) => productRow(index + 1));
const isProductQuery = (request: Request) => /\/rest\/v1\/v_(?:site_)?products_public\?/.test(request.url());
const isCategoryQuery = (request: Request) => /\/rest\/v1\/categories\?/.test(request.url());
const params = (request: Request) => new URL(request.url()).searchParams;

async function mockCatalog(page: Page) {
  await page.route('**/rest/v1/categories?**', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(categories) }));
  await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, (route) => {
    const search = params(route.request());
    const limit = Number(search.get('limit') || 24);
    const rows = search.has('slug') ? [products[0]] : products.slice(0, limit);
    return route.fulfill({ contentType: 'application/json', headers: { 'content-range': `0-${rows.length - 1}/${products.length}` }, body: JSON.stringify(rows) });
  });
}

function recordRequests(page: Page) {
  const requests: Request[] = [];
  page.on('request', (request) => { if (isProductQuery(request) || isCategoryQuery(request)) requests.push(request); });
  return requests;
}

test.beforeEach(async ({ page }) => { await mockCatalog(page); });

test('home faz no máximo duas consultas de catálogo antes da primeira rolagem (E-110/E-114)', async ({ page }) => {
  const requests = recordRequests(page);
  await page.goto('/');
  await expect(page.locator('.product-card').first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  const productQueries = requests.filter(isProductQuery);
  const categoryQueries = requests.filter(isCategoryQuery);
  // Destaques + categorias. Antes: destaques, oito prévias e três consultas de categorias.
  expect(productQueries).toHaveLength(1);
  expect(categoryQueries.length).toBeLessThanOrEqual(2);
  expect(new Set(categoryQueries.map((request) => request.url())).size).toBe(categoryQueries.length);

  await page.locator('.category-card--photo').first().scrollIntoViewIfNeeded();
  await expect(page.locator('.category-card--photo img.category-card__photo').first()).toBeVisible();
  const previews = requests.filter((request) => isProductQuery(request) && params(request).get('limit') === '1');
  expect(previews.length).toBeGreaterThan(0);
  for (const preview of previews) {
    // E-110/E-115: prévia de foto pede colunas mínimas e não pede contagem exata.
    expect(params(preview).get('select')).toBe('id,name,sku,slug,primary_image_url,primary_image_fallback_url,images');
    expect(await preview.headerValue('prefer')).toBeNull();
  }
});

test('ficha consulta relacionados só quando a seção chega perto da tela (E-115/E-117)', async ({ page }) => {
  const requests = recordRequests(page);
  await page.goto(`/produto/${products[0]!.slug}`);
  await expect(page.getByRole('heading', { name: products[0]!.name })).toBeVisible();
  await page.waitForLoadState('networkidle');
  const productQuery = requests.find((request) => isProductQuery(request) && params(request).has('slug'));
  expect(productQuery).toBeDefined();
  expect(await productQuery!.headerValue('prefer')).toBeNull();
  const related = () => requests.filter((request) => isProductQuery(request) && params(request).has('offset'));
  expect(related()).toHaveLength(0);

  await page.locator('#related-title').scrollIntoViewIfNeeded();
  await expect(page.locator('.related-section .product-card').first()).toBeVisible();
  expect(related()).toHaveLength(1);
  expect(params(related()[0]!).get('limit')).toBe('12');
});

test('voltar da ficha mostra a lista guardada e restaura a rolagem sem esperar a rede (E-126)', async ({ page }, testInfo) => {
  await page.goto('/catalogo');
  // Z-060/Z-061: o celular empilha lotes de 12; o desktop segue com 24 por pagina.
  const porRecorte = testInfo.project.name.includes('mobile') ? 12 : 24;
  await expect(page.locator('.product-card')).toHaveCount(porRecorte);
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo(0, 900); });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
  const saved = await page.evaluate(() => window.scrollY);

  await page.getByRole('link', { name: products[5]!.name, exact: true }).click();
  await expect(page.getByRole('heading', { name: products[0]!.name })).toBeVisible();

  // A revalidação da listagem fica presa: o que aparece ao voltar vem da memória.
  await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?.*offset=/, () => undefined);
  await page.goBack();
  // Z-061: no modo continuo do celular a lista volta do cache e a revalidacao em
  // segundo plano nao pode ser confundida com carregamento vazio.
  await expect(page.getByRole('heading', { name: 'Sua seleção começa aqui.' })).toBeVisible();
  await expect(page.locator('.product-card')).toHaveCount(porRecorte);
  await expect(page.locator('.product-grid-skeleton, [aria-busy="true"]')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 2_000 }).toBeGreaterThan(saved - 10);
});
