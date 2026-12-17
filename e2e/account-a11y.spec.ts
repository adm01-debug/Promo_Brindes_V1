import { expect, test } from '@playwright/test';
import AxeBuilder from './support/axe';
import { json, mockCatalog, novoTitular, signInByStorage } from './helpers/customerAccount';

/**
 * Z-258: acessibilidade da área do cliente e do fluxo de mockup.
 *
 * O Supabase é interceptado (como em `account-journeys.spec.ts`): os RPCs das
 * seções novas devolvem lista vazia, para o `axe` medir a tela real da conta e
 * não o estado de erro. Só violação séria ou crítica reprova.
 */
const A11Y_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const titular = novoTitular('a1b2c3d4-0000-4000-8000-00000000a258', 'estudio@empresa.com');

async function violacoesGraves(page: import('@playwright/test').Page, rota: string) {
  const resultado = await new AxeBuilder({ page }).withTags(A11Y_TAGS).analyze();
  return resultado.violations
    .filter((item) => item.impact === 'serious' || item.impact === 'critical')
    .map((item) => `${item.id} (${item.impact}): ${item.nodes.map((node) => node.target.join(' ')).join(' | ')}`);
}

test.beforeEach(async ({ page }) => {
  await mockCatalog(page);
  for (const rpc of [
    'list_my_moments',
    'list_my_kits',
    'list_my_magazines',
    'list_my_mockups',
    'list_my_brand_kits',
    'list_my_selections',
    'get_my_customer_profile',
    'claim_my_quote_requests',
  ]) {
    await page.route(`**/rest/v1/rpc/${rpc}`, (route) => json(route, []));
  }
  await page.route('**/rest/v1/rpc/get_my_quote_requests', (route) => json(route, { items: [], total: 0, page: 1, pageSize: 8 }));
});

test('a area do cliente nao tem violacao seria de acessibilidade', async ({ page }) => {
  await signInByStorage(page, titular);
  await page.goto('/minha-conta');
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('heading', { name: 'Calendário' }).or(page.getByText('O calendário da sua empresa'))).toBeVisible();
  expect(await violacoesGraves(page, '/minha-conta'), 'Violacoes serias em /minha-conta').toEqual([]);
});

test('o ajuste do logo na previa do produto funciona so com teclado', async ({ page }) => {
  await signInByStorage(page, titular);
  await page.goto('/produto/caneca-ceramica-executiva');
  const abrir = page.getByRole('button', { name: /Ver com minha marca/ });
  if (!(await abrir.count())) test.skip(true, 'esta ficha nao declara area de logo');
  await abrir.first().focus();
  await page.keyboard.press('Enter');
  const ajuste = page.getByRole('group', { name: 'Ajustar a posição do logo' });
  await expect(ajuste).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: /Logo em/ }).or(page.getByText(/Use as setas do teclado/))).toBeVisible();
  await ajuste.getByRole('button', { name: 'Mover o logo para a direita' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByText(/Logo em 41/)).toBeVisible();
});
