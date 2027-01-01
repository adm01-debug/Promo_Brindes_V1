import { expect, test, type Browser, type Page } from '@playwright/test';
import { captureAnalytics, readAnalytics } from './helpers/analytics';
import { SELECTION_STORAGE_KEY } from './helpers/customerAccount';
import { mockCatalog } from './support/catalog-mocks';

// Z-199: o leitor da revista nunca teve jornada automatizada. Este caso sai da
// seleção real (catálogo -> produto -> minha seleção), abre a revista pelo
// botão da prévia, troca de modelo, compartilha pelo clipboard e confere o
// mesmo link aberto por quem recebeu — sem armazenamento do remetente.

const token = '33333333-3333-4333-8333-333333333333';
const managementToken = '44444444-4444-4444-8444-444444444444';
const expiresAt = '2026-12-31T23:59:59.000Z';

const rootCategoryId = '11111111-1111-4111-8111-111111111111';
const childCategoryId = '22222222-2222-4222-8222-222222222222';

const mochila = {
    id: 'a1111111-1111-4111-8111-111111111111',
    name: 'Mochila Executiva Sustentável',
    sku: 'MO-42',
    slug: 'mochila-executiva-sustentavel',
    primary_image_url: '/images/product-placeholder.svg',
    images: [],
    category_id: childCategoryId,
    main_category_id: rootCategoryId,
    short_description: 'Mochila versátil para ações corporativas.',
    description: 'Um produto útil, pronto para receber a sua marca.',
    brand: null,
    stock_quantity: 0,
    min_quantity: 50,
    is_new: true,
    is_featured: true,
    is_bestseller: true,
    is_kit: false,
    allows_personalization: true,
    has_commercial_packaging: false,
    color_swatches: [],
    materials: ['Poliéster reciclado'],
    dimensions: {},
  };
const garrafa = {
    id: 'b2222222-2222-4222-8222-222222222222',
    name: 'Garrafa Térmica Inox',
    sku: 'GT-07',
    slug: 'garrafa-termica-inox',
    primary_image_url: '/images/product-placeholder.svg',
    images: [],
    category_id: childCategoryId,
    main_category_id: rootCategoryId,
    short_description: 'Garrafa de 500 ml com parede dupla.',
    description: 'Mantém a bebida na temperatura por mais tempo.',
    brand: null,
    stock_quantity: 0,
    min_quantity: 50,
    is_new: true,
    is_featured: false,
    is_bestseller: false,
    is_kit: false,
    allows_personalization: true,
    has_commercial_packaging: false,
    color_swatches: [],
    materials: ['Aço inox'],
    dimensions: {},
  };
const products = [mochila, garrafa];

const categories = [
  { id: rootCategoryId, name: 'Tecnologia', parent_id: null },
  { id: childCategoryId, name: 'Áudio', parent_id: rootCategoryId },
];

/** O leitor busca a seleção em /api/shared-selections; o caso mede a revista, não o banco. */
// Z-196: o mock repete o que o banco passou a responder - o link criado aqui nasceu
// com a conta aberta, e quem recebe o mesmo link le a marca como falsa.
async function mockSelectionApi(page: Page, items = [{ id: mochila.id, q: 100 }, { id: garrafa.id, q: 50 }], criadoPelaConta = true) {
  const calls: Array<Record<string, unknown>> = [];
  await page.route('**/api/shared-selections', async (route) => {
    const body = route.request().postDataJSON() as { action?: string };
    calls.push(body);
    if (body.action === 'create') {
      return route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ token, managementToken, expiresAt, criadoPelaConta }),
      });
    }
    if (body.action === 'read') {
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ items, expiresAt, criadoPelaConta: body.action === 'read' ? criadoPelaConta : undefined }) });
    }
    return route.fulfill({ status: 400, contentType: 'application/json', body: '{"error":"unsupported_action"}' });
  });
  return calls;
}

/** Firefox e WebKit não dão permissão de clipboard; o shim mantém a asserção portátil. */
async function stubClipboard(page: Page) {
  await page.addInitScript(() => {
    let value = '';
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text: string) => { value = text; }, readText: async () => value },
    });
  });
}

async function openReceivedLink(browser: Browser) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await stubClipboard(page);
  await mockSelectionApi(page, undefined, false);
  await mockCatalog(page, { categories, products });
  await captureAnalytics(page);
  return { context, page };
}

