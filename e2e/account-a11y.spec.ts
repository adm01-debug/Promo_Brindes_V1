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

async function violacoesGraves(page: import('@playwright/test').Page) {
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
  expect(await violacoesGraves(page), 'Violacoes serias em /minha-conta').toEqual([]);
});

test('o ajuste do logo na previa do produto funciona so com teclado', async ({ page }) => {
  await signInByStorage(page, titular);
  // O mock do catalogo entrega a mochila de `catalogProduct`; sem `areaLogo` na
  // ficha a previa usa a area de peito (Z-244), entao o botao nunca some.
  await mockCatalog(page);
  // O placeholder de produto é SVG e o canvas não aceita SVG desenhado: serve
  // um PNG 2x2 real para a composição ter foto.
  const fotoPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR4nGM4IaCHFTEMLQkAvr9BgQuV42AAAAAASUVORK5CYII=', 'base64');
  await page.route('**/images/product-placeholder.svg', (route) => route.fulfill({ contentType: 'image/png', body: fotoPng }));
  // Rascunho de marca neste aparelho: 2x2 PNG vermelho, o mesmo caminho que a
  // pessoa sem conta usa na página de marca.
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR4nGM4IaCHFTEMLQkAvr9BgQuV42AAAAAASUVORK5CYII=';
  await page.addInitScript((logo) => {
    // localStore guarda em envelope `{ v, e }` (valor + expiração).
    window.localStorage.setItem('pb:brand-kit-draft', JSON.stringify({ e: Date.now() + 86400000, v: JSON.stringify({
      name: 'Marca do teste',
      logoDataUrl: logo,
      logoWidth: 2,
      logoHeight: 2,
      backgroundRemoved: false,
      palette: [{ hex: '#c8102e' }],
      primary: { hex: '#c8102e' },
      secondary: null,
      rightsDeclared: true,
      savedAt: new Date().toISOString(),
    }) }));
  }, png);
  await page.goto('/produto/mochila-executiva-sustentavel');
  const abrir = page.getByRole('button', { name: /Ver com minha marca/ });
  await expect(abrir.first()).toBeVisible({ timeout: 15000 });
  await abrir.first().focus();
  await page.keyboard.press('Enter');
  const ajuste = page.getByRole('group', { name: 'Ajustar a posição do logo' });
  await expect(ajuste).toBeVisible({ timeout: 15000 });
  await expect(page.getByText(/Use as setas do teclado/)).toBeVisible();
  await ajuste.getByRole('button', { name: 'Mover o logo para a direita' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('status').filter({ hasText: 'Logo em 31.0% da largura' })).toBeVisible();
});
