import { expect, test, type Page } from '@playwright/test';
import { catalogProduct, mockCatalog } from './helpers/customerAccount';

/**
 * Z-230: o caminho inteiro de quem recebe e aprova uma campanha no celular —
 * chega pelo link, vê a apresentação, abre a versão para imprimir (PDF), confere
 * o "aprovo" que vai para o WhatsApp e pede o preço oficial, caindo em
 * /orcamento com os itens da seleção.
 */
const TOKEN = '00000000-0000-4000-8000-000000000230';

const MOCHILA = {
  ...catalogProduct,
  id: 'a74ae6e5-b462-4c9e-8108-663f7fd11e70',
  name: 'Mochila Executiva Sustentável',
  sku: 'MO-42',
  slug: 'mochila-executiva-sustentavel',
  min_quantity: 50,
};

const GARRAFA = {
  ...catalogProduct,
  id: 'b74ae6e5-b462-4c9e-8108-663f7fd11e71',
  name: 'Garrafa Térmica Inox',
  sku: 'GA-18',
  slug: 'garrafa-termica-inox',
  min_quantity: 50,
};

const ITEMS = [MOCHILA, GARRAFA];

const COVER = {
  n: 'Kit boas-vindas 2027',
  s: 'Algo útil no primeiro dia e que fique na mesa o ano todo.',
  d: '2027-01-15',
  a: 'Marina',
  v: 2,
  t: 1797000000,
};

/** A capa que o servidor assinaria: o cliente lê o payload em base64url sem consultar o servidor. */
function coverToken(): string {
  return `${Buffer.from(JSON.stringify(COVER), 'utf8').toString('base64url')}.assinatura-do-e2e`;
}

async function mockSelection(page: Page) {
  await page.route('**/api/shared-selections', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({
      items: [
        { id: MOCHILA.id, q: 50 },
        { id: GARRAFA.id, q: 100 },
      ],
      expiresAt: '2027-01-05T12:00:00.000Z',
    }),
  }));
}

test.describe('aprovação de campanha no celular', () => {
  test('seleção → aprovação → apresentação → PDF → aprovo → orçamento com itens', async ({ page }) => {
    await mockCatalog(page, ITEMS);
    await mockSelection(page);
    const cover = coverToken();
    const approvalUrl = `/aprovar/${TOKEN}?c=${encodeURIComponent(cover)}`;
    await page.goto(approvalUrl);

    const hero = page.locator('.approval-hero');
    await expect(hero.getByRole('heading', { level: 1 })).toHaveText('Kit boas-vindas 2027');
    await expect(hero).toContainText('“Algo útil no primeiro dia e que fique na mesa o ano todo.”');
    await expect(hero).toContainText('150 peças em 2 itens');
    await expect(hero).toContainText('Prazo pretendido: 15 de janeiro de 2027');
    await expect(hero).toContainText('Montado por Marina');
    await expect(hero).toContainText('Versão 2');

    const lista = page.locator('.approval__item');
    await expect(lista).toHaveCount(2);
    await expect(lista.nth(0)).toContainText('Mochila Executiva Sustentável');
    await expect(lista.nth(0)).toContainText('50');
    await expect(lista.nth(1)).toContainText('Garrafa Térmica Inox');
    await expect(lista.nth(1)).toContainText('100');

    // 1) Modo apresentação: capa → primeiro item → Esc fecha.
    await hero.getByRole('button', { name: 'Apresentar', exact: true }).click();
    const presentation = page.getByRole('dialog', { name: /Modo apresenta/ });
    await expect(presentation).toBeVisible();
    await expect(presentation.getByRole('heading', { level: 2 })).toHaveText('Kit boas-vindas 2027');
    await expect(presentation.getByRole('status')).toContainText('Capa: Kit boas-vindas 2027');
    await presentation.getByRole('button', { name: /ximo item/ }).click();
    await expect(presentation.getByRole('heading', { level: 2 })).toHaveText('Mochila Executiva Sustentável');
    await expect(presentation.getByRole('status')).toContainText('Mochila Executiva Sustentável, item 1 de 2');
    await page.keyboard.press('Escape');
    await expect(presentation).toBeHidden();

    // 2) Versão para imprimir (PDF): mesma seleção, capa assinada e botão de imprimir.
    const printHref = await hero.getByRole('link', { name: /Versão para imprimir/ }).getAttribute('href');
    expect(printHref).toContain(`/aprovar/${TOKEN}/imprimir?c=`);
    expect(printHref).toContain(cover.split('.')[0]);
    await page.goto(printHref!);
    await expect(page.getByRole('heading', { level: 1, name: 'Kit boas-vindas 2027' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Imprimir ou salvar PDF' })).toBeVisible();
    const folha = page.locator('.approval-sheet__items');
    await expect(folha).toContainText('Mochila Executiva Sustentável');
    await expect(folha).toContainText('Garrafa Térmica Inox');

    // Volta ao link aprovado para decidir.
    await page.goto(approvalUrl);
    await expect(hero.getByRole('heading', { level: 1 })).toHaveText('Kit boas-vindas 2027');

    // 3) "Aprovo": o link do WhatsApp leva a campanha, os itens e o link de volta.
    const approveHref = await page.getByRole('link', { name: 'Aprovo', exact: true }).getAttribute('href');
    expect(approveHref).toBeTruthy();
    const wa = new URL(approveHref!);
    expect(`${wa.origin}${wa.pathname}`).toBe('https://wa.me/');
    const texto = wa.searchParams.get('text') ?? '';
    expect(texto).toContain('Aprovei a campanha Kit boas-vindas 2027');
    expect(texto).toContain('Mochila Executiva Sustentável, Garrafa Térmica Inox');
    expect(texto).toContain('(150 peças)');
    expect(texto).toContain(`/aprovar/${TOKEN}?c=`);

    // 4) "Pedir preço" abre o orçamento com os itens que vieram da aprovação.
    await page.getByRole('button', { name: 'Pedir preço' }).click();
    await expect(page).toHaveURL(/\/orcamento$/);
    await expect(page.getByRole('heading', { name: 'Produtos selecionados' })).toBeVisible();
    const orcamento = page.locator('.quote-items__list');
    await expect(orcamento.locator('.quote-item')).toHaveCount(2);
    await expect(orcamento).toContainText('Mochila Executiva Sustentável');
    await expect(orcamento).toContainText('Garrafa Térmica Inox');
  });
});
