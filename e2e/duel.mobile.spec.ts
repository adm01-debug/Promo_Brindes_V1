import { expect, test, type Page } from '@playwright/test';
import { catalogProduct, mockCatalog } from './helpers/customerAccount';

// Z-130: o duelo na tela de celular. Roda no perfil mobile-chromium, como as
// outras specs .mobile; a comparacao chega por `?comparar=` (N-166), que e o
// caminho real de quem compartilha o par.
const par = [
  { ...catalogProduct, id: 'aaaaaaaa-1111-4111-8111-111111111111', name: 'Squeeze Inox', sku: '05045', slug: 'squeeze-inox', minQuantity: 50, isBestseller: false },
  { ...catalogProduct, id: 'bbbbbbbb-2222-4222-8222-222222222222', name: 'Caneca Ceramica', sku: '00708P', slug: 'caneca-ceramica', minQuantity: 200, isBestseller: true, allowsPersonalization: false },
];

// O `?comparar=` so monta com os retratos que a propria aba gravou (N-166),
// entao a spec grava a comparacao pelo modulo antes de abrir o catalogo.
async function comparar(page: Page, produtos = par) {
  await mockCatalog(page, produtos);
  await page.goto('/catalogo');
  await page.evaluate(async (itens) => {
    const { saveCatalogComparison } = await import('/src/lib/catalogComparison.ts');
    saveCatalogComparison(itens);
  }, produtos);
  await page.goto(`/catalogo?comparar=${produtos.map((item) => item.id).join(',')}`);
  await expect(page.locator('.compare-tray__item')).toHaveCount(produtos.length);
}

test.describe('duelo de brindes no celular (Z-128/Z-129/Z-130)', () => {
  test('a bandeja abre o duelo e o duelo anuncia o vencedor', async ({ page }) => {
    await comparar(page);
    await page.locator('.compare-tray__toggle').click();
    await page.getByRole('link', { name: /Abrir o duelo lado a lado/ }).click();
    await expect(page).toHaveURL(/\/duelo$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/leva para a sua campanha/);
    await expect(page.locator('.duel__card h2')).toHaveText(['Squeeze Inox', 'Caneca Ceramica']);
    await expect(page.locator('.duel__tabela tbody tr')).toHaveCount(7);
    await expect(page.getByText(/Recomendação a partir do que o catálogo publica/)).toBeVisible();
  });

  test('levar os dois põe os dois na seleção e encerrar volta ao estado vazio', async ({ page }) => {
    await comparar(page);
    await page.goto('/duelo');
    await page.getByRole('button', { name: 'Levar os dois' }).click();
    await expect(page.getByRole('status')).toHaveText('Os dois foram para a sua seleção.');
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