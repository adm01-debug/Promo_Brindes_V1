import { expect, test } from '@playwright/test';

// Bloco 5 do plano de 190 etapas (bytes): E-113. Cada rota carregada sob
// demanda traz o proprio CSS no chunk dela, em vez de receber a folha unica
// de toda a aplicacao. A home nao pode mais baixar o estilo de back-office,
// orcamento, ficha de produto e das demais rotas.
const pageCss = [
  { path: '/sobre', file: /\/assets\/AboutPage-[\w-]+\.css$/ },
  { path: '/catalogos', file: /\/assets\/CatalogsPage-[\w-]+\.css$/ },
];

test('cada rota sob demanda baixa apenas o proprio CSS (E-113)', async ({ page }) => {
  const requested = new Set<string>();
  page.on('request', (request) => {
    if (request.resourceType() === 'stylesheet' || request.url().endsWith('.css')) requested.add(new URL(request.url()).pathname);
  });

  await page.goto('/');
  await expect(page.locator('body')).toBeVisible();
  await page.waitForLoadState('networkidle');

  for (const other of pageCss) {
    expect([...requested], `a home nao pode baixar o CSS de ${other.path}`).not.toEqual(
      expect.arrayContaining([expect.stringMatching(other.file)]),
    );
  }

  for (const entry of pageCss) {
    requested.clear();
    await page.goto(entry.path);
    await expect(page.locator('body')).toBeVisible();
    await page.waitForLoadState('networkidle');
    expect([...requested], `${entry.path} deve trazer o proprio CSS`).toEqual(
      expect.arrayContaining([expect.stringMatching(entry.file)]),
    );
  }
});
