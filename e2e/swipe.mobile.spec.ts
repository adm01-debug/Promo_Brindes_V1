import { expect, test, type Page } from '@playwright/test';
import { catalogProduct, mockCatalog, type CatalogProduct } from './helpers/customerAccount';

// Z-120: a escolha no olho precisa funcionar por botao do inicio ao fim —
// oito cartas, resultado, selecao com tres itens e o link para o time (Z-094).
const deck: CatalogProduct[] = Array.from({ length: 8 }, (_, index) => ({
  ...catalogProduct,
  id: `c74ae6e5-b462-4c9e-8108-663f7fd1${String(index).padStart(4, '0')}`,
  name: `Brinde da rodada ${index + 1}`,
  sku: `RD-${String(index + 1).padStart(2, '0')}`,
  slug: `brinde-da-rodada-${index + 1}`,
}));

async function abrirEscolha(page: Page) {
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {
      /* modo privado sem storage */
    }
  });
  await mockCatalog(page, deck);
  await page.goto('/escolher');
  await expect(page.getByRole('heading', { name: /Escolha no olho/ })).toBeVisible();
}

async function decidir(page: Page, rotulo: 'Guardar' | 'Descartar', vezes = 1) {
  for (let passo = 0; passo < vezes; passo += 1) {
    await page.getByRole('group', { name: 'Ações da carta' }).getByRole('button', { name: rotulo }).click();
  }
}

test.describe('escolha no olho', () => {
  test('oito cartas por botao levam ao resultado com a selecao pronta', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'o swipe é a experiência de celular');
    await abrirEscolha(page);

    await expect(page.getByRole('region', { name: 'Pilha de cartas' })).toBeVisible();
    await decidir(page, 'Guardar', 3);
    await decidir(page, 'Descartar', 5);

    await expect(page.getByRole('heading', { name: '3 itens na seleção' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Abrir a seleção' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ver tudo no catálogo' })).toHaveAttribute('href', /\/catalogo/);
  });

  test('a selecao vira link assinado para o time', async ({ page, context }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'o swipe é a experiência de celular');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.route('**/api/campaign-token', (route) =>
      route.fulfill({ contentType: 'application/json', body: JSON.stringify({ token: 'tok-e2e-120' }) }));
    await abrirEscolha(page);

    await decidir(page, 'Guardar', 3);
    await decidir(page, 'Descartar', 5);

    await page.getByLabel('Nome da campanha').fill('Boas-vindas de janeiro');
    await page.getByRole('button', { name: 'Copiar link' }).click();

    await expect(page.getByRole('button', { name: 'Link copiado' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Abrir o link' }))
      .toHaveAttribute('href', /\/campanha\/tok-e2e-120\?o=swipe$/);
  });

  // Z-094: o link sozinho nao vira story; o cartao sai pronto para baixar.
  test('o resultado do swipe gera o cartao de story para baixar', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'o swipe ? a experi?ncia de celular');
    await page.addInitScript(() => {
      // O navegador do teste baixa o PNG para uma pasta real; aqui basta provar
      // que o cartao foi montado e entregue com nome de arquivo.
      (window as unknown as { __cartoes: string[] }).__cartoes = [];
      const click = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function patched(this: HTMLAnchorElement) {
        if (this.download) {
          (window as unknown as { __cartoes: string[] }).__cartoes.push(this.download);
          return;
        }
        click.call(this);
      };
    });
    await abrirEscolha(page);

    await decidir(page, 'Guardar', 3);
    await decidir(page, 'Descartar', 5);
    await page.getByLabel('Nome da campanha').fill('Boas-vindas de janeiro');

    const botao = page.getByRole('button', { name: 'Baixar cartão' });
    await expect(botao).toBeVisible();
    await botao.click();

    await expect(page.getByText('Cartão salvo — pronto para o story.')).toBeVisible();
    const baixados = await page.evaluate(() => (window as unknown as { __cartoes: string[] }).__cartoes);
    expect(baixados).toContain('promo-brindes-boas-vindas-de-janeiro-story.png');
  });

  // Z-111: o limiar e 35% da carta que esta na tela, tambem depois de recomecar
  // um baralho que ja estava encerrado quando a pagina abriu.
  test('recomecar o baralho encerrado mantem o limiar na largura real', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'o swipe é a experiência de celular');
    await page.setViewportSize({ width: 600, height: 900 });
    await mockCatalog(page, deck);
    await page.goto('/escolher');
    await page.evaluate(() => sessionStorage.setItem(
      'promo-brindes:swipe-progress:v1',
      JSON.stringify({ index: 8, decisions: [], tutorialDone: true }),
    ));
    await page.reload();
    await page.getByRole('button', { name: 'Recomeçar o baralho' }).click();

    const pilha = page.getByRole('region', { name: 'Pilha de cartas' });
    await pilha.evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const caixa = (await pilha.boundingBox())!;
    const arrasto = Math.round(caixa.width * 0.35) - 30;
    expect(arrasto).toBeGreaterThan(112); // 35% dos 320 px iniciais
    const [x, y] = [caixa.x + 60, caixa.y + caixa.height - 40];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + arrasto, y, { steps: 8 });
    await page.mouse.up();
    // Sem esta espera a asserção passa antes de a tela registrar o gesto.
    await page.waitForTimeout(500);

    await expect(page.getByText(/cartas · \d+ na seleção/)).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Brinde da rodada 1' })).toBeVisible();
  });
});
