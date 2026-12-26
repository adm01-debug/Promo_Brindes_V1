import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from './support/axe';
import { catalogProduct, mockCatalog } from './helpers/customerAccount';

// Texto invisível ou coberto no quiz e no feed: a regra `color-contrast` do axe
// só nos trechos que ficaram ilegíveis, e a geometria da coluna de ações.
// Catálogo com peças suficientes para o feed trazer também ideia e kit.
const PRODUTOS = Array.from({ length: 12 }, (_, i) => ({
  ...catalogProduct,
  id: `a74ae6e5-b462-4c9e-8108-663f7fd1${String(i + 1).padStart(4, '0')}`,
  name: `${catalogProduct.name} ${i + 1}`,
  sku: `MO-${i + 1}`,
  slug: `mochila-${i + 1}`,
}));

async function semContraste(page: Page, ...seletores: string[]) {
  let axe = new AxeBuilder({ page }).withRules(['color-contrast']);
  for (const seletor of seletores) axe = axe.include(seletor);
  const { violations } = await axe.analyze();
  return violations.flatMap((item) => item.nodes.map((node) => `${node.target.join(' ')} :: ${node.any[0]?.message ?? item.id}`));
}

test.describe('botão principal do quiz', () => {
  for (const [nome, step, done, seletor] of [
    ['prazo', 6, false, '.quiz-step__primary'],
    ['nome', 7, false, '.quiz-step__primary'],
    ['resultado', 7, true, '.quiz-actions__primary'],
  ] as const) {
    test(`é legível na tela de ${nome}`, async ({ page }) => {
      await mockCatalog(page, PRODUTOS);
      await page.addInitScript((estado) => window.localStorage.setItem('promo-brindes:quiz-answers:v1', estado), JSON.stringify({ selection: { moment: 'onboarding' }, step, done }));
      await page.goto('/quiz');
      await expect(page.locator(seletor).first()).toBeVisible();
      expect(await semContraste(page, seletor)).toEqual([]);
    });
  }
});
