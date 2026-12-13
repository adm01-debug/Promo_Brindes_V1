import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from './support/axe';
import { catalogProduct, mockCatalog, type CatalogProduct } from './helpers/customerAccount';

// Z-076: acessibilidade do feed. O arquivo roda so no perfil mobile-chromium
// (a casca do feed e a experiencia de celular), como o feed-shell.mobile.spec.ts.
const A11Y_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const feedProducts: CatalogProduct[] = [
  catalogProduct,
  { ...catalogProduct, id: 'b74ae6e5-b462-4c9e-8108-663f7fd11e70', name: 'Garrafa Termica 500 ml', sku: 'GA-07', slug: 'garrafa-termica-500' },
  { ...catalogProduct, id: 'c74ae6e5-b462-4c9e-8108-663f7fd11e70', name: 'Caderno Executivo', sku: 'CA-12', slug: 'caderno-executivo' },
];

async function abrirFeed(page: Page) {
  await mockCatalog(page, feedProducts);
  await page.goto('/feed');
  await expect(page.getByRole('main').getByRole('status')).toHaveText(/Item 1 de \d+/);
}

// A pergunta de campanha e o item 1; depois dela o feed pode trazer prazo,
// ideia ou conta (Z-052/Z-056/Z-058/B21), entao avancar ate o primeiro item
// com acoes de produto em vez de supor que o item 2 e um brinde.
async function avancarParaProduto(page: Page) {
  const viewport = page.getByRole('group', { name: 'Feed de brindes' });
  await viewport.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('main').getByRole('status')).toHaveText(/Item 2 de/);
  for (let passo = 0; passo < 6; passo += 1) {
    const ativo = page.getByRole('group', { name: /^Item \d+ de/ }).first();
    if (await ativo.locator('.feed-product__title').count()) {
      return Number(/^Item (\d+)/.exec((await ativo.getAttribute('aria-label')) || '')?.[1] || 0);
    }
    await viewport.focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('main').getByRole('status')).toHaveText(new RegExp(`Item ${passo + 3} de`));
  }
  throw new Error('o feed nao trouxe nenhum item de produto');
}

function itemAtivo(page: Page, posicao: number) {
  return page.getByRole('group', { name: new RegExp(`^Item ${posicao} de`) });
}

test.describe('acessibilidade do feed', () => {
  test('a home e o catalogo mobile nao tem violacao seria de acessibilidade', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'o feed so existe no celular');
    for (const rota of ['/', '/catalogo']) {
      await mockCatalog(page, feedProducts);
      await page.goto(rota);
      await page.waitForLoadState('networkidle');
      const resultado = await new AxeBuilder({ page }).withTags(A11Y_TAGS).analyze();
      const graves = resultado.violations
        .filter((item) => item.impact === 'serious' || item.impact === 'critical')
        .map((item) => `${item.id} (${item.impact}): ${item.nodes.map((node) => node.target.join(' ')).join(' | ')}`);
      expect(graves, `Violacoes serias em ${rota}`).toEqual([]);
    }
  });

  test('o foco atravessa as acoes do item na ordem em que elas aparecem', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'o feed so existe no celular');
    await abrirFeed(page);
    const posicao = await avancarParaProduto(page);

    const item = itemAtivo(page, posicao);
    const controles = item.locator('.feed-actions button, .feed-actions a');
    const total = await controles.count();
    expect(total).toBeGreaterThanOrEqual(2);
    for (let indice = 0; indice < total; indice += 1) {
      await controles.nth(indice).focus();
      await expect(controles.nth(indice)).toBeFocused();
      if (indice + 1 < total) {
        await page.keyboard.press('Tab');
        await expect(controles.nth(indice + 1)).toBeFocused();
      }
    }
  });

  test('com texto a 200% o item nao corta o texto nem cria rolagem horizontal', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'o feed so existe no celular');
    await abrirFeed(page);
    await avancarParaProduto(page);

    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });

    const transbordo = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(transbordo, 'rolagem horizontal com texto a 200%').toBeLessThanOrEqual(1);

    const cortados = await page.evaluate(() => Array.from(document.querySelectorAll('.feed-product__title, .feed-product__description, .feed-card__title'))
      .filter((elemento) => elemento.scrollWidth > elemento.clientWidth + 1)
      .map((elemento) => (elemento.textContent || '').trim().slice(0, 40)));
    expect(cortados, 'texto cortado com fonte grande').toEqual([]);
  });

  test('com cores forcadas os botoes do feed ganham borda visivel do sistema', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'o feed so existe no celular');
    await abrirFeed(page);
    await page.emulateMedia({ forcedColors: 'active' });

    const bordas = await page.evaluate(() => {
      const alvos = [
        document.querySelector('.feed-bar__action'),
        document.querySelector('.feed-card__skip'),
      ].filter((elemento): elemento is Element => Boolean(elemento));
      return alvos.map((elemento) => {
        const estilo = getComputedStyle(elemento);
        return { classe: elemento.className, largura: estilo.borderTopWidth, tipo: estilo.borderTopStyle };
      });
    });
    expect(bordas.length).toBeGreaterThan(0);
    for (const borda of bordas) {
      expect(borda.tipo, `borda de ${borda.classe}`).toBe('solid');
      expect(borda.largura, `borda de ${borda.classe}`).toBe('1px');
    }
  });

  test('todo botao de icone do feed tem nome de voz igual ao texto ou ao titulo do item', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'o feed so existe no celular');
    await abrirFeed(page);
    const posicao = await avancarParaProduto(page);

    const item = itemAtivo(page, posicao);
    const titulo = (await item.locator('.feed-product__title').first().innerText()).trim();
    const acoes = await item.locator('.feed-actions__action').evaluateAll((nos) => nos.map((no) => ({
      nome: no.getAttribute('aria-label') || '',
      texto: (no.textContent || '').trim(),
    })));
    expect(acoes.length).toBeGreaterThanOrEqual(2);
    for (const acao of acoes) {
      expect(acao.nome, `acao "${acao.texto}" sem aria-label`).not.toBe('');
      const combina = acao.nome.includes(titulo) || acao.nome.toLowerCase().includes(acao.texto.toLowerCase());
      expect(combina, `aria-label "${acao.nome}" nao combina com o texto "${acao.texto}" nem com "${titulo}"`).toBe(true);
    }

    const barra = await page.locator('.feed-bar__action').evaluateAll((nos) => nos.map((no) => ({
      nome: no.getAttribute('aria-label') || (no.textContent || '').trim(),
    })));
    for (const acao of barra) expect(acao.nome).not.toBe('');
  });
});
