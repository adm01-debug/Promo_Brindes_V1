import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from './support/axe';
import { catalogProduct, mockCatalog } from './helpers/customerAccount';

/**
 * Z-295: as rotas que nasceram nos blocos G–K (duelo, tendências, presente e
 * aprovação) nunca passaram pelo `axe`. Cada caso abre o estado que qualquer
 * visitante vê sem conta — o conteúdo ou a tela de link expirado — e reprova
 * só em violação séria ou crítica, como as outras specs de acessibilidade.
 */
const A11Y_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function semViolacoesGraves(page: Page, onde: string) {
  const resultado = await new AxeBuilder({ page }).withTags(A11Y_TAGS).analyze();
  const graves = resultado.violations
    .filter((item) => item.impact === 'serious' || item.impact === 'critical')
    .map((item) => `${item.id} (${item.impact}): ${item.nodes.map((node) => node.target.join(' ')).join(' | ')}`);
  expect(graves, `Violacoes serias em ${onde}`).toEqual([]);
}

test.describe('acessibilidade das rotas novas (Z-295)', () => {
  test('tendencias nao tem violacao seria', async ({ page }) => {
    await mockCatalog(page);
    await page.goto('/tendencias');
    await expect(page.locator('main')).toBeVisible();
    await semViolacoesGraves(page, '/tendencias');
  });

  test('a tela de link expirado da aprovacao nao tem violacao seria', async ({ page }) => {
    await mockCatalog(page);
    await page.route('**/api/shared-selections', (route) => route.fulfill({
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'shared_selection_not_found', message: 'Esta seleção não existe mais.' }),
    }));
    await page.goto('/aprovar/00000000-0000-4000-8000-000000000295');
    await expect(page.getByRole('heading', { name: /não está mais disponível/ })).toBeVisible();
    await semViolacoesGraves(page, '/aprovar (link expirado)');
  });

  test('a tela de QR expirado do presente nao tem violacao seria', async ({ page }) => {
    await mockCatalog(page);
    await page.route('**/api/present-page**', (route) => route.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
    await page.goto('/presente/00000000-0000-4000-8000-000000000296');
    await expect(page.getByRole('heading', { name: /não abre mais um presente/i })).toBeVisible();
    await semViolacoesGraves(page, '/presente (QR expirado)');
  });

  test('o catalogo com a bandeja de comparacao aberta nao tem violacao seria', async ({ page }) => {
    const par = [
      { ...catalogProduct, id: 'aaaaaaaa-1111-4111-8111-111111111295', name: 'Squeeze Inox', sku: '05045', slug: 'squeeze-inox' },
      { ...catalogProduct, id: 'bbbbbbbb-2222-4222-8222-222222222295', name: 'Caneca Cerâmica', sku: '00708P', slug: 'caneca-ceramica' },
    ];
    await mockCatalog(page, par);
    await page.goto('/catalogo');
    await page.evaluate((itens) => {
      const chave = 'promo-brindes:catalog-comparison:v1';
      window.localStorage.setItem(chave, JSON.stringify(itens));
      window.sessionStorage.setItem(chave, JSON.stringify({ version: 2, productIds: itens.map((item) => item.id), snapshots: itens }));
    }, par.map((item) => ({ ...item, imageUrl: catalogProduct.primary_image_url, images: [], categoryId: null, mainCategoryId: null, brand: null, minQuantity: 50, isNew: false, isFeatured: false, isBestseller: false, isKit: false, allowsPersonalization: true, hasCommercialPackaging: false, engravingType: null, engravingDescription: null, packagingInfo: null, leadTimeDays: null, colors: [], materials: [], dimensions: {} })));
    await page.goto(`/catalogo?comparar=${par.map((item) => item.id).join(',')}`);
    await expect(page.locator('.compare-tray__item')).toHaveCount(par.length);
    await semViolacoesGraves(page, '/catalogo com a bandeja de comparação');
  });
  test('a revista com link desconhecido nao tem violacao seria', async ({ page }) => {
    await mockCatalog(page);
    await page.route('**/api/site-page**', (route) => route.fulfill({
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'magazine_not_found' }),
    }));
    await page.goto('/revista/00000000-0000-4000-8000-000000000297');
    await expect(page.locator('main')).toBeVisible();
    await semViolacoesGraves(page, '/revista (link desconhecido)');
  });

  test('a tela de aprovacao pronta nao tem violacao seria', async ({ page }) => {
    await mockCatalog(page);
    await page.route('**/api/shared-selections', (route) => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ items: [{ id: catalogProduct.id, q: 50 }], expiresAt: '2027-01-01T12:00:00.000Z' }),
    }));
    await page.goto('/aprovar/00000000-0000-4000-8000-000000000298');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await semViolacoesGraves(page, '/aprovar (seleção pronta)');
  });

  // Z-231: a conversa (contato) e as datas comemorativas fechavam o bloco G-H sem passar pelo `axe`.
  test('a pagina de contato nao tem violacao seria', async ({ page }) => {
    await mockCatalog(page);
    await page.goto('/contato');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await semViolacoesGraves(page, '/contato');
  });

  test('as datas comemorativas nao tem violacao seria', async ({ page }) => {
    await mockCatalog(page);
    await page.goto('/datas-comemorativas');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await semViolacoesGraves(page, '/datas-comemorativas');
  });

  test('o duelo abre com par na URL e nao tem violacao seria', async ({ page }) => {
    await mockCatalog(page);
    await page.goto('/duelo');
    await expect(page.locator('main')).toBeVisible();
    await semViolacoesGraves(page, '/duelo');
  });
});
