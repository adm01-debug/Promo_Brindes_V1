import { expect, test } from '@playwright/test';

test('o painel de filtros usa o mesmo título e a mesma ação de reinício (N-070)', async ({ page }) => {
  await page.goto('/catalogo');
  await expect(page.getByText('Filtros', { exact: true }).first()).toBeAttached();

  // Acima de 1268px o painel é a coluna lateral; abaixo, a gaveta "Superfiltro".
  // N-126: `aside` não aceita `role="group"`; o painel expõe role="region" com nome.
  const painel = page.getByRole('region', { name: 'Filtros do catálogo' });
  if (await page.getByRole('button', { name: /^Filtros/ }).isVisible()) {
    await page.getByRole('button', { name: /^Filtros/ }).click();
  }
  const visivel = (await painel.isVisible()) ? painel : page.getByRole('dialog', { name: 'Filtros' });
  await expect(visivel).toBeVisible();

  // Sem filtro aplicado não há reinício a oferecer.
  await expect(page.getByRole('button', { name: 'Limpar filtros' })).toHaveCount(0);
  // Cor é um filtro de um clique que conta em activeFilterCount. Em paralelo o
  // navegador pode ainda estar buscando a primeira página, que remonta o painel.
  const corPreto = visivel.getByRole('button', { name: 'Cor Preto' });
  await expect(corPreto).toBeVisible();
  await corPreto.click();

  // A mesma ação aparece com o mesmo nome no painel lateral, na gaveta e na faixa de aplicados.
  await expect(page.getByRole('button', { name: 'Limpar filtros' })).not.toHaveCount(0);
  await visivel.getByRole('button', { name: 'Limpar filtros' }).first().click();
  await expect(page.getByRole('button', { name: 'Limpar filtros' })).toHaveCount(0);
});
