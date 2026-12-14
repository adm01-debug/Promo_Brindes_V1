import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from './support/axe';
import { catalogProduct, mockCatalog, type CatalogProduct } from './helpers/customerAccount';

// Z-119: acessibilidade e movimento reduzido no modo escolha. Roda so no perfil
// mobile-chromium, como os outros specs da experiência de celular.
const A11Y_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const deck: CatalogProduct[] = Array.from({ length: 8 }, (_, index) => ({
  ...catalogProduct,
  id: `c74ae6e5-b462-4c9e-8108-663f7fd2${String(index).padStart(4, '0')}`,
  name: `Brinde da rodada ${index + 1}`,
  sku: `AR-${String(index + 1).padStart(2, '0')}`,
  slug: `brinde-da-rodada-${index + 1}`,
}));

async function abrirEscolha(page: Page) {
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {
      /* modo privado sem storage */
    }
  });
  await mockCatalog(page, deck);
  await page.goto('/escolher');
  await expect(page.getByRole('heading', { name: /Escolha no olho/ })).toBeVisible();
}

async function semViolacoesGraves(page: Page, onde: string) {
  const resultado = await new AxeBuilder({ page }).withTags(A11Y_TAGS).analyze();
  const graves = resultado.violations
    .filter((item) => item.impact === 'serious' || item.impact === 'critical')
    .map((item) => `${item.id} (${item.impact}): ${item.nodes.map((node) => node.target.join(' ')).join(' | ')}`);
  expect(graves, `Violacoes serias em ${onde}`).toEqual([]);
}

test.describe('acessibilidade do modo escolha', () => {
  test('a pilha de cartas e o resultado não tem violação séria', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'o swipe e a experiência de celular');
    await abrirEscolha(page);
    await semViolacoesGraves(page, '/escolher');

    const acoes = page.getByRole('group', { name: 'Ações da carta' });
    for (let passo = 0; passo < 8; passo += 1) {
      await acoes.getByRole('button', { name: passo % 2 === 0 ? 'Guardar' : 'Descartar' }).click();
    }
    await expect(page.getByRole('heading', { name: '4 itens na seleção' })).toBeVisible();
    await semViolacoesGraves(page, 'resultado do /escolher');
  });

  test('com movimento reduzido a carta não desliza e o foco fica na pilha', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'o swipe e a experiência de celular');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await abrirEscolha(page);

    await expect(page.locator('.swipe-pile')).toHaveClass(/is-static/);
    await expect(page.locator('.swipe-card--top')).toHaveCSS('transform', 'none');

    const pilha = page.getByRole('region', { name: 'Pilha de cartas' });
    await pilha.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.swipe-stage__status')).toHaveText(/salvo na seleção/);
    const focado = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? 
document.activeElement?.tagName ?? '');
    expect(focado).toContain('Pilha de cartas');
  });
});
