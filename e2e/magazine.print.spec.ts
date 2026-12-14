import { expect, test, type Page } from '@playwright/test';
import { captureAnalytics, readAnalytics } from './helpers/analytics';
import { mockCatalog } from './support/catalog-mocks';

// Z-199: a página de impressão é o que a pessoa manda para a gráfica. Até aqui
// nenhum e2e abria /revista/:token/imprimir; este caso confere a folha A4, a
// contagem, o alt de cada imagem e que "Imprimir" chama window.print uma vez
// depois de as imagens carregarem.

const token = '55555555-5555-4555-8555-555555555555';
const expiresAt = '2026-12-31T23:59:59.000Z';

const rootCategoryId = '11111111-1111-4111-8111-111111111111';
const childCategoryId = '22222222-2222-4222-8222-222222222222';

const caneca = {
    id: 'c3333333-3333-4333-8333-333333333333',
    name: 'Caneca Cerâmica Personalizada',
    sku: 'CC-11',
    slug: 'caneca-ceramica-personalizada',
    primary_image_url: '/images/product-placeholder.svg',
    images: [],
    category_id: childCategoryId,
    main_category_id: rootCategoryId,
    short_description: 'Caneca de 300 ml para brindes corporativos.',
    description: 'Cerâmica branca com área de gravação ampla.',
    brand: null,
    stock_quantity: 0,
    min_quantity: 50,
    is_new: true,
    is_featured: false,
    is_bestseller: true,
    is_kit: false,
    allows_personalization: true,
    has_commercial_packaging: false,
    color_swatches: [],
    materials: ['Cerâmica'],
    dimensions: {},
  };
const products = [caneca];

const categories = [
  { id: rootCategoryId, name: 'Casa e Escritório', parent_id: null },
  { id: childCategoryId, name: 'Canecas', parent_id: rootCategoryId },
];

async function mockSelectionApi(page: Page) {
  await page.route('**/api/shared-selections', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ items: [{ id: caneca.id, q: 250 }], expiresAt }),
    }),
  );
}

/** O diálogo nativo de impressão não abre no CI; a chamada fica registrada. */
async function stubPrint(page: Page) {
  await page.addInitScript(() => {
    const target = window as Window & { __promoPrintCalls?: number };
    target.__promoPrintCalls = 0;
    window.print = () => { target.__promoPrintCalls = (target.__promoPrintCalls ?? 0) + 1; };
  });
}

test('a versão de impressão monta folhas A4 e chama a impressão uma vez (Z-199)', async ({ page }) => {
  await stubPrint(page);
  await mockCatalog(page, { categories, products });
  await mockSelectionApi(page);
  await captureAnalytics(page);

  await page.goto('/revista/' + token + '/imprimir?modelo=grade');
  await expect(page.getByRole('heading', { name: 'Revista Promo Brindes' })).toBeVisible();

  const sheets = page.locator('.magazine-print__sheets .magazine-sheet');
  await expect(sheets).toHaveCount(4);
  await expect(page.getByText('4 páginas em A4')).toBeVisible();

  // Cada imagem da revista sai com o nome do brinde, não com o nome do arquivo.
  const image = page.locator('.magazine-print__sheets img').first();
  await expect(image).toHaveAttribute('alt', caneca.name);

  await page.getByRole('button', { name: 'Imprimir ou salvar PDF' }).click();
  await expect.poll(() => page.evaluate(() => (window as Window & { __promoPrintCalls?: number }).__promoPrintCalls)).toBe(1);

  const events = await readAnalytics(page);
  expect(events.some((event) => event.name === 'magazine_print')).toBe(true);

  await page.getByRole('link', { name: 'Voltar à revista' }).click();
  await expect(page).toHaveURL(new RegExp('/revista/' + token + '\\?modelo=grade'));
});
