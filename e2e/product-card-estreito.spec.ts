import { expect, test } from '@playwright/test';
import { catalogProduct, mockCatalog } from './helpers/customerAccount';

// Com os filtros ao lado, quatro colunas deixam o cartão com pouco mais de
// 200px: o botão "Adicionar" passava da borda e era cortado pelo overflow.
test('o botão de adicionar cabe dentro do cartão nas larguras de computador', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('desktop'), 'medida de computador');
  const produtos = Array.from({ length: 4 }, (_, i) => ({ ...catalogProduct, id: `${catalogProduct.id.slice(0, -1)}${i}`, slug: `produto-${i}`, sku: `PC-0${i}` }));
  await mockCatalog(page, produtos);

  for (const width of [1024, 1280, 1366]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/catalogo');
    await expect(page.locator('.product-card')).toHaveCount(4);
    const sobra = await page.locator('.product-card').evaluateAll((cards) => Math.max(...cards.map((card) => {
      const botoes = [...card.querySelectorAll('.product-card__footer button')];
      return Math.max(...botoes.map((botao) => botao.getBoundingClientRect().right)) - card.getBoundingClientRect().right;
    })));
    expect(sobra, `largura ${width}`).toBeLessThan(0);
  }
});
