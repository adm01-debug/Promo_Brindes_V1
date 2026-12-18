import { expect, test } from '@playwright/test';
import { catalogProduct, mockCatalog } from './helpers/customerAccount';

// Z-091: o quiz não repete pergunta no fim e as respostas viram filtro na
// consulta do catálogo — não só texto na tela. O último teste cobre o
// "mínimo até a minha quantidade" (escala respondida -> min_quantity.lte).
test.describe('quiz de campanha no celular (Z-091)', () => {
  test('percorre as oito telas e leva ao catálogo com as três saídas no resultado', async ({ page }) => {
    await mockCatalog(page, [catalogProduct]);
    const consultas: string[] = [];
    page.on('request', (request) => {
      if (/\/rest\/v1\/v_(?:site_)?products_public\?/.test(request.url())) consultas.push(decodeURIComponent(request.url()));
    });

    await page.goto('/quiz');
    await expect(page.locator('.quiz-step__progress')).toHaveText('1 de 8');

    // Z-102: 1 público, 2 momento; Z-087: 5 quantidade, 6 verba; Z-088: 7 prazo, 8 nome.
    for (const etapa of ['2 de 8', '3 de 8', '4 de 8', '5 de 8', '6 de 8']) {
      await page.getByRole('button', { name: 'Pular esta pergunta' }).click();
      await expect(page.locator('.quiz-step__progress')).toHaveText(etapa);
    }
    await page.getByRole('button', { name: 'Sem data' }).click();
    await expect(page.locator('.quiz-step__progress')).toHaveText('7 de 8');
    await page.getByRole('button', { name: 'Pular esta pergunta' }).click();
    await expect(page.locator('.quiz-step__progress')).toHaveText('8 de 8');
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
    // Z-102: a 1ª pergunta é o público (a mesma do feed); a 2ª é o momento.
    await page.getByRole('button', { name: 'Pular esta pergunta' }).click();
    await page.locator('.quiz-step__options button', { hasText: 'Onboarding' }).click();
    await expect(page.locator('.quiz-step__progress')).toHaveText('3 de 8');
    // Escala pequena: nenhuma peça com mínimo acima de 50 pode aparecer.
    await page.locator('.quiz-step__options button', { hasText: 'Até 50' }).click();
    await expect(page.locator('.quiz-step__progress')).toHaveText('4 de 8');
    for (const etapa of ['5 de 8', '6 de 8', '7 de 8']) {
      await page.getByRole('button', { name: 'Pular esta pergunta' }).click();
      await expect(page.locator('.quiz-step__progress')).toHaveText(etapa);
    }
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
    for (let passo = 0; passo < 7; passo += 1) await page.getByRole('button', { name: 'Pular esta pergunta' }).click();
    await page.getByRole('button', { name: /Ver o resultado/ }).click();

    // Z-094: o cartao sai mesmo antes do link existir e nao depende da selecao.
    await expect(page.getByRole('button', { name: 'Baixar cartão' })).toBeVisible();
    await page.getByRole('button', { name: 'Copiar link' }).click();
    // A confirmacao vem depois do token e da area de transferencia; o `poll`
    // espera o botao virar "Link copiado" sem depender do ciclo de rede.
    await expect.poll(() => page.getByRole('button', { name: 'Link copiado' }).count()).toBe(1);
    // O rotulo acessivel do link e "Abrir o link"; o token do mock vai para a URL assinada.
    await expect(page.getByRole('link', { name: 'Abrir o link' }))
      .toHaveAttribute('href', /\/campanha\/tok-e2e-120/);
    // O que foi para a área de transferência leva a origem do quiz (compartilhamento medido).
    const copiado = await page.evaluate(() => navigator.clipboard.readText());
    expect(copiado).toContain('campanha/tok-e2e-120');
    expect(copiado).toContain('o=quiz');
  });
});

// Z-102: a resposta dada no feed é a pergunta 1 do quiz; "continuar o quiz"
// abre na pergunta 2, sem repetir o público.
test.describe('pergunta do feed ligada ao quiz (Z-102)', () => {
  test('responder no feed e continuar o quiz pula a pergunta do público', async ({ page }) => {
    await mockCatalog(page, [catalogProduct]);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/feed');
    await page.getByRole('button', { name: 'Time' }).click();
    await page.locator('.feed-journey-chip').getByRole('link', { name: 'Continuar o quiz' }).click();

    await expect(page).toHaveURL(/\/quiz$/);
    await expect(page.locator('.quiz-step__progress')).toHaveText('2 de 8');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('O que está acontecendo?');
    await expect(page.getByRole('button', { name: 'Colaboradores' })).toHaveCount(0);
    // Voltar mostra a resposta que veio do feed, já marcada.
    await page.getByRole('button', { name: /Voltar/ }).click();
    await expect(page.locator('.quiz-step__progress')).toHaveText('1 de 8');
    await expect(page.getByRole('button', { name: 'Colaboradores' })).toHaveAttribute('aria-pressed', 'true');
  });
});
