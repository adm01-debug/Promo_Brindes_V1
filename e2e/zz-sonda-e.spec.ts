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
const rows = [product,
  { ...product, id: 'b74ae6e5-b462-4c9e-8108-663f7fd11e70', sku: 'CO-43', slug: 'copo-43', name: 'Copo térmico', is_featured: false, is_new: false, is_bestseller: false },
  { ...product, id: 'c74ae6e5-b462-4c9e-8108-663f7fd11e70', sku: 'CA-44', slug: 'caderno-44', name: 'Caderno de campanha', is_featured: false, is_new: false, is_bestseller: false },
  { ...product, id: 'd74ae6e5-b462-4c9e-8108-663f7fd11e70', sku: 'GA-45', slug: 'garrafa-45', name: 'Garrafa inox', is_featured: false, is_new: false, is_bestseller: false }];

for (const total of [1, 3, 4]) {
  test(`sonda E total=${total}`, async ({ page }) => {
    await page.route('**/rest/v1/categories?**', (route) => route.fulfill({
      contentType: 'application/json', headers: { 'content-range': '0-1/2' },
      body: JSON.stringify([{ id: rootCategoryId, name: 'Tecnologia', parent_id: null }, { id: childCategoryId, name: 'Áudio', parent_id: rootCategoryId }]),
    }));
    const lista = rows.slice(0, total);
    await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, (route) => route.fulfill({
      contentType: 'application/json', headers: { 'content-range': `0-${total - 1}/${total}` }, body: JSON.stringify(lista),
    }));
    await page.goto('/catalogo');
    await page.waitForTimeout(4000);
    const info = await page.evaluate(() => {
      const g = document.querySelector('.product-grid') as HTMLElement | null;
      const cards = Array.from(document.querySelectorAll('.product-card')) as HTMLElement[];
      return { gridH: g ? Math.round(g.getBoundingClientRect().height) : null, docH: document.documentElement.scrollHeight,
        cards: cards.map((c) => ({ h: Math.round(c.getBoundingClientRect().height), w: Math.round(c.getBoundingClientRect().width) })) };
    });
    console.log(`TOTAL=${total}`, JSON.stringify(info));
    const alvo = ['Mochila Executiva Sustentável', 'Copo térmico', 'Caderno de campanha'].slice(0, Math.min(3, total));
    const marcas: string[] = [];
    for (const n of alvo) {
      const b = page.getByRole('button', { name: `Comparar ${n}` });
      const r = await b.boundingBox();
      const antes = await page.evaluate((y) => {
        const t = document.querySelector('.compare-tray') as HTMLElement | null;
        const tr = t ? t.getBoundingClientRect() : null;
        const cards = Array.from(document.querySelectorAll('.product-card')).map((c) => Math.round(c.getBoundingClientRect().top));
        return { tray: tr ? [Math.round(tr.top), Math.round(tr.height)] : null, sy: Math.round(window.scrollY), docH: document.documentElement.scrollHeight, cards };
      }, r!.y);
      const erro = await b.click({ timeout: 8000 }).then(() => 'OK').catch((e) => 'FALHA ' + String(e).split('\n').filter((l) => l.includes('intercepts')).slice(0, 1).join(''));
      const depois = await page.evaluate(() => {
        const t = document.querySelector('.compare-tray') as HTMLElement | null;
        const tr = t ? t.getBoundingClientRect() : null;
        return { tray: tr ? [Math.round(tr.top), Math.round(tr.height)] : null, sy: Math.round(window.scrollY), docH: document.documentElement.scrollHeight };
      });
      marcas.push(`${n} y=${Math.round(r!.y)} antes=${JSON.stringify(antes)} -> ${erro} depois=${JSON.stringify(depois)}`);
      if (erro !== 'OK') break;
      await page.waitForTimeout(300);
    }
    console.log(`TOTAL=${total} SEQUENCIA`, marcas.join('  ||  '));
    expect(true).toBe(true);
  });
}
