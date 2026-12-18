import { expect, test } from '@playwright/test';
import { catalogProduct, mockCatalog, type CatalogProduct } from './helpers/customerAccount';

// Z-051/Z-054: a casca do feed só existe no celular, então este arquivo roda apenas
// no perfil mobile-chromium (Pixel 7) e é ignorado nos demais.
const feedProducts: CatalogProduct[] = [
  catalogProduct,
  { ...catalogProduct, id: 'b74ae6e5-b462-4c9e-8108-663f7fd11e70', name: 'Garrafa Térmica 500 ml', sku: 'GA-07', slug: 'garrafa-termica-500' },
  { ...catalogProduct, id: 'c74ae6e5-b462-4c9e-8108-663f7fd11e70', name: 'Caderno Executivo', sku: 'CA-12', slug: 'caderno-executivo' },
];

// Z-058: a pergunta de campanha é o item 1; os testes de produto começam no
// item seguinte para continuarem falando do mesmo brinde de antes.
// Z-079: o catalogo responde, mas a rede cai depois 'e a tela precisa continuar
// com o conteudo que mora no aparelho.
const PRODUCTS_ROUTE = /\/rest\/v1\/v_(?:site_)?products_public\?/;

async function advancePastQuestion(page: import('@playwright/test').Page) {
  const viewport = page.getByRole('group', { name: 'Feed de brindes' });
  await viewport.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('main').getByRole('status')).toHaveText(/Item 2 de/);
}