test('seleção → modelo → revista → compartilhar → abrir link anônimo (Z-199)', async ({ page, browser }) => {
  await stubClipboard(page);
  await mockCatalog(page, { categories, products });
  const calls = await mockSelectionApi(page);
  await captureAnalytics(page);

  await page.goto('/catalogo');
  await expect(page.getByText('2 produtos encontrados')).toBeVisible();
  await page.getByRole('link', { name: new RegExp(mochila.name, 'i') }).first().click();
  await expect(page.getByRole('heading', { name: mochila.name })).toBeVisible();
  await page.getByRole('button', { name: /Adicionar à minha seleção/i }).click();
  await expect(page.getByRole('dialog', { name: 'Minha seleção' })).toBeVisible();

  await page.getByRole('button', { name: 'Ver como revista' }).click();
  await page.getByRole('button', { name: 'Abrir revista' }).click();

  await expect(page).toHaveURL(new RegExp('/revista/' + token + '\\?modelo='));
  expect(calls.some((call) => call.action === 'create')).toBe(true);
  await expect(page.getByRole('heading', { name: 'Revista Promo Brindes' })).toBeVisible();
  await expect(page.getByRole('region', { name: /Páginas da revista/i })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Capa da revista' })).toBeVisible();

  // Trocar de modelo reescreve a consulta e mantém a mesma seleção.
  await page.getByRole('button', { name: 'Grade de catálogo' }).click();
  await expect(page).toHaveURL(/modelo=grade/);
  await expect(page.getByRole('region', { name: /Página \d+ de \d+/ })).toHaveCount(1);

  // Compartilhar copia o endereço e registra o modo.
  await page.getByRole('button', { name: 'Compartilhar' }).click();
  await expect(page.getByText('Link copiado.')).toBeVisible();
  const sharedUrl = await page.evaluate(() => navigator.clipboard.readText());
  expect(sharedUrl).toContain('/revista/' + token);

  // Z-196: quem montou abre a própria revista, quem recebe abre como 'link'.
  const ownEvents = await readAnalytics(page);
  const ownOpen = ownEvents.find((event) => event.name === 'magazine_open');
  expect(ownOpen?.properties.origem).toBe('propria');
  expect(ownEvents.some((event) => event.name === 'magazine_share' && event.properties.mode === 'copy')).toBe(true);

  // Quem recebe o link não tem o token de gestão no navegador.
  const received = await openReceivedLink(browser);
  await received.page.goto(sharedUrl);
  await expect(received.page.getByRole('heading', { name: 'Revista Promo Brindes' })).toBeVisible();
  await expect(received.page.getByRole('region', { name: 'Capa da revista' })).toBeVisible();
  await expect
    .poll(async () => (await readAnalytics(received.page)).find((event) => event.name === 'magazine_open')?.properties.origem)
    .toBe('link');
  await received.context.close();
});

test('link revogado avisa quem recebeu em vez de mostrar a revista (Z-199)', async ({ page }) => {
  await mockCatalog(page, { categories, products });
  await page.route('**/api/shared-selections', (route) =>
    route.fulfill({
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'shared_selection_not_found', message: 'Esta seleção não está mais disponível.' }),
    }),
  );

  await page.goto('/revista/' + token);
  await expect(page.getByRole('heading', { name: /não está mais disponível/i })).toBeVisible();
});

test('com 4 produtos a escolha do modelo não vira uma tira espremida', async ({ page }) => {
  const quatro = [mochila, garrafa, { ...mochila, id: 'c3333333-3333-4333-8333-333333333333', slug: 'mochila-2', sku: 'MO-43' }, { ...garrafa, id: 'd4444444-4444-4444-8444-444444444444', slug: 'garrafa-2', sku: 'GT-08' }];
  await mockCatalog(page, { categories, products: quatro });
  await mockSelectionApi(page, quatro.map((product) => ({ id: product.id, q: 100 })));
  await page.addInitScript(([key, items]) => localStorage.setItem(key as string, JSON.stringify({ items })), [SELECTION_STORAGE_KEY, quatro.map((product) => ({
    key: `${product.id}::sem-cor`, productId: product.id, slug: product.slug, name: product.name, sku: product.sku, imageUrl: product.primary_image_url, minQuantity: 50, quantity: 100,
  }))]);

  await page.goto('/catalogo?selecao=1');
  await page.getByRole('button', { name: 'Ver como revista' }).click();
  const bloco = page.locator('.quote-drawer__magazine');
  await expect(bloco.getByRole('button', { name: 'Abrir revista' })).toBeAttached();
  // O bloco inteiro entra no corpo rolável do drawer: nada fica preso numa rolagem interna.
  await expect.poll(() => bloco.evaluate((node) => node.scrollHeight - node.clientHeight)).toBeLessThanOrEqual(1);
});

test('o nome da revista aparece inteiro no celular', async ({ page }) => {
  await mockCatalog(page, { categories, products });
  await mockSelectionApi(page);
  await page.goto('/revista/' + token);
  const titulo = page.locator('.magazine-reader__title');
  await expect(titulo).toHaveText('Revista Promo Brindes');
  expect(await titulo.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(0);
});
