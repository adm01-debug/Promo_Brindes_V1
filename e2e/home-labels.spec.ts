import { expect, test } from '@playwright/test';

test('cada sugestão da home busca o termo que o próprio rótulo promete (N-071)', async ({ page }) => {
  await page.goto('/');
  const sugestoes = page.getByRole('navigation', { name: 'Sugestões de busca' });
  const esperado: Array<[string, string]> = [
    ['Camisetas', 'camiseta'],
    ['Carregadores', 'carregador'],
    ['Reciclados', 'reciclado'],
  ];
  for (const [rotulo, termo] of esperado) {
    const link = sugestoes.getByRole('link', { name: rotulo, exact: true });
    const href = await link.getAttribute('href');
    expect(href).toBe(`/catalogo?q=${termo}`);
  }
  await sugestoes.getByRole('link', { name: 'Carregadores', exact: true }).click();
  // O catálogo devolve no título o termo que foi clicado.
  await expect(page.getByRole('heading', { name: 'Resultados para “carregador”' })).toBeVisible();
});

test('o botão principal da home diz que abre o catálogo, sem se confundir com a seleção (N-072)', async ({ page }) => {
  await page.goto('/');
  const cta = page.getByRole('link', { name: 'Explorar o catálogo' });
  await expect(cta).toHaveAttribute('href', '/catalogo');
  // "Minha seleção" é o nome do carrinho no cabeçalho; nenhum CTA da home usa esse nome.
  await expect(page.locator('header').getByText('Minha seleção')).toHaveCount(1);
});
