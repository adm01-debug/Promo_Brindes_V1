import { expect, test } from '@playwright/test';
import { catalogProduct, mockCatalog } from './helpers/customerAccount';

// Z-091: o quiz não repete pergunta no fim e as respostas viram filtro na
// consulta do catálogo — não só texto na tela. O último teste cobre o
// "mínimo até a minha quantidade" (escala respondida -> min_quantity.lte).
test.describe('quiz de campanha no celular (Z-091)', () => {
  test('percorre as seis telas e leva ao catálogo com as três saídas no resultado', async ({ page }) => {
    await mockCatalog(page, [catalogProduct]);
    const consultas: string[] = [];
    page.on('request', (request) => {
      if (/\/rest\/v1\/v_(?:site_)?products_public\?/.test(request.url())) consultas.push(decodeURIComponent(request.url()));
    });

    await page.goto('/quiz');
    await expect(page.locator('.quiz-step__progress')).toHaveText('1 de 6');

    for (const etapa of ['2 de 6', '3 de 6', '4 de 6']) {
      await page.getByRole('button', { name: 'Pular esta pergunta' }).click();
      await expect(page.locator('.quiz-step__progress')).toHaveText(etapa);
    }
    await page.getByRole('button', { name: 'Pular esta pergunta' }).click();
    await expect(page.locator('.quiz-step__progress')).toHaveText('5 de 6');
    await page.getByRole('button', { name: 'Sem data' }).click();
    await expect(page.locator('.quiz-step__progress')).toHaveText('6 de 6');
    await page.getByRole('button', { name: /Ver o resultado/ }).click();

    // Resultado: título próprio e as três saídas para seguir.
    await expect(page.locator('#quiz-result-title')).toBeVisible();
    await expect(page.getByRole('button', { name: /Ver produtos para esta campanha/ })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Montar um kit' })).toHaveAttribute('href', '/montar-kit');
    await expect(page.getByRole('link', { name: /Quero caminhos de campanha/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Baixar cartão/ })).toBeVisible();
    // Não há pergunta na tela de resultado.
    await expect(page.locator('.quiz-step__options button')).toHaveCount(0);

    await page.getByRole('button', { name: /Ver produtos para esta campanha/ }).click();
    await expect(page).toHaveURL(/\/catalogo/);
    await expect.poll(() => consultas.length).toBeGreaterThan(0);
  });

  test('a escala respondida limita o catálogo pela quantidade mínima', async ({ page }) => {
    await mockCatalog(page, [catalogProduct]);
    const consultas: string[] = [];
    page.on('request', (request) => {
      if (/\/rest\/v1\/v_(?:site_)?products_public\?/.test(request.url())) consultas.push(decodeURIComponent(request.url()));
    });

    await page.goto('/quiz');
    await page.locator('.quiz-step__options button', { hasText: 'Onboarding' }).click();
    await expect(page.locator('.quiz-step__progress')).toHaveText('2 de 6');
    await page.getByRole('button', { name: 'Pular esta pergunta' }).click();
    // Escala pequena: nenhuma peça com mínimo acima de 50 pode aparecer.
    await page.locator('.quiz-step__options button', { hasText: 'Até 50' }).click();
    await expect(page.locator('.quiz-step__progress')).toHaveText('4 de 6');
    await page.getByRole('button', { name: 'Pular esta pergunta' }).click();
    await expect(page.locator('.quiz-step__progress')).toHaveText('5 de 6');
    await page.getByRole('button', { name: 'Sem data' }).click();
    await page.getByRole('button', { name: /Ver o resultado/ }).click();
    await page.getByRole('button', { name: /Ver produtos para esta campanha/ }).click();

    await expect(page).toHaveURL(/momento=onboarding/);
    await expect(page).toHaveURL(/escala=ate-50/);
    await expect.poll(() => consultas.some((url) => /min_quantity\.lte\.50/.test(url))).toBe(true);
  });

  // A area de transferencia so e liberada pelo Playwright no Chromium.
  test('copia o link do resultado e mostra o caminho para abrir (Z-099)', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'clipboard do Playwright so abre no Chromium');
    await mockCatalog(page, [catalogProduct]);
    await page.route('**/api/shared-selections', (route) => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ token: '11111111-2222-4333-8444-555555555555', managementToken: '66666666-7777-4888-8999-aaaaaaaaaaaa', expiresAt: '2027-01-31T00:00:00.000Z' }),
    }));
    // Z-094: o link do resultado sai por /api/campaign-token, que o dev server
    // do e2e nao serve; o mock devolve o mesmo formato da rota de producao.
    await page.route('**/api/campaign-token', (route) => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ token: 'tok-e2e-120' }),
    }));
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);

    await page.goto('/quiz');
    for (let passo = 0; passo < 5; passo += 1) await page.getByRole('button', { name: 'Pular esta pergunta' }).click();
    await page.getByRole('button', { name: /Ver o resultado/ }).click();

    // Z-094: o cartao sai mesmo antes do link existir e nao depende da selecao.
    await expect(page.getByRole('button', { name: 'Baixar cartão' })).toBeVisible();
    await page.getByRole('button', { name: 'Copiar link' }).click();
    // A confirmacao vem depois do token e da area de transferencia; o `poll`
    // espera o botao virar "Link copiado" sem depender do ciclo de rede.
    await expect.poll(() => page.getByRole('button', { name: 'Link copiado' }).count()).toBe(1);
    console.log('DBG links=' + JSON.stringify(await page.locator('a').allInnerTexts()) + ' status=' + JSON.stringify(await page.locator('[role=status]').allTextContents()) + ' html=' + (await page.locator('section.quiz-share, .quiz-share').last().innerHTML()).slice(0, 600));
    // O que foi para a área de transferência leva a origem do quiz (compartilhamento medido).
    const copiado = await page.evaluate(() => navigator.clipboard.readText());
    expect(copiado).toContain('campanha/tok-e2e-120');
    expect(copiado).toContain('o=quiz');
  });
});
