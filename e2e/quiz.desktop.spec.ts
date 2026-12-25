import { expect, test } from '@playwright/test';
import { catalogProduct, mockCatalog } from './helpers/customerAccount';

// Z-091: no desktop o mesmo briefing aparece na home ("Ache pelo briefing").
// A spec prova que as quatro perguntas viram um resumo com as respostas dadas
// e que "Ver sugestões" leva ao catálogo com escala e momento na URL — é o que
// garante que a escala chega ao filtro de quantidade mínima.
test.describe('briefing de campanha no desktop (Z-091)', () => {
  test('responde as quatro etapas e leva ao catálogo com o briefing aplicado', async ({ page }) => {
    await mockCatalog(page, [catalogProduct]);
    const consultas: string[] = [];
    page.on('request', (request) => {
      if (/\/rest\/v1\/v_(?:site_)?products_public\?/.test(request.url())) consultas.push(decodeURIComponent(request.url()));
    });

    await page.goto('/');
    const finder = page.locator('#ache-pelo-briefing');
    await finder.scrollIntoViewIfNeeded();
    await expect(finder.getByRole('group', { name: 'Etapa 1 de 4' })).toBeVisible();

    await finder.locator('.brief-finder__options button', { hasText: 'Onboarding' }).click();
    await expect(finder.getByRole('group', { name: 'Etapa 2 de 4' })).toBeVisible();
    await finder.locator('.brief-finder__options button', { hasText: 'Colaboradores' }).click();
    await expect(finder.getByRole('group', { name: 'Etapa 3 de 4' })).toBeVisible();
    await finder.locator('.brief-finder__options button', { hasText: 'Até 50' }).click();
    await expect(finder.getByRole('group', { name: 'Etapa 4 de 4' })).toBeVisible();
    await finder.locator('.brief-finder__options button', { hasText: 'Sustentável' }).click();

    // Quatro respostas -> resumo, sem perguntar de novo.
    const resumo = finder.locator('.brief-finder__summary');
    await expect(resumo).toBeVisible();
    await expect(finder.getByRole('group', { name: /Briefing concluído: 4 de 4 escolhas/ })).toBeVisible();
    await expect(resumo).toContainText('Onboarding');
    await expect(resumo).toContainText('Colaboradores');
    await expect(resumo).toContainText('Até 50');
    await expect(resumo).toContainText('Sustentável');
    await expect(finder.locator('.brief-finder__options')).toHaveCount(0);

    await finder.getByRole('button', { name: /Ver sugestões/ }).click();
    await expect(page).toHaveURL(/momento=onboarding/);
    await expect(page).toHaveURL(/escala=ate-50/);
    await expect.poll(() => consultas.some((url) => /min_quantity\.lte\.50/.test(url))).toBe(true);
  });
});
