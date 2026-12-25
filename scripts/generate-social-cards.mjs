// Gera as capas sociais 1200x630 das colecoes de /catalogos e das datas da agenda.
// A lista abaixo espelha src/lib/catalogLibrary.ts (id, eyebrow, titulo,
// descricao e paleta). O mapa de runtime e shared/socialImages.ts; o teste
// tests/api/site-page.test.ts falha se um id ficar sem arquivo em public/images/og.
// Uso: npm run assets:social-cards
/* global document */
import { mkdir, readFile, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const outDir = join(root, 'public', 'images', 'og');
const catalogsSiteLabel = 'promo-brindes-v1.vercel.app/catalogos';
const occasionsSiteLabel = 'promo-brindes-v1.vercel.app/datas-comemorativas';
const magazinesSiteLabel = 'promo-brindes-v1.vercel.app/revista';
const campaignsSiteLabel = 'promo-brindes-v1.vercel.app/campanha';
const kitsSiteLabel = 'promo-brindes-v1.vercel.app/selecoes/compartilhada';
const approvalsSiteLabel = 'promo-brindes-v1.vercel.app/aprovar';

// Z-285: o texto e a paleta de colecoes e datas vem de `scripts/social-cards.json`,
// que o `generate-social-video.mjs` tambem le — a capa e o video vertical nao
// podem divergir. As demais listas continuam aqui porque so o cartao as usa.
const cartoes = JSON.parse(await readFile(new URL('./social-cards.json', import.meta.url), 'utf8'));
const collections = cartoes.collections;
const occasions = cartoes.occasions;

const magazines = [
  { id: 'capa', eyebrow: 'Revista', title: 'Sua seleção em revista', description: 'Um catálogo montado a partir da sua seleção, pronto para apresentar, aprovar e imprimir.', palette: { background: '#111411', accent: '#d9ff3f', ink: '#f7f4ea' } },
];

// Z-092: capa social do resultado da campanha (/campanha/:token). Card unico
// pelo mesmo motivo da revista: o link guarda so o token. O mapa de runtime e
// shared/socialImages.ts.
const campaigns = [
  { id: 'capa', eyebrow: 'Modo escolha', title: 'Uma seleção para o time', description: 'Produtos escolhidos a dedo no Modo escolha, com estilo definido e próximos passos para orçar.', palette: { background: '#d9ff3f', accent: '#4844ff', ink: '#121511' } },
  // Z-092: versao vertical para stories e status (1080x1920), a mesma capa.
  { id: 'stories', size: { width: 1080, height: 1920 }, eyebrow: 'Modo escolha', title: 'Uma seleção para o time', description: 'Produtos escolhidos a dedo no Modo escolha, com estilo definido e próximos passos para orçar.', palette: { background: '#d9ff3f', accent: '#4844ff', ink: '#121511' } },
];

// Z-176: capa social do link de selecao compartilhada com kit. Card unico pelo
// mesmo motivo da revista: o token guarda o kit, mas o card e fixo. O mapa de
// runtime e shared/socialImages.ts.
const kits = [
  { id: 'caixa', eyebrow: 'Kit da campanha', title: 'A caixa do seu kit', description: 'Uma caixa fechada com o nome do kit e o recado de quem montou. Toque para abrir.', palette: { background: '#d9ff3f', accent: '#4844ff', ink: '#121511' } },
];

// Z-212: capa social da pagina de aprovacao (/aprovar/:token). Card unico pelo
// mesmo motivo da revista: o token carrega a selecao, o card e fixo e nao leva
// nome de pessoa. O mapa de runtime e shared/socialImages.ts.
const approvals = [
  { id: 'capa', eyebrow: 'Para aprovar', title: 'Uma campanha pronta para decidir', description: 'O que é a campanha, quanto cada peça rende na rotina e quantas peças são — sem preço até o briefing.', palette: { background: '#111411', accent: '#ff8d80', ink: '#f7f4ea' } },
];

async function fontFace(family, file) {
  const buffer = await readFile(join(root, 'node_modules', '@fontsource', file));
  return `url(data:font/woff2;base64,${buffer.toString('base64')}) format('woff2')`;
}

function escapeHtml(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function cardHtml(card, fonts, siteLabel) {
  const { background, accent, ink } = card.palette;
  const size = card.size ?? { width: 1200, height: 630 };
  // O vertical (Z-092) tem mais altura: o texto cresce para ocupar a tela do
  // telefone sem encostar no rodape.
  const vertical = size.height > size.width;
  const scale = vertical ? 1.35 : 1;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8" /><style>
@font-face { font-family: 'Space Grotesk'; font-weight: 700; src: ${fonts.display}; }
@font-face { font-family: 'Space Grotesk'; font-weight: 500; src: ${fonts.displayMedium}; }
@font-face { font-family: 'Inter'; font-weight: 400; src: ${fonts.body}; }
@font-face { font-family: 'Inter'; font-weight: 600; src: ${fonts.bodySemi}; }
* { margin: 0; padding: 0; box-sizing: border-box; }
body { width: ${size.width}px; height: ${size.height}px; overflow: hidden; position: relative;
  background: ${background}; color: ${ink}; padding: ${vertical ? '96px 84px 88px' : '60px 72px 56px'};
  display: flex; flex-direction: column; justify-content: space-between;
  font-family: 'Inter', system-ui, sans-serif; }
.blob { position: absolute; border-radius: 50%; background: ${accent}; opacity: 0.18; }
.blob-a { width: 420px; height: 420px; top: -170px; right: -110px; }
.blob-b { width: 260px; height: 260px; bottom: -120px; right: 180px; opacity: 0.12; }
.top { display: flex; align-items: center; justify-content: space-between; position: relative; }
.wordmark { font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 23px;
  letter-spacing: 5px; text-transform: uppercase; }
.eyebrow { font-size: 17px; font-weight: 600; letter-spacing: 2.6px; text-transform: uppercase;
  border: 2px solid ${accent}; border-radius: 999px; padding: 10px 22px; }
main { position: relative; }
h1 { font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: ${Math.round(82 * scale)}px;
  line-height: 1.02; letter-spacing: -1.6px; max-width: ${vertical ? '920px' : '1000px'}; }
p { margin-top: 26px; font-size: ${Math.round(27 * scale)}px; line-height: 1.38; max-width: 880px; opacity: 0.86; }
footer { display: flex; align-items: center; justify-content: space-between; position: relative; }
.rule { width: 132px; height: 8px; background: ${accent}; border-radius: 999px; }
.site { font-size: 18px; letter-spacing: 1.6px; text-transform: uppercase; opacity: 0.72; }
</style></head><body>
<div class="blob blob-a"></div><div class="blob blob-b"></div>
<div class="top"><span class="wordmark">Promo Brindes</span><span class="eyebrow">${escapeHtml(card.eyebrow)}</span></div>
<main><h1>${escapeHtml(card.title)}</h1><p>${escapeHtml(card.description)}</p></main>
<footer><span class="rule"></span><span class="site">${siteLabel}</span></footer>
</body></html>`;
}

async function renderCards(context, list, prefix, siteLabel, fonts) {
  for (const card of list) {
    const size = card.size ?? { width: 1200, height: 630 };
    const page = await context.newPage();
    await page.setViewportSize(size);
    await page.setContent(cardHtml(card, fonts, siteLabel), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    // Os blobs decorativos são absolutos e passam da caixa de propósito; o que
    // não pode acontecer é o texto encostar no rodapé.
    const layout = await page.evaluate(() => {
      const box = (selector) => document.querySelector(selector)?.getBoundingClientRect();
      return { mainBottom: box('main')?.bottom ?? 0, footerTop: box('footer')?.top ?? 0 };
    });
    if (layout.mainBottom > layout.footerTop) throw new Error(`Textos vazam do card de ${card.id}: revise o tamanho da fonte.`);
    const target = join(outDir, `${prefix}-${card.id}.png`);
    await page.screenshot({ path: target, type: 'png' });
    await page.close();
    const { size: bytes } = await stat(target);
    console.log(`${prefix}-${card.id}.png ${(bytes / 1024).toFixed(1)}kB`);
  }
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const fonts = {
    display: await fontFace('Space Grotesk', 'space-grotesk/files/space-grotesk-latin-700-normal.woff2'),
    displayMedium: await fontFace('Space Grotesk', 'space-grotesk/files/space-grotesk-latin-500-normal.woff2'),
    body: await fontFace('Inter', 'inter/files/inter-latin-400-normal.woff2'),
    bodySemi: await fontFace('Inter', 'inter/files/inter-latin-600-normal.woff2'),
  };
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
    await renderCards(context, collections, 'colecao', catalogsSiteLabel, fonts);
    await renderCards(context, occasions, 'data', occasionsSiteLabel, fonts);
    await renderCards(context, magazines, 'revista', magazinesSiteLabel, fonts);
    await renderCards(context, campaigns, 'campanha', campaignsSiteLabel, fonts);
    await renderCards(context, kits, 'kit', kitsSiteLabel, fonts);
    await renderCards(context, approvals, 'aprovacao', approvalsSiteLabel, fonts);
  } finally {
    await browser.close();
  }
}

await main();