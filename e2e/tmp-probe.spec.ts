import { test } from '@playwright/test';

const product = { id: 'a74ae6e5-b462-4c9e-8108-663f7fd11e70', slug: 'caneca-ceramica', sku: 'CA-10', name: 'Caneca cerâmica', min_quantity: 50 };

test('probe kit3', async ({ page }) => {
  const products = [
    product,
    { ...product, id: 'b74ae6e5-b462-4c9e-8108-663f7fd11e71', slug: 'garrafa-termica', sku: 'GA-10', name: 'Garrafa térmica', min_quantity: 60 },
    { ...product, id: 'c74ae6e5-b462-4c9e-8108-663f7fd11e72', slug: 'caderno-capa-dura', sku: 'CA-20', name: 'Caderno capa dura', min_quantity: 30 },
  ];
  await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, (route) => route.fulfill({ contentType: 'application/json', headers: { 'content-range': '0-2/3' }, body: JSON.stringify(products) }));
  await page.goto('/montar-kit');
  await page.getByRole('button', { name: /2 a 4 itens Composição flexível/ }).click();
  await page.locator('.kit-product-grid > button').filter({ hasText: product.name }).click();
  await page.locator('.kit-product-grid > button').filter({ hasText: 'Garrafa térmica' }).click();
  const alvo = page.locator('.kit-product-grid > button').filter({ hasText: 'Caderno capa dura' });
  await alvo.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  const dados = await alvo.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const x = r.x + r.width / 2;
    const y = r.y + r.height / 2;
    const topo = document.elementFromPoint(x, y) as HTMLElement | null;
    const resumo = document.querySelector('.kit-builder-summary') as HTMLElement | null;
    const rr = resumo?.getBoundingClientRect();
    const config = document.querySelector('.kit-builder__config')!.getBoundingClientRect();
    const grid = document.querySelector('.kit-product-grid')!.getBoundingClientRect();
    return {
      alvo: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
      topo: topo ? `${topo.tagName}.${topo.className}` : 'nada',
      resumo: rr ? { x: Math.round(rr.x), y: Math.round(rr.y), w: Math.round(rr.width), h: Math.round(rr.height), pos: getComputedStyle(resumo!).position } : null,
      config: { x: Math.round(config.x), y: Math.round(config.y), bottom: Math.round(config.bottom) },
      grade: { x: Math.round(grid.x), y: Math.round(grid.y), w: Math.round(grid.width), h: Math.round(grid.height) },
      scrollY: Math.round(window.scrollY),
      linhas: getComputedStyle(document.querySelector('.kit-builder')!).gridTemplateRows,
      colunas: getComputedStyle(document.querySelector('.kit-builder')!).gridTemplateColumns,
    };
  });
  console.log('DADOS3', JSON.stringify(dados));
});