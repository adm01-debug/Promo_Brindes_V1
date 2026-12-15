import { expect, test, type Page } from '@playwright/test';
import { SELECTION_STORAGE_KEY, catalogProduct, mockCatalog } from './helpers/customerAccount';

// Z-182: o fluxo do kit inteiro no celular — modelo, itens, caixa, recado,
// abertura e link compartilhado — sem tocar no banco e sem depender de conta.

const bottle = { ...catalogProduct, id: 'b74ae6e5-b462-4c9e-8108-663f7fd11e71', slug: 'garrafa-termica', sku: 'GA-10', name: 'Garrafa térmica', min_quantity: 60 };
const notebook = { ...catalogProduct, id: 'c74ae6e5-b462-4c9e-8108-663f7fd11e72', slug: 'caderno-capa-dura', sku: 'CA-20', name: 'Caderno capa dura', min_quantity: 30 };
const kitProducts = [catalogProduct, bottle, notebook];
const recado = 'Bom trabalho!';

/** O link legado v2 leva as referencias publicas em base64url; o recado vai em `km`. */
function tokenDoLink(items: Record<string, unknown>[]): string {
  return Buffer.from(JSON.stringify({ v: 2, i: items }), 'utf8').toString('base64url');
}

async function abrirSelecaoCompartilhada(page: Page, items: Record<string, unknown>[]) {
  await mockCatalog(page, kitProducts);
  await page.goto(`/selecoes/compartilhada?s=${tokenDoLink(items)}`);
  await expect(page.locator('.box-opening')).toBeVisible();
}

test('monta o kit, escolhe a caixa e escreve o recado que vai para o briefing (Z-174)', async ({ page }) => {
  await mockCatalog(page, kitProducts);

  await page.goto('/montar-kit');
  await page.getByRole('button', { name: /2 a 4 itens Composição flexível/ }).click();
  await page.locator('.kit-product-grid > button').filter({ hasText: catalogProduct.name }).click();
  await page.locator('.kit-product-grid > button').filter({ hasText: bottle.name }).click();
  await page.getByLabel('Nome da composição').fill('Kit boas-vindas');
  await page.locator('.kit-builder__box select').selectOption('padrao');
  await page.locator('.kit-builder__message textarea').fill(recado);
  await expect(page.locator('.kit-builder__message small')).toHaveText('13/140');

  await page.getByRole('button', { name: /Levar para o briefing/ }).click();
  await expect(page).toHaveURL(/\/orcamento/);

  const guardado = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '{"items":[]}').items as Array<Record<string, unknown>>, SELECTION_STORAGE_KEY);
  expect(guardado).toHaveLength(2);
  expect(guardado.map((item) => [item.kitName, item.kitBoxName, item.kitMessage])).toEqual([
    ['Kit boas-vindas', 'Caixa padrão', recado],
    ['Kit boas-vindas', 'Caixa padrão', recado],
  ]);
});

test('o link compartilhado abre a caixa com nome, itens e recado da tampa (Z-176, Z-182)', async ({ page }) => {
  const grupo = '7a7a7a7a-7a7a-4a7a-8a7a-7a7a7a7a7a7a';
  await abrirSelecaoCompartilhada(page, [
    { id: catalogProduct.id, q: 200, k: grupo, kn: 'Kit Cultura', kq: 100, ku: 2, km: recado },
    { id: bottle.id, q: 100, k: grupo, kn: 'Kit Cultura', kq: 100, ku: 1, km: recado },
  ]);

  await expect(page.locator('.box-opening__lid')).toHaveText('Kit Cultura');
  await expect(page.locator('.box-opening__hint')).toHaveText('Toque para abrir a caixa');
  await expect(page.locator('.box-opening__item')).toHaveCount(2);
  await expect(page.locator('.box-opening__item').first()).toContainText(catalogProduct.name);
  await expect(page.locator('.box-opening__item').first()).toContainText('200 un.');
  await expect(page.locator('.box-opening__message')).toHaveText(recado);

  await page.locator('.box-opening__box').click();
  await expect(page.locator('.box-opening__hint')).toHaveText('Caixa aberta');
  await expect(page.getByRole('button', { name: /Duplicar e ajustar/ })).toBeEnabled();
});

test('link com kit sem recado abre a caixa sem inventar mensagem (Z-174, Z-182)', async ({ page }) => {
  const grupo = '7a7a7a7a-7a7a-4a7a-8a7a-7a7a7a7a7a7a';
  await abrirSelecaoCompartilhada(page, [
    { id: catalogProduct.id, q: 200, k: grupo, kn: 'Kit Cultura', kq: 100, ku: 2 },
    { id: bottle.id, q: 100, k: grupo, kn: 'Kit Cultura', kq: 100, ku: 1 },
  ]);

  await expect(page.locator('.box-opening__lid')).toHaveText('Kit Cultura');
  await expect(page.locator('.box-opening__message')).toHaveCount(0);
});
