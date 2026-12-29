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
const nomes = ['Mochila Executiva Sustentável', 'Copo térmico', 'Caderno de campanha', 'Garrafa inox'];

for (const vp of [{ width: 1280, height: 720 }, { width: 768, height: 1000 }]) {
  test(`sonda J: tres cliques em ${vp.width}x${vp.height}`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.route('**/rest/v1/categories?**', (route) => route.fulfill({
      contentType: 'application/json', headers: { 'content-range': '0-1/2' },
      body: JSON.stringify([{ id: rootCategoryId, name: 'Tecnologia', parent_id: null }, { id: childCategoryId, name: 'Áudio', parent_id: rootCategoryId }]),
    }));
    const lista = nomes.map((name, i) => ({ ...product, id: `${i}74ae6e5-b462-4c9e-8108-663f7fd11e70`, sku: `X-${i}`, slug: `x-${i}`, name }));
    await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, (route) => route.fulfill({
      contentType: 'application/json', headers: { 'content-range': '0-3/4' }, body: JSON.stringify(lista),
    }));
    await page.goto('/catalogo');
    await page.waitForTimeout(2500);
    await page.addStyleTag({ content: '*{scroll-behavior:auto !important; transition:none !important; animation:none !important}' });
    for (const n of nomes.slice(0, 3)) {
      const btn = page.getByRole('button', { name: `Comparar ${n}` });
      const err = await btn.click({ timeout: 8000 }).then(() => 'OK').catch((e) => 'FALHOU ' + String(e).split('\n').filter((l) => l.includes('intercepts')).slice(0, 1).join(''));
      const m = await page.evaluate(() => {
        const t = document.querySelector('.compare-tray') as HTMLElement | null;
        const cs = getComputedStyle(document.documentElement);
        const cards = Array.from(document.querySelectorAll('.product-card')).map((c) => Math.round(c.getBoundingClientRect().top));
        return { tray: t ? [Math.round(t.getBoundingClientRect().top), Math.round(t.getBoundingClientRect().height)] : null,
          alt: cs.getPropertyValue('--compare-tray-height'), cards, sy: Math.round(window.scrollY), docH: document.documentElement.scrollHeight };
      });
      console.log(`J ${vp.width}x${vp.height} ${n}: ${err} ${JSON.stringify(m)}`);
      if (err !== 'OK') break;
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(600);
    const quarto = page.getByRole('button', { name: `Comparar ${nomes[3]}` });
    const q = await quarto.click({ timeout: 5000 }).then(() => 'CLICOU').catch((e) => 'FALHOU ' + String(e).split('\n').filter((l) => l.includes('intercepts')).slice(0, 1).join(''));
    const aviso = await page.getByText('A comparação comporta até três produtos').isVisible({ timeout: 5000 }).catch(() => false);
    const est = await page.evaluate(() => { const t = document.querySelector('.compare-tray') as HTMLElement | null; return t ? [t.className, Math.round(t.getBoundingClientRect().top), getComputedStyle(document.documentElement).getPropertyValue('--compare-tray-height')] : null; });
    console.log('    estado', JSON.stringify(est));
    console.log(`J ${vp.width}x${vp.height} quarto: ${q} avisoVisivel=${aviso}`);
    expect(true).toBe(true);
  });
}
