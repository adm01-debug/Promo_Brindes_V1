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

for (const total of [1, 3, 20]) {
  test(`sonda H viewports total=${total}`, async ({ page }) => {
    await page.route('**/rest/v1/categories?**', (route) => route.fulfill({
      contentType: 'application/json', headers: { 'content-range': '0-1/2' },
      body: JSON.stringify([{ id: rootCategoryId, name: 'Tecnologia', parent_id: null }, { id: childCategoryId, name: 'Áudio', parent_id: rootCategoryId }]),
    }));
    const lista = Array.from({ length: total }, (_, i) => ({ ...product, id: `${i}74ae6e5-b462-4c9e-8108-663f7fd11e70`, sku: `X-${i}`, slug: `x-${i}`, name: `Item ${i}` }));
    await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, (route) => route.fulfill({
      contentType: 'application/json', headers: { 'content-range': `0-${total - 1}/${total}` }, body: JSON.stringify(lista),
    }));
    for (const vp of [{ width: 1280, height: 720 }, { width: 1440, height: 900 }, { width: 1024, height: 768 }]) {
      await page.setViewportSize(vp);
      await page.goto('/catalogo');
      await page.waitForTimeout(2500);
      const d = await page.evaluate(() => {
        const g = document.querySelector('.product-grid') as HTMLElement | null;
        const cs = g ? getComputedStyle(g) : null;
        const cards = Array.from(document.querySelectorAll('.product-card')).map((c) => Math.round(c.getBoundingClientRect().height));
        return { cols: cs?.gridTemplateColumns?.split(' ').length, rows: cs?.gridTemplateRows?.split(' ').length, gridH: g ? Math.round(g.getBoundingClientRect().height) : null, cards };
      });
      console.log(`H total=${total} vp=${vp.width}x${vp.height}`, JSON.stringify(d));
    }
  });
}
