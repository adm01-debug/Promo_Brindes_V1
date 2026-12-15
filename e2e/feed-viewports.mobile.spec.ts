import { expect, test, type Page } from '@playwright/test';
import { catalogProduct, mockCatalog, type CatalogProduct } from './helpers/customerAccount';
import { expectNoHorizontalOverflow } from './helpers/overflow';

// Z-077: o feed roda so no perfil mobile-chromium (os demais specs feed-*.mobile
// pulam fora dele). Aqui a matriz de telas da especificacao e aplicada com
// page.setViewportSize, para o feed ser medido em 360x640, 375x667, 390x844 e
// 412x915 sem criar um perfil por aparelho no playwright.config.ts.

const feedProducts: CatalogProduct[] = [
  catalogProduct,
  { ...catalogProduct, id: 'b74ae6e5-b462-4c9e-8108-663f7fd11e70', name: 'Garrafa Termica 500 ml', sku: 'GA-07', slug: 'garrafa-termica-500' },
  { ...catalogProduct, id: 'c74ae6e5-b462-4c9e-8108-663f7fd11e70', name: 'Caderno Executivo', sku: 'CA-12', slug: 'caderno-executivo' },
];

const TELAS = [
  { nome: '360x640', width: 360, height: 640 },
  { nome: '375x667', width: 375, height: 667 },
  { nome: '390x844', width: 390, height: 844 },
  { nome: '412x915', width: 412, height: 915 },
];

// Altura declarada da barra inferior em feed.css (--feed-bar-height).
const ALTURA_BARRA = 60;

async function abrirFeed(page: Page, tela: { width: number; height: number }) {
  await page.setViewportSize({ width: tela.width, height: tela.height });
  await mockCatalog(page, feedProducts);
  await page.goto('/feed');
  await expect(page.getByRole('main').getByRole('status')).toHaveText(/Item 1 de \d+/);
}

// A pergunta de campanha e o item 1; os testes de produto comecam no proximo.
async function avancarParaProduto(page: Page) {
  const viewport = page.getByRole('group', { name: 'Feed de brindes' });
  await viewport.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('main').getByRole('status')).toHaveText(/Item 2 de/);
  // A rolagem e suave: medir antes de assentar pegaria o item anterior no lugar.
  await page.waitForFunction(() => {
    const area = document.querySelector('.feed__viewport');
    if (!area) return false;
    const altura = area.clientHeight;
    return altura > 0 && Math.abs(area.scrollTop - altura) <= 1;
  });
}

