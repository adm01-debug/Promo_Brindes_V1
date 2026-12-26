import { expect, test, type Page } from '@playwright/test';
import { mockCatalog } from './support/catalog-mocks';

// Z-168: a ficha de um produto curado mostra as camadas (tecnicas, prazo,
// combina com, na vida real) e a de um produto sem ficha continua a ficha de
// sempre, sem bloco vazio. O conteudo vem de content/produtos e entra no build,
// entao o teste usa SKUs reais: 03006 tem ficha, 99999 nao tem.

const image = '/images/product-placeholder.svg';

function row(sku: string, name: string, leadTimeDays: number | null = null) {
  return {
    id: `id-${sku}`,
    slug: `produto-${sku}`,
    sku,
    name,
    primary_image_url: image,
    images: [image],
    description: 'Brinde personalizado com a sua marca para o dia a dia.',
    short_description: 'Brinde personalizado com a sua marca.',
    materials: ['Plastico'],
    width_cm: 8, height_cm: 10, length_cm: 8, weight_g: 200,
    has_commercial_packaging: false, allows_personalization: true, min_quantity: 50,
    is_kit: false, is_new: false, stock_quantity: 0,
    color_swatches: [],
    lead_time_days: leadTimeDays,
  };
}

async function abrir(page: Page, sku: string, nome: string, leadTimeDays: number | null = null) {
  await mockCatalog(page, { products: [row(sku, nome, leadTimeDays)] });
  await page.goto(`/produto/produto-${sku}`);
}

test('produto curado mostra as camadas de conteudo (Z-168)', async ({ page }) => {
  await abrir(page, '03006', 'Copo de 350 ml', 7);
  await expect(page.getByRole('heading', { name: 'Copo de 350 ml' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /lado a lado/i })).toBeVisible();
  await expect(page.getByLabel(/Prazo de produ/i)).toBeVisible();
});

test('camadas de escala e textura aparecem quando a ficha tem a midia (Z-146/Z-147)', async ({ page }) => {
  await abrir(page, '03006', 'Copo de 350 ml', 7);
  await expect(page.getByRole('heading', { name: 'Tamanho na mão.' })).toBeVisible();
  await expect(page.getByAltText(/celular e de uma folha A4/i)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Textura e acabamento.' })).toBeVisible();
  await expect(page.getByAltText(/Close da gravação a laser/i)).toBeVisible();
});

test('produto sem ficha fica com a pagina de sempre, sem camada vazia (Z-168)', async ({ page }) => {
  await abrir(page, '99999', 'Brinde sem ficha');
  await expect(page.getByRole('heading', { name: 'Brinde sem ficha' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /lado a lado/i })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /Onde ele fica depois da entrega/i })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /Tamanho na mão/i })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /Textura e acabamento/i })).toHaveCount(0);
});

// Z-026/Z-168: o preview do `vite preview` so serve estatico — as rotas de
// produto sao funcoes da Vercel. Para checar o HTML cru sem JavaScript, aponte
// um deployment real: GEO_BASE_URL=https://<host> npx playwright test e2e/product-layers.mobile.spec.ts
const remote = process.env.GEO_BASE_URL?.trim();

test.describe('camadas sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test.skip(!remote, 'defina GEO_BASE_URL para apontar um deployment com as funcoes');

  test('o produto curado entrega o texto das camadas no HTML (Z-168)', async ({ page }) => {
    await page.goto(`${remote}/produto/produto-03006`);
    const servidor = page.locator('#server-content');
    await expect(servidor.locator('h1')).not.toBeEmpty();
    await expect(servidor.getByText(/Técnicas de personalização/i)).toBeVisible();
  });
});