test.describe('feed de tela cheia', () => {
  test('mostra um item por tela, anuncia a posição e avança pelas setas', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'a casca do feed é a experiência de celular');
    await mockCatalog(page, feedProducts);
    await page.goto('/feed');

    const viewport = page.getByRole('group', { name: 'Feed de brindes' });
    await expect(viewport).toHaveAttribute('aria-roledescription', 'carrossel vertical');
    // O RouteAnnouncer do layout tambem e role=status; o do feed fica no main.
    const status = page.getByRole('main').getByRole('status');
    await expect(status).toHaveText(/Item 1 de \d+/);

    const box = await viewport.boundingBox();
    const screenHeight = page.viewportSize()?.height ?? 0;
    expect(box?.height ?? 0).toBeGreaterThan(screenHeight * 0.5);

    await viewport.focus();
    await page.keyboard.press('ArrowDown');
    await expect(status).toHaveText(/Item 2 de \d+/);
    await page.keyboard.press('PageDown');
    await expect(status).toHaveText(/Item 3 de \d+/);
    await page.keyboard.press('ArrowUp');
    await expect(status).toHaveText(/Item 2 de \d+/);
  });

  test('a barra inferior tem as cinco saídas e o contador da seleção', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'a casca do feed é a experiência de celular');
    await mockCatalog(page, feedProducts);
    await page.goto('/feed');

    const bar = page.getByRole('navigation', { name: 'Navegação do feed' });
    await expect(bar).toBeVisible();
    await expect(bar.getByRole('link', { name: /Início/ })).toHaveAttribute('href', '/');
    await expect(bar.getByRole('link', { name: /Buscar/ })).toHaveAttribute('href', '/catalogo');
    await expect(bar.getByRole('link', { name: /Sobre/ })).toHaveAttribute('href', '/sobre');
    await expect(bar.getByRole('link', { name: /Entrar/ })).toHaveAttribute('href', '/entrar');
    await expect(bar.getByRole('button', { name: /Salvar/ })).toContainText('de 50');
  });

  test('o feed não rola na horizontal no celular', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'a casca do feed é a experiência de celular');
    await mockCatalog(page, feedProducts);
    await page.goto('/feed');
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });

  test('salvar um brinde do feed coloca o item na seleção', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'a casca do feed é a experiência de celular');
    await mockCatalog(page, feedProducts);
    await page.goto('/feed');
    await advancePastQuestion(page);

    const firstItem = page.getByRole('group', { name: 'Item 2 de' }).getByRole('article');
    await firstItem.getByRole('button', { name: /^Salvar / }).click();
    await expect(page.getByRole('navigation', { name: 'Navegação do feed' })).toContainText('1 de 50');
  });

  test('a barra lateral guarda o item e mantém o foco no feed', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'a casca do feed é a experiência de celular');
    await mockCatalog(page, feedProducts);
    await page.goto('/feed');
    await advancePastQuestion(page);

    const item = page.getByRole('group', { name: 'Item 2 de' });
    await item.getByRole('button', { name: /^Guardar / }).click();
    await expect(page.getByRole('navigation', { name: 'Navegação do feed' })).toContainText('1 de 50');
    await expect(page.getByRole('status').filter({ hasText: 'entrou na seleção' })).toBeVisible();
    // O card tambem mostra o estado guardado; a barra lateral e a que passou a "Guardado".
    await expect(item.getByRole('button', { name: /Na seleção: revisar/ }).first()).toBeVisible();
    await expect(item.getByRole('group', { name: 'Ações do item' }).getByRole('button', { name: /Na seleção: revisar/ })).toHaveText('Guardado');
  });

  test('o último item fecha o feed com as saídas institucionais', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'a casca do feed é a experiência de celular');
    await mockCatalog(page, feedProducts);
    await page.goto('/feed');

    const viewport = page.getByRole('group', { name: 'Feed de brindes' });
    await viewport.focus();
    await page.keyboard.press('End');

    const closing = page.getByRole('region', { name: 'Você chegou ao fim do feed' });
    await expect(closing).toBeVisible();
    await expect(closing.getByRole('link', { name: /Como funciona a Promo/ })).toHaveAttribute('href', '/sobre');
    await expect(closing.getByRole('link', { name: /Falar com o time/ })).toHaveAttribute('href', '/contato');
    await expect(closing.getByRole('link', { name: /Catálogo inteiro/ })).toHaveAttribute('href', '/catalogo');
  });

  test('a barra leva ao conteúdo institucional que saiu da raiz', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'a casca do feed é a experiência de celular');
    await mockCatalog(page, feedProducts);
    await page.goto('/feed');

    await page.getByRole('navigation', { name: 'Navegação do feed' }).getByRole('link', { name: /Sobre/ }).click();
    await expect(page).toHaveURL(/\/sobre$/);
    await expect(page.getByRole('heading', { name: /Entender para atender/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Clareza em cada etapa/ })).toBeVisible();
  });

  test('toque duplo no card guarda o brinde', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'a casca do feed é a experiência de celular');
    await mockCatalog(page, feedProducts);
    await page.goto('/feed');
    await advancePastQuestion(page);

    const image = page.getByRole('group', { name: 'Item 2 de' }).getByRole('img', { name: 'Mochila Executiva Sustentável' });
    await image.tap();
    await image.tap();

    await expect(page.getByRole('navigation', { name: 'Navegação do feed' })).toContainText('1 de 50');
    await expect(page).toHaveURL(/\/feed$/);
  });

  test('toque longo abre a ficha em folha inferior', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'a casca do feed é a experiência de celular');
    await mockCatalog(page, feedProducts);
    await page.goto('/feed');
    await advancePastQuestion(page);

    const image = page.getByRole('group', { name: 'Item 2 de' }).getByRole('img', { name: 'Mochila Executiva Sustentável' });
    const box = await image.boundingBox();
    const point = { clientX: (box?.x ?? 0) + 10, clientY: (box?.y ?? 0) + 10, pointerType: 'touch', isPrimary: true, bubbles: true };
    await image.dispatchEvent('pointerdown', point);
    await page.waitForTimeout(650);

    const sheet = page.getByRole('dialog', { name: 'Mochila Executiva Sustentável' });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('link', { name: 'Abrir o produto' })).toHaveAttribute('href', '/produto/mochila-executiva-sustentavel');
    await page.getByRole('button', { name: 'Fechar a ficha' }).click();
    await expect(sheet).toBeHidden();
  });

  // Z-058: responder a pergunta grava a jornada e reordena o feed na hora.
  test('a resposta da pergunta aparece no chip e pode ser trocada', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'a casca do feed é a experiência de celular');
    await mockCatalog(page, feedProducts);
    await page.goto('/feed');

    const status = page.getByRole('main').getByRole('status');
    await expect(page.getByRole('heading', { name: 'Para quem é a sua campanha?' })).toBeVisible();
    const totalBefore = Number(/Item 1 de (\d+)/.exec((await status.textContent()) ?? '')?.[1] ?? 0);
    expect(totalBefore).toBeGreaterThan(0);

    await page.getByRole('button', { name: 'Time' }).click();
    await expect(page.getByText('seu kit de boas-vindas')).toBeVisible();
    // Z-102: com a resposta dada, o chip oferece o quiz a partir da pergunta 2.
    await expect(page.locator('.feed-journey-chip').getByRole('link', { name: 'Continuar o quiz' })).toHaveAttribute('href', '/quiz');
    await expect(page.getByRole('heading', { name: 'Para quem é a sua campanha?' })).toBeHidden();
    const totalAfter = Number(/Item 1 de (\d+)/.exec((await status.textContent()) ?? '')?.[1] ?? 0);
    expect(totalAfter).toBe(totalBefore - 1);

    await page.getByRole('button', { name: /Trocar/ }).click();
    await expect(page.getByRole('heading', { name: 'Para quem é a sua campanha?' })).toBeVisible();
    await expect(page.getByText('seu kit de boas-vindas')).toBeHidden();
  });

  // Z-080: quem quer a pagina classica no celular sai do feed pela barra.
  test('a barra leva a pagina classica e a escolha fica gravada', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'a casca do feed e a experiencia de celular');
    await mockCatalog(page, feedProducts);
    await page.goto('/feed');
    const link = page.getByRole('link', { name: 'Ver a vers\u00e3o completa do site' });
    await expect(link).toHaveAttribute('href', '/?classico=1');
    await link.click();
    await expect(page).toHaveURL(/\?classico=1$/);
    // A home classica e a unica que tem o CTA do catalogo; o feed nao.
    await expect(page.getByRole('link', { name: 'Explorar o cat\u00e1logo' })).toBeVisible();
    const gravado = await page.evaluate(() => window.localStorage.getItem('promo-brindes:feed-classic:v1'));
    expect(gravado).not.toBeNull();
  });

  test('falha do catalogo mostra conteudo local e volta sozinho quando a rede retorna (Z-079)', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'a casca do feed e a experiencia de celular');
    // Categorias respondem; os produtos caem. Sem o mock do catalogo inteiro
    // para o abort nao disputar a mesma rota.
    await page.route('**/rest/v1/categories?**', (route) => route.fulfill({
      contentType: 'application/json',
      headers: { 'content-range': '0-0/1' },
      body: JSON.stringify([{ id: '11111111-1111-4111-8111-111111111111', name: 'Tecnologia', parent_id: null }]),
    }));
    const abortar = (route: import('@playwright/test').Route) => route.abort();
    await page.route(PRODUCTS_ROUTE, abortar);
    await page.goto('/feed');

    const aviso = page.getByRole('main').getByRole('status');
    await expect(aviso).toContainText('A loja está fora do ar agora');
    // Ideia e radar de novidades ficam no bundle, entao aparecem mesmo sem servidor.
    const local = page.getByRole('main');
    await expect(local.getByRole('link', { name: 'Ver a ideia' })).toBeVisible();
    await expect(local.getByRole('link', { name: 'Ver a tendência' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Tentar de novo' })).toBeVisible();

    // Rede de volta: o proprio navegador avisa e a tela tenta de novo sozinha.
    await page.unroute(PRODUCTS_ROUTE, abortar);
    await page.route(PRODUCTS_ROUTE, (route) => route.fulfill({
      contentType: 'application/json',
      headers: { 'content-range': `0-${feedProducts.length - 1}/${feedProducts.length}` },
      body: JSON.stringify(feedProducts),
    }));
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(local.getByRole('status')).toHaveText(/Item 1 de/);
  });
});
