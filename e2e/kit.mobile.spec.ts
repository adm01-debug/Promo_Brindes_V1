import { expect, test, type Page } from '@playwright/test';
import { SELECTION_STORAGE_KEY, catalogProduct, mockCatalog } from './helpers/customerAccount';

// Z-182: o fluxo do kit inteiro no celular — modelo, itens, caixa, recado,
// abertura e link compartilhado — sem tocar no banco e sem depender de conta.

const bottle = { ...catalogProduct, id: 'b74ae6e5-b462-4c9e-8108-663f7fd11e71', slug: 'garrafa-termica', sku: 'GA-10', name: 'Garrafa térmica', min_quantity: 60 };
const notebook = { ...catalogProduct, id: 'c74ae6e5-b462-4c9e-8108-663f7fd11e72', slug: 'caderno-capa-dura', sku: 'CA-20', name: 'Caderno capa dura', min_quantity: 30 };
const mug = { ...catalogProduct, id: 'd74ae6e5-b462-4c9e-8108-663f7fd11e73', slug: 'caneca-esmaltada', sku: 'CN-30', name: 'Caneca esmaltada', min_quantity: 30 };
const kitProducts = [catalogProduct, bottle, notebook, mug];
const recado = 'Bom trabalho!';

/** O link legado v2 leva as referencias publicas em base64url; o recado vai em `km`. */
function tokenDoLink(items: Record<string, unknown>[]): string {
  return Buffer.from(JSON.stringify({ v: 2, i: items }), 'utf8').toString('base64url');
}

async function abrirSelecaoCompartilhada(page: Page, items: Record<string, unknown>[]) {
  await mockCatalog(page, kitProducts);
  await page.goto(`/selecoes/compartilhada?s=${tokenDoLink(items)}`);
  await expect(page.locator('.box-opening').first()).toBeVisible();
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

test('dois kits no mesmo link abrem duas caixas, cada uma com os seus itens e recado', async ({ page }) => {
  const boasVindas = '7a7a7a7a-7a7a-4a7a-8a7a-7a7a7a7a7a7a';
  const evento = '8b8b8b8b-8b8b-4b8b-8b8b-8b8b8b8b8b8b';
  await abrirSelecaoCompartilhada(page, [
    { id: catalogProduct.id, q: 100, k: boasVindas, kn: 'Kit boas-vindas', kq: 100, ku: 1, km: recado },
    { id: bottle.id, q: 100, k: boasVindas, kn: 'Kit boas-vindas', kq: 100, ku: 1, km: recado },
    { id: notebook.id, q: 60, k: evento, kn: 'Kit evento', kq: 60, ku: 1, km: 'Bom evento!' },
    { id: mug.id, q: 60, k: evento, kn: 'Kit evento', kq: 60, ku: 1, km: 'Bom evento!' },
  ]);

  await expect(page.locator('.box-opening__lid')).toHaveText(['Kit boas-vindas', 'Kit evento']);
  await expect(page.locator('.box-opening__message')).toHaveText([recado, 'Bom evento!']);
  const caixaDoEvento = page.locator('.box-opening').nth(1);
  await expect(caixaDoEvento.locator('.box-opening__item')).toHaveText([/Caderno capa dura/, /Caneca esmaltada/]);
});

const grupoDaCaixa = '7a7a7a7a-7a7a-4a7a-8a7a-7a7a7a7a7a7a';
const caixaComDoisItens = [
  { id: catalogProduct.id, q: 100, k: grupoDaCaixa, kn: 'Kit Cultura', kq: 100, ku: 1 },
  { id: bottle.id, q: 100, k: grupoDaCaixa, kn: 'Kit Cultura', kq: 100, ku: 1 },
];

test('ao fim da abertura o nome do kit volta a ficar em pé, legível', async ({ page }) => {
  await abrirSelecaoCompartilhada(page, caixaComDoisItens);
  const tampa = page.locator('.box-opening__lid');
  // A tampa abre (ganha transform) e, no fim, volta ao estado do CSS.
  await expect.poll(() => tampa.evaluate((node) => node.style.transform)).toContain('rotateX');
  await expect.poll(() => tampa.evaluate((node) => getComputedStyle(node).transform), { timeout: 10_000 }).toBe('none');
});

test('tocar na caixa no meio da abertura não esconde os itens', async ({ page }) => {
  await abrirSelecaoCompartilhada(page, caixaComDoisItens);
  const tampa = page.locator('.box-opening__lid');
  await expect.poll(() => tampa.evaluate((node) => node.style.transform)).toContain('rotateX');
  await page.locator('.box-opening__box').click();
  await expect(page.locator('.box-opening__hint')).toHaveText('Caixa aberta');
  for (const item of await page.locator('.box-opening__item').all()) await expect(item).toHaveCSS('opacity', '1');
  await expect(tampa).toHaveCSS('transform', 'none');
});
