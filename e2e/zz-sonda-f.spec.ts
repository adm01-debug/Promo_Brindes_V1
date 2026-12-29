import { test, expect } from '@playwright/test';

const rootCategoryId = '11111111-1111-4111-8111-111111111111';
const childCategoryId = '22222222-2222-4222-8222-222222222222';
const product = {
  id: 'a74ae6e5-b462-4c9e-8108-663f7fd11e70', name: 'Mochila Executiva Sustentável', sku: 'MO-42', slug: 'mochila-executiva-sustentavel',
  primary_image_url: '/images/product-placeholder.svg', primary_image_fallback_url: null, set_image_url: null, og_image_url: null,
  images: [], category_id: childCategoryId, main_category_id: rootCategoryId,
  short_description: 'Mochila versátil para ações corporativas.', description: 'Um produto útil, elegante e pronto para receber a sua marca.',
  ai_title: null, ai_summary: null, ai_description: null, brand: null, stock_quantity: 0, min_quantity: 50,
  is_new: true, is_featured: true, is_bestseller: true, is_kit: false, allows_personalization: true, has_commercial_packaging: false,
  color_swatches: [{ variant_id: 'variant-blue', color_name: 'Azul', color_hex: '#0047ab', stock_quantity: 0, is_in_stock: false }],
  materials: ['Poliéster reciclado'], dimensions: {}, width_cm: 30, height_cm: 42, length_cm: 12, capacity_ml: null, weight_g: 450,
  created_at: '2026-09-01T00:00:00Z',
};

function mocks(page: any, total: number) {
  page.route('**/rest/v1/categories?**', (route: any) => route.fulfill({
    contentType: 'application/json', headers: { 'content-range': '0-1/2' },
    body: JSON.stringify([{ id: rootCategoryId, name: 'Tecnologia', parent_id: null }, { id: childCategoryId, name: 'Áudio', parent_id: rootCategoryId }]),
  }));
  const lista = Array.from({ length: total }, (_, i) => ({ ...product, id: `${i}74ae6e5-b462-4c9e-8108-663f7fd11e70`, sku: `X-${i}`, slug: `x-${i}`, name: `Item ${i}` }));
  page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, (route: any) => route.fulfill({
    contentType: 'application/json', headers: { 'content-range': `0-${total - 1}/${total}` }, body: JSON.stringify(lista),
  }));
}

test('sonda F: total = 20, 40, 60', async ({ page }) => {
  for (const total of [20, 40, 60]) {
    await page.context().clearCookies();
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    mocks(page, total);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/catalogo');
    await page.waitForTimeout(3000);
    const d = await page.evaluate(() => {
      const g = document.querySelector('.product-grid') as HTMLElement | null;
      return { gridH: g ? Math.round(g.getBoundingClientRect().height) : null, docH: document.documentElement.scrollHeight,
        cards: document.querySelectorAll('.product-card').length,
        headerH: getComputedStyle(document.documentElement).getPropertyValue('--header-height') };
    });
    console.log(`TOTAL=${total}`, JSON.stringify(d));
  }
  expect(true).toBe(true);
});
