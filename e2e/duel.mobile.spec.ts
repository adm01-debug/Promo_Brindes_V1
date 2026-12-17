import { expect, test, type Page } from '@playwright/test';
import { catalogProduct, mockCatalog } from './helpers/customerAccount';

// Z-130: o duelo na tela de celular. Roda no perfil mobile-chromium, como as
// outras specs .mobile; a comparacao chega por `?comparar=` (N-166), que e o
// caminho real de quem compartilha o par.
//
// A fixture do catálogo é a linha crua do banco; a comparação guarda o produto
// já mapeado, então a spec monta o par no formato que o site publica.
const par = [
  {
    id: 'aaaaaaaa-1111-4111-8111-111111111111', name: 'Squeeze Inox', sku: '05045', slug: 'squeeze-inox',
    description: 'Squeeze inox 500 ml', shortDescription: 'Squeeze inox', imageUrl: catalogProduct.primary_image_url,
    images: [], categoryId: null, mainCategoryId: null, brand: null, minQuantity: 50, isNew: false,
    isFeatured: false, isBestseller: false, isKit: false, allowsPersonalization: true,
    hasCommercialPackaging: false, engravingType: null, engravingDescription: null, packagingInfo: null,
    leadTimeDays: null, colors: [], materials: ['Aço inox'], dimensions: {},
  },
  {
    id: 'bbbbbbbb-2222-4222-8222-222222222222', name: 'Caneca Ceramica', sku: '00708P', slug: 'caneca-ceramica',
    description: 'Caneca de cerâmica 300 ml', shortDescription: 'Caneca de cerâmica',
    imageUrl: catalogProduct.primary_image_url, images: [], categoryId: null, mainCategoryId: null,
    brand: null, minQuantity: 200, isNew: false, isFeatured: false, isBestseller: true, isKit: false,
    allowsPersonalization: false, hasCommercialPackaging: false, engravingType: null,
    engravingDescription: null, packagingInfo: null, leadTimeDays: null, colors: [], materials: [], dimensions: {},
  },
];

async function comparar(page: Page) {
  await mockCatalog(page, par.map((item) => ({ ...catalogProduct, id: item.id, name: item.name, sku: item.sku, slug: item.slug, min_quantity: item.minQuantity })));
  await page.goto('/catalogo');
  await page.evaluate((itens) => {
    // Mesmo formato do saveCatalogComparison: o local guarda o retrato puro e
    // a sessao guarda { version, productIds, snapshots }.
    const chave = 'promo-brindes:catalog-comparison:v1';
    window.localStorage.setItem(chave, JSON.stringify(itens));
    window.sessionStorage.setItem(chave, JSON.stringify({ version: 2, productIds: itens.map((item) => item.id), snapshots: itens }));
  }, par);
  await page.goto(`/catalogo?comparar=${par.map((item) => item.id).join(',')}`);
  await expect(page.locator('.compare-tray__item')).toHaveCount(par.length);
}

test.describe('duelo de brindes no celular (Z-128/Z-129/Z-130)', () => {
  test('a bandeja abre o duelo e o duelo anuncia o vencedor', async ({ page }) => {
    await comparar(page);
    await page.locator('.compare-tray__toggle').click();
    await page.getByRole('link', { name: /Abrir o duelo lado a lado/ }).click();
    await expect(page).toHaveURL(/\/duelo$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/leva para a sua campanha/);
    await expect(page.locator('.duel__card h2')).toHaveText(['Squeeze Inox', 'Caneca Ceramica']);
    await expect(page.locator('.duel__tabela tbody tr')).toHaveCount(8);
    await expect(page.getByText(/Recomendação a partir do que o catálogo publica/)).toBeVisible();
  });

  test('levar os dois põe os dois na seleção e encerrar volta ao estado vazio', async ({ page }) => {
    await comparar(page);
    await page.goto('/duelo');
    await page.getByRole('button', { name: 'Levar os dois' }).click();
    await expect(page.locator('.duel__status')).toHaveText('Os dois foram para a sua seleção.');
    await page.getByRole('button', { name: /Encerrar o duelo/ }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('O duelo precisa de duas referências.');
  });

  test('sem duas referências o duelo convida a marcar no catálogo', async ({ page }) => {
    await page.goto('/duelo');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('O duelo precisa de duas referências.');
    await expect(page.getByRole('link', { name: /Abrir catálogo/ })).toHaveAttribute('href', '/catalogo');
  });

  test('os dois lados empilham em uma coluna no celular', async ({ page }) => {
    await comparar(page);
    await page.goto('/duelo');
    const cards = page.locator('.duel__card');
    const [a, b] = [await cards.nth(0).boundingBox(), await cards.nth(1).boundingBox()];
    expect(a && b).toBeTruthy();
    expect(b!.y).toBeGreaterThan(a!.y + a!.height - 4);
    expect(Math.abs(b!.x - a!.x)).toBeLessThan(2);
  });
});