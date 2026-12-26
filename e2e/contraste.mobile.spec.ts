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

test.describe('feed no modo escuro', () => {
  test.use({ colorScheme: 'dark', reducedMotion: 'reduce' });

  test('botões, barra inferior e chip da jornada continuam legíveis', async ({ page }) => {
    await mockCatalog(page, PRODUTOS);
    await page.goto('/feed');
    const posicao = page.locator('.feed__status');
    await expect(posicao).toHaveText(/Item 1 de \d+/);
    const total = Number(/de (\d+)/.exec((await posicao.textContent()) || '')?.[1] || 0);

    const falhas = new Set<string>();
    const vistos = new Set<string>();
    for (let item = 1; item <= total; item += 1) {
      await expect(posicao).toHaveText(new RegExp(`Item ${item} de`));
      const atual = `.feed__item[aria-label^="Item ${item} de "]`;
      // Só o que tem botão global ou texto herdado do tema; a foto do item fica fora.
      for (const falha of await semContraste(page, '.feed-bar', `${atual} .button, ${atual} .feed-card__body`)) {
        falhas.add(falha.replace(/Item \d+ de \d+/, 'Item'));
      }
      for (const variante of ['button--outline', 'button--tertiary']) {
        if (await page.locator(`${atual} .${variante}`).count()) vistos.add(variante);
      }
      await page.getByRole('group', { name: 'Feed de brindes' }).focus();
      await page.keyboard.press('ArrowDown');
    }
    expect([...falhas]).toEqual([]);
    // O percurso tem de ter passado pelos dois botões que mais sumiam.
    expect(vistos).toContain('button--outline');
    expect(vistos).toContain('button--tertiary');

    // Volta ao começo (o feed guarda a posição): a resposta da pergunta, no
    // item 1, faz o chip aparecer no topo.
    await page.evaluate(() => { window.sessionStorage.clear(); window.localStorage.clear(); });
    await page.reload();
    await expect(posicao).toHaveText(/Item 1 de \d+/);
    await page.locator('.feed__item[aria-label^="Item 1 de "] .feed-card__options button').first().click();
    await expect(page.locator('.feed-journey-chip')).toBeVisible();
    expect(await semContraste(page, '.feed-journey-chip')).toEqual([]);
  });
});

test.describe('feed com o catálogo fora do ar', () => {
  for (const [nome, viewport] of [['retrato', { width: 390, height: 844 }], ['paisagem', { width: 844, height: 390 }]] as const) {
    test(`as ações laterais não cobrem o texto em ${nome}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await mockCatalog(page, PRODUTOS);
      await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, (route) => route.abort());
      await page.goto('/feed');
      await expect(page.locator('.feed-offline__item').first()).toBeVisible({ timeout: 20_000 });

      const cobertos = await page.evaluate(() => [...document.querySelectorAll('.feed-offline__item')].flatMap((item) => {
        const acoes = [...item.querySelectorAll('.feed-actions__action')].map((no) => no.getBoundingClientRect());
        return [...item.querySelectorAll('.feed-card__eyebrow, .feed-card__title, .feed-card__summary, .button')].filter((no) => {
          const trecho = document.createRange();
          trecho.selectNodeContents(no);
          const caixas = no.matches('.button') ? [no.getBoundingClientRect()] : [...trecho.getClientRects()];
          return caixas.some((a) => acoes.some((b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top));
        }).map((no) => (no.textContent || '').trim().slice(0, 40));
      }));
      expect(cobertos).toEqual([]);
    });
  }
});