test.describe('feed na matriz de telas (Z-077)', () => {
  for (const tela of TELAS) {
    test(`feed em ${tela.nome}: barra inferior encostada no fundo e conteudo sem corte`, async ({ page }, testInfo) => {
      test.skip(!testInfo.project.name.includes('mobile'), 'o feed so existe no celular');
      await abrirFeed(page, tela);
      await avancarParaProduto(page);

      await expectNoHorizontalOverflow(page, `feed em ${tela.nome}`);

      const barra = await page.locator('.feed-bar').boundingBox();
      expect(barra, 'o feed nao tem barra inferior').not.toBeNull();
      // A barra fecha a tela: termina na altura da janela (0 a 2px de tolerancia).
      expect(Math.round(barra!.y + barra!.height), `a barra inferior nao encosta no fundo em ${tela.nome}`)
        .toBeGreaterThanOrEqual(tela.height - 2);
      expect(Math.round(barra!.y + barra!.height), `a barra inferior passa do fundo em ${tela.nome}`)
        .toBeLessThanOrEqual(tela.height + 2);
      expect(barra!.height, `a barra inferior menor que ${ALTURA_BARRA}px em ${tela.nome}`).toBeGreaterThanOrEqual(ALTURA_BARRA);

      // O texto do item ativo termina acima da barra: nada fica escondido atras
      // dela. Medido em coordenada de janela (getBoundingClientRect), porque o
      // trilho posiciona todos os itens fora da tela.
      const medida = await page.evaluate(() => {
        const janela = window.innerHeight;
        const barra = document.querySelector('.feed-bar')!.getBoundingClientRect();
        const area = document.querySelector('.feed__viewport')!.getBoundingClientRect();
        const corpos = Array.from(document.querySelectorAll('.feed-product__body')).map((corpo) => {
          const caixa = corpo.getBoundingClientRect();
          return { topo: caixa.top, base: caixa.bottom, esquerda: caixa.left, direita: caixa.right };
        });
        return { janela, barra: { topo: barra.top, base: barra.bottom }, area: { topo: area.top, base: area.bottom }, corpos };
      });

      // A area de rolagem termina exatamente onde a barra comeca: a barra nao
      // cobre nenhum pixel do conteudo.
      expect(medida.area.base, `a area do feed invade a barra inferior em ${tela.nome}`)
        .toBeLessThanOrEqual(Math.round(medida.barra.topo) + 1);

      const corpo = medida.corpos.find((caixa) => caixa.topo >= medida.area.topo - 1 && caixa.base <= medida.area.base + 1);
      expect(corpo, `nenhum item do feed cabe inteiro entre o topo e a barra em ${tela.nome}: ${JSON.stringify(medida)}`).toBeDefined();
      // Sem corte: o texto inteiro esta dentro da janela e acima da barra.
      expect(Math.round(corpo!.base), `o texto do item passa da janela em ${tela.nome}`).toBeLessThanOrEqual(medida.janela + 1);
      expect(Math.round(corpo!.base), `o texto do item fica atras da barra inferior em ${tela.nome}`)
        .toBeLessThanOrEqual(Math.round(medida.barra.topo) + 1);
      // Sem estouro lateral.
      expect(Math.round(corpo!.direita), `o texto do item passa da largura em ${tela.nome}`).toBeLessThanOrEqual(tela.width + 1);
      expect(Math.round(corpo!.esquerda), `o texto do item sai pela esquerda em ${tela.nome}`).toBeGreaterThanOrEqual(-1);
    });
  }

  // A safe-area nao pode ser emulada por viewport (nao ha notch no WebKit do
  // Playwright), entao a prova e no motor Safari: a regra entregue no bundle
  // declara env(safe-area-inset-bottom) e o motor aceita a declaracao.
  test('a barra inferior do feed reserva a safe-area no motor Safari', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-webkit', 'mede o motor Safari; os outros perfis rodam a matriz de telas');
    await abrirFeed(page, { width: 390, height: 844 });

    const medida = await page.evaluate(() => {
      const declaracoes: string[] = [];
      for (const folha of Array.from(document.styleSheets)) {
        let regras: CSSRuleList;
        try {
          regras = folha.cssRules;
        } catch {
          continue;
        }
        for (const regra of Array.from(regras)) {
          const estilo = (regra as CSSStyleRule).style;
          if ((regra as CSSStyleRule).selectorText === '.feed-bar' && estilo) declaracoes.push(estilo.getPropertyValue('padding-bottom'));
        }
      }
      const barra = document.querySelector('.feed-bar');
      return { declaracoes, computado: barra ? getComputedStyle(barra).paddingBottom : '' };
    });

    expect(medida.declaracoes.length, 'a folha do feed nao carregou no WebKit').toBeGreaterThan(0);
    expect(medida.declaracoes.some((valor) => valor.includes('safe-area-inset-bottom')),
      `a barra inferior nao reserva a safe-area do iOS: ${medida.declaracoes.join(' | ')}`).toBe(true);
    // WebKit aceitou a declaracao (env() sem notch resolve para o fallback 0px).
    expect(medida.computado, 'o WebKit descartou o padding-bottom da barra').toMatch(/^\d+(\.\d+)?px$/);
  });

  test('a barra inferior cabe em 320px sem quebrar as acoes', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'o feed so existe no celular');
    // Menor celular ainda em uso: abaixo da matriz, como piso de segurança.
    await abrirFeed(page, { width: 320, height: 568 });
    await expectNoHorizontalOverflow(page, 'feed em 320px');
    const acoes = page.locator('.feed-bar__action');
    const total = await acoes.count();
    expect(total).toBeGreaterThan(0);
    for (let indice = 0; indice < total; indice += 1) {
      const caixa = await acoes.nth(indice).boundingBox();
      expect(caixa, `acao ${indice} da barra sumiu`).not.toBeNull();
      expect(Math.round(caixa!.x + caixa!.width), `acao ${indice} da barra passa de 320px`).toBeLessThanOrEqual(321);
    }
  });
});