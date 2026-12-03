import { expect, test } from '@playwright/test';

// E-124: o crédito "by Promo" da assinatura usa um subconjunto de 1,2 KB da Inter.
test.beforeEach(async ({ page }) => {
  await page.route('**/rest/v1/categories?**', (route) => route.fulfill({ contentType: 'application/json', body: '[]' }));
  await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, (route) => route.fulfill({ contentType: 'application/json', body: '[]' }));
});

test('assinatura carrega só o subconjunto da Inter e o crédito usa essa fonte', async ({ page }) => {
  const fonts: Array<{ path: string; status: number; bytes: number }> = [];
  page.on('response', async (response) => {
    if (!/inter/i.test(response.url()) || !response.url().endsWith('.woff2')) return;
    fonts.push({ path: new URL(response.url()).pathname, status: response.status(), bytes: (await response.body()).byteLength });
  });
  await page.goto('/');
  const credit = page.locator('.brand-manifesto__signature .gift-lovers__credit');
  await credit.scrollIntoViewIfNeeded();
  await expect(credit).toHaveText('by Promo');
  await expect.poll(() => page.evaluate(() => document.fonts.check('500 16px "Promo Signature Inter"', 'by Promo'))).toBe(true);
  await expect.poll(() => fonts.length).toBeGreaterThan(0);
  expect(fonts).toEqual([{ path: '/fonts/inter-500-by-promo.woff2', status: 200, bytes: 1208 }]);
});
