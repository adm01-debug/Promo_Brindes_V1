import { test } from '@playwright/test';
const product = { id:'a74ae6e5-b462-4c9e-8108-663f7fd11e70', slug:'mochila', sku:'MO-42', name:'Mochila Executiva Sustentavel', min_quantity:50 };
test('bbox', async ({ page }) => {
  const products=[product,
   {...product,id:'b74ae6e5-b462-4c9e-8108-663f7fd11e71',slug:'garrafa-termica',sku:'GA-10',name:'Garrafa termica',min_quantity:60},
   {...product,id:'c74ae6e5-b462-4c9e-8108-663f7fd11e72',slug:'caderno-capa-dura',sku:'CA-20',name:'Caderno capa dura',min_quantity:30}];
  await page.unroute(/\/rest\/v1\/v_(?:site_)?products_public\?/);
  await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, r=>r.fulfill({contentType:'application/json',headers:{'content-range':'0-2/3'},body:JSON.stringify(products)}));
  await page.goto('/montar-kit');
  await page.getByRole('button',{name:/2 a 4 itens/}).click();
  const ca = page.locator('.kit-product-grid > button').filter({hasText:'Caderno capa dura'});
  await ca.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  console.log('HIT', await page.evaluate(() => {
    const b=[...document.querySelectorAll('.kit-product-grid > button')].find(x=>x.textContent?.includes('Caderno')) as HTMLElement;
    const r=b.getBoundingClientRect();
    const cx=r.x+r.width/2, cy=r.y+r.height/2;
    let el=document.elementFromPoint(cx,cy) as HTMLElement|null;
    return `${Math.round(cx)},${Math.round(cy)} => ${el?.tagName}.${el?.className} parent=${el?.parentElement?.className}`;
  }));
  console.log('SUM', JSON.stringify(await page.locator('.kit-builder-summary').boundingBox()));
  console.log('POS', await page.locator('.kit-builder-summary').evaluate(e=>getComputedStyle(e).position));
});
