import { chromium } from 'playwright';
const base = { primary_image_url: '/images/product-placeholder.svg', images: [], category_id: null, main_category_id: null, short_description: 'x', description: 'y', stock_quantity: 5, is_new: false, is_featured: false, is_kit: false, has_commercial_packaging: false, color_swatches: [], dimensions: {}, created_at: '2026-01-01T00:00:00Z' };
const rows = [
  { ...base, id: 'aaaaaaaa-1111-4111-8111-111111111111', name: 'Squeeze Inox', sku: '05045', slug: 'squeeze-inox', min_quantity: 50, materials: ['aco'], allows_personalization: true, is_bestseller: false },
  { ...base, id: 'bbbbbbbb-2222-4222-8222-222222222222', name: 'Caneca Ceramica', sku: '00708P', slug: 'caneca-ceramica', min_quantity: 200, materials: [], allows_personalization: false, is_bestseller: true },
  { ...base, id: 'cccccccc-3333-4333-8333-333333333333', name: 'Camiseta Algodao', sku: '00710P', slug: 'camiseta-algodao', min_quantity: 20, materials: ['algodao'], allows_personalization: true, is_bestseller: false },
];
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 390, height: 844 } });
await page.route('**/rest/v1/**', (r) => {
  const u = r.request().url();
  if (/products\?/.test(u)) return r.fulfill({ contentType: 'application/json', headers: { 'content-range': '0-2/3' }, body: JSON.stringify(rows) });
  return r.fulfill({ contentType: 'application/json', headers: { 'content-range': '0-0/1' }, body: '[]' });
});
await page.goto(`http://localhost:5179/catalogo?comparar=${rows.map((r) => r.id).join(',')}`, { waitUntil: 'load' });
await page.waitForTimeout(4500);
const link = page.locator('.compare-tray__duel-link');
console.log('link:', await link.count(), '| texto:', await link.innerText().catch(() => '-'), '| href:', await link.getAttribute('href').catch(() => '-'));
await link.click();
await page.waitForTimeout(3000);
console.log('url:', page.url(), '| h1:', await page.locator('h1').first().innerText());
console.log('duelando:', JSON.stringify(await page.locator('.duel__card h2').allInnerTexts()));
await b.close();
