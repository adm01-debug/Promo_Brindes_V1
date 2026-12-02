import { expect, test } from '@playwright/test';
import {
  SELECTION_STORAGE_KEY,
  catalogProduct,
  novoTitular,
  json,
  mockCatalog,
  mockCustomerAuth,
  signInByStorage,
} from './helpers/customerAccount';

// FE049 (NOVO-FE-10) e FE018 (NOVO-FE-05): o único e2e de kit parava em
// /montar-kit. Aqui a composição atravessa o briefing, a confirmação, o
// histórico, o detalhe e a repetição, e a impressão é exercitada no teto de 50
// itens com kit e imagem ausente.

const bottle = { ...catalogProduct, id: 'b74ae6e5-b462-4c9e-8108-663f7fd11e71', slug: 'garrafa-termica', sku: 'GA-10', name: 'Garrafa térmica', min_quantity: 60 };
const notebook = { ...catalogProduct, id: 'c74ae6e5-b462-4c9e-8108-663f7fd11e72', slug: 'caderno-capa-dura', sku: 'CA-20', name: 'Caderno capa dura', min_quantity: 30 };
const kitProducts = [catalogProduct, bottle, notebook];

const titular = novoTitular('e5e5e5e5-eeee-4eee-8eee-eeeeeeeeeeee', 'kits@empresa.com');
const kitQuoteId = '0e0e0e0e-eeee-4eee-8eee-0000000000b1';
const kitGroupId = '7a7a7a7a-7a7a-4a7a-8a7a-7a7a7a7a7a7a';

const kitItems = [
  { key: `${catalogProduct.id}::sem-cor`, productId: catalogProduct.id, slug: catalogProduct.slug, name: catalogProduct.name, sku: catalogProduct.sku, imageUrl: catalogProduct.primary_image_url, quantity: 200, minQuantity: 50, kitGroupId, kitName: 'Kit boas-vindas', kitQuantity: 100, unitsPerKit: 2 },
  { key: `${bottle.id}::sem-cor`, productId: bottle.id, slug: bottle.slug, name: bottle.name, sku: bottle.sku, imageUrl: bottle.primary_image_url, quantity: 100, minQuantity: 60, kitGroupId, kitName: 'Kit boas-vindas', kitQuantity: 100, unitsPerKit: 1 },
];

test('kit montado chega inteiro ao briefing enviado e à confirmação (FE049)', async ({ page }) => {
  await mockCatalog(page, kitProducts);
  let payload: { items?: Array<Record<string, unknown>> } | undefined;
  await page.route('**/api/quote-requests', (route) => {
    payload = route.request().postDataJSON();
    return json(route, { requestId: 'quote-kit', duplicate: false, confirmations: { email: 'pending', whatsapp: 'not_requested' } }, 201);
  });

  await page.goto('/montar-kit');
  await page.getByRole('button', { name: /2 a 4 itens Composição flexível/ }).click();
  await page.locator('.kit-product-grid > button').filter({ hasText: catalogProduct.name }).click();
  await page.locator('.kit-product-grid > button').filter({ hasText: bottle.name }).click();
  await page.getByLabel(`Unidades por kit de ${catalogProduct.name}`).fill('2');
  await expect(page.getByText('Composição pronta para revisar')).toBeVisible();
  await page.getByRole('button', { name: /Levar para o briefing/ }).click();
  await expect(page.getByText('Minha composição · 100 kits × 2 un.')).toBeVisible();

  await page.goto('/orcamento');
  await expect(page.getByText('Minha composição · 100 kits × 2 un.')).toBeVisible();
  await expect(page.getByText('Minha composição · 100 kits × 1 un.')).toBeVisible();
  await page.locator('#name').fill('Pessoa de teste');
  await page.locator('#company').fill('Empresa de teste');
  await page.locator('#email').fill('pessoa@example.invalid');
  await page.locator('#phone').fill('11999999999');
  await page.getByRole('checkbox', { name: /Li o aviso de privacidade/ }).check();
  await page.getByRole('button', { name: 'Enviar briefing' }).click();

  await expect(page.getByRole('heading', { name: /recebemos sua seleção com 2 produtos\./ })).toBeVisible();
  const sent = payload?.items || [];
  expect(sent).toHaveLength(2);
  // Os dois componentes viajam com o mesmo grupo e a conta fecha: unidades =
  // kits × unidades por kit. É o que o banco valida (invalid_kit_composition).
  expect(new Set(sent.map((item) => item.kitGroupId)).size).toBe(1);
  expect(sent).toEqual(expect.arrayContaining([
    expect.objectContaining({ productId: catalogProduct.id, kitName: 'Minha composição', kitQuantity: 100, unitsPerKit: 2, quantity: 200 }),
    expect.objectContaining({ productId: bottle.id, kitName: 'Minha composição', kitQuantity: 100, unitsPerKit: 1, quantity: 100 }),
  ]));
});

