import { expect, test } from '@playwright/test';

test('atalhos do catálogo levam o foco aos filtros e aos resultados (N-066)', async ({ page }) => {
  await page.goto('/catalogo');
  const filtros = page.getByRole('link', { name: 'Pular para os filtros' });
  const resultados = page.getByRole('link', { name: 'Pular para os resultados' });
  // Visíveis só no foco, para não disputarem espaço com a busca.
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await filtros.focus();
  await expect(filtros).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#catalog-filters$/);
  // No celular as colunas empilham: em vez da caixa inteira, o topo do bloco precisa entrar na tela.
  await expect.poll(() => page.evaluate(() => Math.round(document.getElementById('catalog-filters')!.getBoundingClientRect().top))).toBeLessThan(200);

  await resultados.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#catalog-results$/);
  await expect.poll(() => page.evaluate(() => Math.round(document.getElementById('catalog-results')!.getBoundingClientRect().top))).toBeLessThan(200);
});
