import { expect, test } from '@playwright/test';

// N-074: a orientação (item de menu ativo, título por rota e trilha) não tinha
// teste nenhum; esta jornada percorre as seções e exige os três sinais.
const secoes: Array<{ destino: string; rotulo: string; titulo: RegExp }> = [
  { destino: '/catalogo', rotulo: 'Radar de produtos', titulo: /Radar|Catálogo|produtos/i },
  { destino: '/catalogos', rotulo: 'Catálogos', titulo: /Catálogos/i },
  { destino: '/datas-comemorativas', rotulo: 'Datas comemorativas', titulo: /Datas/i },
  { destino: '/montar-kit', rotulo: 'Monte seu kit', titulo: /kit/i },
  { destino: '/ideias', rotulo: 'Ideias', titulo: /Ideias/i },
];

test('cada seção marca o próprio item no menu e anuncia o título no caminho (N-074)', async ({ page }) => {
  await page.goto('/');
  const abrirMenuDoCelular = async () => {
    const gatilho = page.getByRole('button', { name: /Abrir menu/i });
    if (await gatilho.isVisible()) await gatilho.click();
  };
  // No celular e no tablet o mesmo menu vira o diálogo "Menu de navegação".
  const menu = page.getByRole('navigation', { name: /Navegação (principal|móvel)/ }).first();
  for (const secao of secoes) {
    await page.goto(secao.destino);
    await abrirMenuDoCelular();
    const item = menu.getByRole('link', { name: secao.rotulo });
    await expect(item).toHaveAttribute('aria-current', 'page');
    // Exatamente um item marcado: dois "página atual" confundem o leitor de tela.
    await expect(menu.locator('[aria-current="page"]')).toHaveCount(1);
    // Título único e por rota, com a marca — é ele que o histórico e a aba mostram.
    await expect(page).toHaveTitle(/Promo Brindes/);
    await expect(page).toHaveTitle(secao.titulo);
  }
});

test('a trilha marca a página atual e devolve ao índice da seção (N-074)', async ({ page }) => {
  await page.goto('/ideias/onboarding');
  const trilha = page.getByRole('navigation', { name: 'Navegação estrutural' }).first();
  await expect(trilha).toBeVisible();
  await expect(trilha.locator('[aria-current="page"]')).toHaveCount(1);
  await expect(trilha.getByRole('link', { name: 'Ideias' })).toHaveAttribute('href', '/ideias');

  // Da seção mais distante, o item marcado no menu leva ao índice.
  await page.goto('/montar-kit');
  const gatilho = page.getByRole('button', { name: /Abrir menu/i });
  if (await gatilho.isVisible()) await gatilho.click();
  await page.getByRole('navigation', { name: /Navegação (principal|móvel)/ }).getByRole('link', { name: 'Ideias', exact: true }).click();
  await expect(page).toHaveURL(/\/ideias$/);
  await expect(page.getByRole('navigation', { name: /Navegação estrutural/ }).first().locator('[aria-current="page"]')).toHaveText('Ideias');
});