test('kit enviado aparece no histórico, abre no detalhe e volta inteiro ao repetir (FE049)', async ({ page }) => {
  await mockCatalog(page, kitProducts);
  await mockCustomerAuth(page, [titular]);
  await page.route('**/rest/v1/rpc/get_my_quote_requests', (route) => json(route, {
    items: [{ id: kitQuoteId, protocol: 'PB-KIT', status: 'in_progress', company: 'Empresa dos kits', createdAt: '2026-11-20T12:00:00Z', desiredDeadline: null, itemCount: 2, totalUnits: 300, productNames: [catalogProduct.name, bottle.name] }],
    total: 1, limit: 12, offset: 0,
  }));
  await page.route('**/rest/v1/rpc/get_my_quote_request', (route) => json(route, {
    id: kitQuoteId, protocol: 'PB-KIT', status: 'in_progress', company: 'Empresa dos kits', contactName: 'Pessoa', email: titular.email, phone: '(11) 94444-4444', city: null, desiredDeadline: null, notes: null,
    createdAt: '2026-11-20T12:00:00Z', submittedAt: '2026-11-20T12:00:00Z', items: kitItems, events: [], proposals: [],
  }));
  await signInByStorage(page, titular);

  await page.goto('/minha-conta');
  const card = page.locator('.customer-quote-card').filter({ hasText: 'PB-KIT' });
  await expect(card).toContainText(`${catalogProduct.name} · ${bottle.name}`);
  await expect(card).toContainText('2 produtos · 300 un.');

  await card.getByRole('link', { name: /Ver solicitação/ }).click();
  await expect(page).toHaveURL(new RegExp(`/minha-conta/orcamentos/${kitQuoteId}$`));
  await expect(page.getByRole('heading', { name: 'Seleção enviada' })).toBeVisible();
  const items = page.locator('.customer-detail-items article');
  await expect(items).toHaveCount(2);
  await expect(items.filter({ hasText: catalogProduct.name })).toContainText('200 un.');
  await expect(items.filter({ hasText: bottle.name })).toContainText('100 un.');

  await page.getByRole('button', { name: 'Solicitar novamente' }).first().click();
  await expect(page).toHaveURL(/\/orcamento\?repetir=/);
  await expect(page.getByText('Kit boas-vindas · 100 kits × 2 un.')).toBeVisible();
  await expect(page.getByText('Kit boas-vindas · 100 kits × 1 un.')).toBeVisible();
  const restored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '{"items":[]}').items as Array<Record<string, unknown>>, SELECTION_STORAGE_KEY);
  expect(restored.map((item) => [item.productId, item.kitGroupId, item.kitQuantity, item.unitsPerKit, item.quantity])).toEqual(expect.arrayContaining([
    [catalogProduct.id, kitGroupId, 100, 2, 200],
    [bottle.id, kitGroupId, 100, 1, 100],
  ]));
});

test('impressão com 50 itens, um kit e uma imagem ausente não corta nenhum item (FE018)', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('chromium'), 'Geração de PDF é validada pelo motor Chromium.');
  const standalone = Array.from({ length: 48 }, (_, index) => ({
    key: `item-${index}::sem-cor`,
    productId: `a74ae6e5-b462-4c9e-8108-6630000000${String(index).padStart(2, '0')}`,
    slug: catalogProduct.slug,
    name: `${catalogProduct.name} ${index + 1}`,
    sku: `${catalogProduct.sku}-${index + 1}`,
    // Uma referência sem foto publicada: a impressão usa o marcador do site.
    imageUrl: index === 7 ? '/images/foto-que-nao-existe.webp' : catalogProduct.primary_image_url,
    quantity: 100 + index,
    minQuantity: 50,
  }));
  await page.addInitScript(({ key, items }) => {
    localStorage.setItem(key, JSON.stringify({ items }));
  }, { key: SELECTION_STORAGE_KEY, items: [...kitItems, ...standalone] });
  await mockCatalog(page, kitProducts);

  await page.goto('/orcamento');
  const quoteItems = page.locator('.quote-item');
  await expect(quoteItems).toHaveCount(50);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.quote-print-summary')).toBeVisible();
  await expect(page.locator('.quote-form-section')).toBeHidden();

  const kitComponent = quoteItems.filter({ hasText: 'Kit boas-vindas · 100 kits × 2 un.' });
  await expect(kitComponent).toBeVisible();
  await expect(kitComponent.locator('.quote-item__print-quantity')).toHaveText('100 kits · 200 un.');
  await expect(quoteItems.last()).toBeVisible();
  await expect(quoteItems.last().locator('.quote-item__print-quantity')).toHaveText('147 un.');

  const layout = await quoteItems.evaluateAll((elements) => elements.map((element) => ({
    breakInside: getComputedStyle(element).breakInside,
    height: element.getBoundingClientRect().height,
    image: (() => { const image = element.querySelector('img'); return image ? { complete: image.complete, width: image.naturalWidth } : null; })(),
  })));
  // Cada item fica inteiro numa página e nenhum some por altura zero.
  expect(layout.every((item) => item.breakInside === 'avoid' && item.height > 0)).toBe(true);
  // A foto ausente cai no marcador; nenhum quadro quebrado vai para o papel.
  await expect.poll(() => quoteItems.nth(9).locator('img').evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);

  const pdf = await page.pdf({ format: 'A4', printBackground: true });
  const pageObjects = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || [];
  // 8 itens já ocupam 2 páginas A4 (smoke.spec.ts); 50 precisam de bem mais.
  expect(pageObjects.length).toBeGreaterThanOrEqual(6);
});
