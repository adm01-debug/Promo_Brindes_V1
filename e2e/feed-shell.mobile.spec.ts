import { expect, test } from '@playwright/test';
import { catalogProduct, mockCatalog, type CatalogProduct } from './helpers/customerAccount';

// Z-051: a casca do feed só existe no celular, então este arquivo roda apenas no
// perfil mobile-chromium (Pixel 7) e é ignorado nos demais.
const feedProducts: CatalogProduct[] = [
  catalogProduct,
  { ...catalogProduct, id: 'b74ae6e5-b462-4c9e-8108-663f7fd11e70', name: 'Garrafa Térmica 500 ml', sku: 'GA-07', slug: 'garrafa-termica-500' },
  { ...catalogProduct, id: 'c74ae6e5-b462-4c9e-8108-663f7fd11e70', name: 'Caderno Executivo', sku: 'CA-12', slug: 'caderno-executivo' },
];

test.describe('feed de tela cheia', () => {
  test('mostra um item por tela, anuncia a posição e avança pelas setas', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'a casca do feed é a experiência de celular');
    await mockCatalog(page, feedProducts);
    await page.goto('/feed');

    const viewport = page.getByRole('group', { name: 'Feed de brindes' });
    await expect(viewport).toHaveAttribute('aria-roledescription', 'carrossel vertical');
    // O RouteAnnouncer do layout tambem e role=status; o do feed fica no main.
    const status = page.getByRole('main').getByRole('status');
    await expect(status).toHaveText(/Item 1 de \d+/);

    const box = await viewport.boundingBox();
    const screenHeight = page.viewportSize()?.height ?? 0;
    expect(box?.height ?? 0).toBeGreaterThan(screenHeight * 0.5);

    await viewport.focus();
    await page.keyboard.press('ArrowDown');
    await expect(status).toHaveText(/Item 2 de \d+/);
    await page.keyboard.press('PageDown');
    await expect(status).toHaveText(/Item 3 de \d+/);
    await page.keyboard.press('ArrowUp');
    await expect(status).toHaveText(/Item 2 de \d+/);
  });

  test('a barra inferior tem as quatro saídas e o contador da seleção', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'a casca do feed é a experiência de celular');
    await mockCatalog(page, feedProducts);
    await page.goto('/feed');

    const bar = page.getByRole('navigation', { name: 'Navegação do feed' });
    await expect(bar).toBeVisible();
    await expect(bar.getByRole('link', { name: /Início/ })).toHaveAttribute('href', '/');
    await expect(bar.getByRole('link', { name: /Buscar/ })).toHaveAttribute('href', '/catalogo');
    await expect(bar.getByRole('link', { name: /Entrar/ })).toHaveAttribute('href', '/entrar');
    await expect(bar.getByRole('button', { name: /Salvar/ })).toContainText('de 50');
  });

  test('o feed não rola na horizontal no celular', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'a casca do feed é a experiência de celular');
    await mockCatalog(page, feedProducts);
    await page.goto('/feed');
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });

  test('salvar um brinde do feed coloca o item na seleção', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'a casca do feed é a experiência de celular');
    await mockCatalog(page, feedProducts);
    await page.goto('/feed');

    const firstItem = page.getByRole('group', { name: 'Item 1 de' }).getByRole('article');
    await firstItem.getByRole('button', { name: /^Salvar / }).click();
    await expect(page.getByRole('navigation', { name: 'Navegação do feed' })).toContainText('1 de 50');
  });
});