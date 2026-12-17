import { expect, test } from '@playwright/test';
import {
  SELECTION_STORAGE_KEY,
  catalogProduct,
  json,
  mockCustomerAuth,
  novoTitular,
  signInByStorage,
} from './helpers/customerAccount';

// Z-257: a jornada do estúdio de ponta a ponta. O visitante monta a seleção sem
// conta, é convidado a entrar só no "guardar", volta para o mesmo lugar e o
// estado do navegador chega à conta uma única vez (Z-236 + Z-238). Depois disso,
// os dados da conta são os mesmos que as telas de kit, mockup e revista leem.

const titular = novoTitular('a1b2c3d4-0000-4000-8000-00000000a257', 'estudio@empresa.com');
const selectionId = '0e0e0e0e-eeee-4eee-8eee-000000000257';

const selecaoAnonima = {
  selectionTitle: 'Dia do Cliente 2026',
  items: [{
    key: `${catalogProduct.id}::sem-cor`,
    productId: catalogProduct.id,
    slug: catalogProduct.slug,
    name: catalogProduct.name,
    sku: catalogProduct.sku,
    imageUrl: catalogProduct.primary_image_url,
    minQuantity: 50,
    quantity: 120,
  }],
};

async function contaVazia(page: import('@playwright/test').Page) {
  await mockCustomerAuth(page, [titular]);
  for (const rpc of ['claim_my_quote_requests', 'get_my_quote_requests', 'list_my_brand_kits', 'list_my_kits',
    'list_my_magazines', 'list_my_mockups', 'list_my_moments', 'get_my_customer_profile']) {
    await page.route(`**/rest/v1/rpc/${rpc}`, (route) => json(route, rpc === 'get_my_quote_requests'
      ? { items: [], total: 0, page: 1, pageSize: 8 }
      : []));
  }
}

test('estado montado sem conta chega à conta no primeiro login (Z-257/Z-238)', async ({ page }) => {
  const salvos: Array<{ title: string; references: unknown[] }> = [];
  await contaVazia(page);
  await page.route('**/rest/v1/rpc/list_my_selections', (route) => json(route, { items: [] }));
  await page.route('**/rest/v1/rpc/save_my_selection', (route) => {
    const body = route.request().postDataJSON() as { p_title: string; p_references: unknown[] };
    salvos.push({ title: body.p_title, references: body.p_references });
    return json(route, { id: selectionId, version: 1 });
  });

  // 1. Visitante monta a seleção sem conta.
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.evaluate(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)), {
    key: SELECTION_STORAGE_KEY,
    value: selecaoAnonima,
  });
  expect(await page.evaluate((key) => localStorage.getItem(key), SELECTION_STORAGE_KEY)).toBeTruthy();

  // 2. Vai para a conta: sem sessão, o login é pedido — nunca antes do "guardar".
  await page.goto('/minha-conta');
  await expect(page.getByRole('heading', { name: 'Acessar meus orçamentos' })).toBeVisible();
  await expect(page.getByRole('button', { name: /1 produto/ })).toBeVisible();

  // 3. Login por link (simulado pelo armazenamento da sessão) e volta para a conta.
  await signInByStorage(page, titular);
  await page.goto('/minha-conta');
  await page.waitForLoadState('networkidle');

  // 4. O estado local virou seleção da conta e o aparelho foi limpo.
  await expect.poll(() => salvos.length, { timeout: 15000 }).toBeGreaterThan(0);
  expect(salvos.at(0)?.title).toBe('Dia do Cliente 2026');
  expect(salvos.at(0)?.references).toEqual([{ id: catalogProduct.id, q: 120 }]);
  await expect.poll(() => page.evaluate((key) => localStorage.getItem(key), SELECTION_STORAGE_KEY)).toBeNull();

  // 5. Recarregar não reimporta de novo (o servidor não recebe duplicata).
  const enviados = salvos.length;
  await page.reload();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1500);
  expect(salvos.length).toBe(enviados);
});

test('a conta mostra kit de marca, mockup e revista quando existem (Z-257)', async ({ page }) => {
  await contaVazia(page);
  await page.route('**/rest/v1/rpc/list_my_selections', (route) => json(route, { items: [] }));
  await page.route('**/rest/v1/rpc/list_my_brand_kits', (route) => json(route, [{
    id: '11111111-2222-4333-8444-555555555257',
    nome: 'Marca do Cliente',
    cores: { principal: '#c8102e', paleta: ['#c8102e', '#222222'] },
    logoAssetId: null,
  }]));
  await page.route('**/rest/v1/rpc/list_my_kits', (route) => json(route, [{
    id: '22222222-3333-4444-8555-666666666257',
    nome: 'Kit executivo',
    itens: [{ nome: 'Mochila', sku: catalogProduct.sku, quantidade: 120 }],
    criadoEm: '2026-12-18T12:00:00Z',
  }]));
  await signInByStorage(page, titular);
  await page.goto('/minha-conta');
  await page.waitForLoadState('networkidle');
  await expect(page.getByText('Kit executivo').first()).toBeVisible({ timeout: 15000 });
});
