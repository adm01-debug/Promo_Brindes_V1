import { expect, test } from '@playwright/test';

/**
 * Z-026: o conteúdo da rota precisa existir no HTML, não só depois da hidratação.
 *
 * O preview do Playwright (`vite preview`) serve só os arquivos estáticos — as
 * rotas `/produto/:id`, `/ideias/:topic` e `/` são funções da Vercel. Por isso
 * esta suíte roda contra um deployment real: `GEO_BASE_URL=https://<host> npx
 * playwright test e2e/geo-no-js.spec.ts`. O smoke de deploy faz a mesma
 * checagem em toda publicação.
 */
const remote = process.env.GEO_BASE_URL?.trim();

test.describe('leitura sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test.skip(!remote, 'defina GEO_BASE_URL para apontar um deployment com as funções');

  test('home, curadoria e ficha entregam texto no HTML', async ({ page }) => {
    await page.goto(`${remote}/`);
    const home = page.locator('#server-content');
    await expect(home.locator('h1')).toHaveText('Brindes corporativos personalizados');
    await expect(home.locator('li').first()).toBeVisible();
    // O bloco real substitui o <noscript> genérico: o texto não aparece duas vezes.
    await expect(page.locator('noscript')).toHaveCount(0);

    await page.goto(`${remote}/ideias/onboarding`);
    await expect(page.locator('#server-content h1')).toContainText('Onboarding');
    await expect(page.locator('#server-content h2').first()).toBeVisible();

    await page.goto(`${remote}/catalogo`);
    const firstProduct = page.locator('a[href^="/produto/"]').first();
    await expect(firstProduct).toBeVisible();
    const href = await firstProduct.getAttribute('href');
    await page.goto(`${remote}${href}`);
    await expect(page.locator('#server-content h1')).not.toBeEmpty();
    await expect(page.locator('#server-content dd').first()).not.toBeEmpty();
  });
});
