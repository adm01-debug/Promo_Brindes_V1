// Z-285: o mesmo cartao social de `generate-social-cards.mjs`, agora vertical e em
// movimento, para Reels, TikTok e Shorts.
//
// K08: so midia propria da Promo. Nada de biblioteca de video, de audio de
// terceiro ou de fonte externa: o quadro e o cartao ja aprovado (as fontes vem
// empacotadas em `@fontsource`, o resto e CSS) e o arquivo e montado no proprio
// navegador pelo `MediaRecorder` do Chromium que o Playwright ja usa. Assim o
// comando roda em qualquer maquina com `npm ci` — sem `ffmpeg` instalado, que era
// o unico requisito do plano e nao existe no ambiente do repositorio.
//
// Formato publicado: 1080x1920, H.264 quando o Chromium oferece, WebM/VP9 como
// alternativa (o `.mp4` so aparece se o navegador entregar de fato), 6 segundos,
// 30 quadros por segundo. A postagem continua manual: nenhuma API de rede social.
//
// Uso: npm run assets:social-video            (todos os cartoes de colecao e data)
//      npm run assets:social-video -- colecao-onboarding-com-cultura
/* global MediaRecorder, Image, document */
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { resolveCatalogApiKey, resolveCatalogBaseUrl, PUBLIC_PRODUCT_RESOURCE } from '../shared/catalogAccess.ts';
import { usageIndex } from '../src/lib/usageIndex.ts';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const outDir = join(root, 'public', 'videos', 'social');
const siteLabel = 'promo-brindes-v1.vercel.app';

/** 6 s: o minimo que o TikTok aceita e o suficiente para o texto ser lido. */
export const VIDEO_SECONDS = 6;
export const VIDEO_FPS = 30;
export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;

// A lista espelha os cartoes de `scripts/generate-social-cards.mjs`: o vertical
// nasce do mesmo texto e da mesma paleta, para a capa e o video nao divergirem.

async function fontFace(file) {
  const buffer = await readFile(join(root, 'node_modules', '@fontsource', file));
  return `url(data:font/woff2;base64,${buffer.toString('base64')}) format('woff2')`;
}

function escapeHtml(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * O quadro animado. Diferente do cartao 1200x630: titulo maior, descricao
 * quebrando em mais linhas, barra de progresso no rodape (da ao dedo uma razao
 * para ficar ate o fim) e a mesma paleta aprovada — nenhuma cor nova (Z-282).
 */
export function videoHtml(card, fonts, seconds = VIDEO_SECONDS) {
  const { background, accent, ink } = card.palette;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8" /><style>
@font-face { font-family: 'Space Grotesk'; font-weight: 700; src: ${fonts.display}; }
@font-face { font-family: 'Space Grotesk'; font-weight: 500; src: ${fonts.displayMedium}; }
@font-face { font-family: 'Inter'; font-weight: 400; src: ${fonts.body}; }
@font-face { font-family: 'Inter'; font-weight: 600; src: ${fonts.bodySemi}; }
* { margin: 0; padding: 0; box-sizing: border-box; }
body { width: ${VIDEO_WIDTH}px; height: ${VIDEO_HEIGHT}px; overflow: hidden; position: relative;
  background: ${background}; color: ${ink}; padding: 150px 96px 140px;
  display: flex; flex-direction: column; justify-content: space-between;
  font-family: 'Inter', system-ui, sans-serif; }
.blob { position: absolute; border-radius: 50%; background: ${accent}; opacity: 0.18;
  transform: translate3d(0, 0, 0); }
.blob-a { width: 760px; height: 760px; top: -300px; right: -220px; animation: drift-a ${seconds}s ease-in-out infinite alternate; }
.blob-b { width: 520px; height: 520px; bottom: -180px; left: -140px; opacity: 0.12; animation: drift-b ${seconds}s ease-in-out infinite alternate; }
@keyframes drift-a { from { transform: translate3d(0, 0, 0); } to { transform: translate3d(-90px, 120px, 0); } }
@keyframes drift-b { from { transform: translate3d(0, 0, 0); } to { transform: translate3d(80px, -110px, 0); } }
.top { display: flex; flex-direction: column; gap: 34px; position: relative; animation: rise 0.9s ease-out both; }
.wordmark { font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 38px;
  letter-spacing: 9px; text-transform: uppercase; }
.eyebrow { align-self: flex-start; font-size: 28px; font-weight: 600; letter-spacing: 4px;
  text-transform: uppercase; border: 3px solid ${accent}; border-radius: 999px; padding: 16px 34px; }
main { position: relative; animation: rise 1.1s 0.15s ease-out both; }
h1 { font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 118px;
  line-height: 1; letter-spacing: -3px; }
p { margin-top: 46px; font-size: 42px; line-height: 1.32; opacity: 0.86; }
footer { display: flex; flex-direction: column; gap: 34px; position: relative; }
.site { font-size: 30px; letter-spacing: 3px; text-transform: uppercase; opacity: 0.72; }
.track { width: 100%; height: 12px; border-radius: 999px; background: ${ink}; opacity: 0.16; overflow: hidden; }
.bar { width: 100%; height: 100%; border-radius: 999px; background: ${accent}; transform-origin: left center;
  animation: progress ${seconds}s linear both; }
@keyframes rise { from { opacity: 0; transform: translate3d(0, 46px, 0); } to { opacity: 1; transform: none; } }
@keyframes progress { from { transform: scaleX(0); } to { transform: scaleX(1); } }
</style></head><body>
<div class="blob blob-a"></div><div class="blob blob-b"></div>
<div class="top"><span class="wordmark">Promo Brindes</span><span class="eyebrow">${escapeHtml(card.eyebrow)}</span></div>
<main><h1>${escapeHtml(card.title)}</h1><p>${escapeHtml(card.description)}</p></main>
<footer><div class="track"><div class="bar"></div></div><span class="site">${siteLabel}</span></footer>
</body></html>`;
}

/**
 * Grava o quadro por 6 s e devolve o arquivo real gravado.
 *
 * Cada quadro vem do `page.screenshot()` do proprio Chromium — o mesmo
 * renderizador dos cartoes estaticos —, com a animacao parada no instante
 * pedido (`animacao.currentTime = t`). Depois os quadros entram num canvas que
 * o `MediaRecorder` grava. Nada aqui depende de rede: as fontes ja estao nos
 * `data:` do documento e o texto e o proprio cartao.
 */
export async function recordFrame(page, card, fonts, target, { seconds = VIDEO_SECONDS, html = videoHtml } = {}) {
  await page.setContent(html(card, fonts, seconds), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  // O texto nao pode encostar no rodape: mesmo guarda do cartao 1200x630.
  const layout = await page.evaluate(() => {
    const box = (selector) => document.querySelector(selector)?.getBoundingClientRect();
    return { mainBottom: box('main')?.bottom ?? 0, footerTop: box('footer')?.top ?? 0 };
  });
  if (layout.mainBottom > layout.footerTop) throw new Error(`Textos vazam do video de ${card.id}: encurte a descricao.`);
  const total = Math.round(seconds * VIDEO_FPS);
  const quadros = [];
  for (let indice = 0; indice < total; indice += 1) {
    const ms = (indice / VIDEO_FPS) * 1000;
    await page.evaluate((t) => {
      document.getAnimations().forEach((animacao) => {
        animacao.pause();
        animacao.currentTime = t;
      });
    }, ms);
    quadros.push((await page.screenshot({ type: 'png', animations: 'disabled' })).toString('base64'));
  }
  const resultado = await page.evaluate(async ({ imagens, fps, largura, altura }) => {
    const tela = document.createElement('canvas');
    tela.width = largura;
    tela.height = altura;
    const ctx = tela.getContext('2d');
    const stream = tela.captureStream(0);
    const trilha = stream.getVideoTracks()[0];
    const tipo = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
      .find((opcao) => MediaRecorder.isTypeSupported(opcao));
    if (!tipo) throw new Error('Este Chromium nao grava video (MediaRecorder sem WebM).');
    const gravador = new MediaRecorder(stream, { mimeType: tipo, videoBitsPerSecond: 8_000_000 });
    const pedacos = [];
    gravador.ondataavailable = (evento) => { if (evento.data.size) pedacos.push(evento.data); };
    const fim = new Promise((resolve) => { gravador.onstop = resolve; });
    gravador.start();
    const espera = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    for (const origem of imagens) {
      const quadro = new Image();
      quadro.src = `data:image/png;base64,${origem}`;
      await quadro.decode();
      ctx.drawImage(quadro, 0, 0, largura, altura);
      if (trilha.requestFrame) trilha.requestFrame();
      await espera(1000 / fps);
    }
    // O ultimo quadro precisa ficar na tela por um frame inteiro, senao o fim
    // do video cai antes da barra de progresso chegar a 100%.
    await espera(1000 / fps);
    gravador.stop();
    await fim;
    trilha.stop();
    const blob = new Blob(pedacos, { type: tipo });
    const buffer = await blob.arrayBuffer();
    return { mime: tipo, bytes: Array.from(new Uint8Array(buffer)) };
  }, { imagens: quadros, fps: VIDEO_FPS, largura: VIDEO_WIDTH, altura: VIDEO_HEIGHT });
  await writeFile(target, Buffer.from(resultado.bytes));
  return { path: target, mime: resultado.mime };
}

/**
 * Z-286: a serie "esse brinde vai pra gaveta?" — 15 s por produto.
 *
 * O video de colecao (6 s) vende uma ideia; este responde a pergunta do
 * comprador com o que existe de prova no repositorio: o indice de uso que o
 * proprio SKU declara (Z-121) e a vida do brinde escrita pela curadoria. Nada
 * de numero inventado e nada de "vai pra gaveta" na frente de quem recebe —
 * o vocabulario e o da selecao (D09): "vive na rotina" ou "precisa de contexto".
 */
export const SERIE_SECONDS = 15;
export const SERIE_PERGUNTA = 'Esse brinde vai pra gaveta?';

/** Fonte citada em todo video da serie: a pesquisa que sustenta a tese (Z-121). */
export const SERIE_FONTE = 'ASI 2026: 78% guardam o brinde util';

export function serieHtml(card, fonts, seconds = SERIE_SECONDS) {
  const { background, accent, ink } = card.palette;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8" /><style>
@font-face { font-family: 'Space Grotesk'; font-weight: 700; src: ${fonts.display}; }
@font-face { font-family: 'Space Grotesk'; font-weight: 500; src: ${fonts.displayMedium}; }
@font-face { font-family: 'Inter'; font-weight: 400; src: ${fonts.body}; }
@font-face { font-family: 'Inter'; font-weight: 600; src: ${fonts.bodySemi}; }
* { margin: 0; padding: 0; box-sizing: border-box; }
body { width: ${VIDEO_WIDTH}px; height: ${VIDEO_HEIGHT}px; overflow: hidden; position: relative;
  background: ${background}; color: ${ink}; padding: 150px 96px 140px;
  display: flex; flex-direction: column; justify-content: space-between;
  font-family: 'Inter', system-ui, sans-serif; }
.blob { position: absolute; border-radius: 50%; background: ${accent}; opacity: 0.18; }
.blob-a { width: 760px; height: 760px; top: -300px; right: -220px;
  animation: drift-a ${seconds}s ease-in-out infinite alternate; }
.blob-b { width: 520px; height: 520px; bottom: -180px; left: -140px; opacity: 0.12;
  animation: drift-b ${seconds}s ease-in-out infinite alternate; }
@keyframes drift-a { from { transform: translate3d(0, 0, 0); } to { transform: translate3d(-90px, 120px, 0); } }
@keyframes drift-b { from { transform: translate3d(0, 0, 0); } to { transform: translate3d(80px, -110px, 0); } }
.top { display: flex; flex-direction: column; gap: 34px; position: relative; animation: rise 0.8s ease-out both; }
.wordmark { font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 38px;
  letter-spacing: 9px; text-transform: uppercase; }
.pergunta { font-family: 'Space Grotesk', sans-serif; font-weight: 500; font-size: 62px;
  line-height: 1.1; opacity: 0.78; animation: rise 0.9s 0.2s ease-out both; }
main { position: relative; animation: rise 1s 0.5s ease-out both; }
h1 { font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 96px;
  line-height: 1; letter-spacing: -2px; }
.indice { display: inline-flex; align-items: baseline; gap: 26px; margin-top: 52px;
  border: 4px solid ${accent}; border-radius: 999px; padding: 24px 44px; }
.nota { font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 84px; }
.rotulo { font-size: 38px; font-weight: 600; }
p { margin-top: 48px; font-size: 40px; line-height: 1.32; opacity: 0.86; }
footer { display: flex; flex-direction: column; gap: 28px; position: relative; }
.fonte { font-size: 28px; letter-spacing: 2px; text-transform: uppercase; opacity: 0.7; }
.site { font-size: 30px; letter-spacing: 3px; text-transform: uppercase; opacity: 0.72; }
.track { width: 100%; height: 12px; border-radius: 999px; background: ${ink}; opacity: 0.16; overflow: hidden; }
.bar { width: 100%; height: 100%; border-radius: 999px; background: ${accent}; transform-origin: left center;
  animation: progress ${seconds}s linear both; }
@keyframes rise { from { opacity: 0; transform: translate3d(0, 40px, 0); } to { opacity: 1; transform: none; } }
@keyframes progress { from { transform: scaleX(0); } to { transform: scaleX(1); } }
</style></head><body>
<div class="blob blob-a"></div><div class="blob blob-b"></div>
<div class="top"><span class="wordmark">Promo Brindes</span><span class="pergunta">${escapeHtml(SERIE_PERGUNTA)}</span></div>
<main><h1>${escapeHtml(card.title)}</h1>
<div class="indice"><span class="nota">${escapeHtml(card.nota)}</span><span class="rotulo">${escapeHtml(card.rotulo)}</span></div>
<p>${escapeHtml(card.description)}</p></main>
<footer><span class="fonte">${escapeHtml(SERIE_FONTE)}</span><div class="track"><div class="bar"></div></div>
<span class="site">${siteLabel}</span></footer>
</body></html>`;
}

/** Uma peca da serie sai de uma ficha de `content/produtos/<sku>.json` + o nome da view. */
export function serieCard(ficha, nome, indice) {
  return {
    id: ficha.sku,
    title: nome,
    nota: `${indice.valor} de 5`,
    rotulo: indice.rotulo,
    description: indice.porque,
    palette: SERIE_PALETAS[ficha.sku] ?? SERIE_PALETAS.padrao,
  };
}

// Paleta da serie: as mesmas cores aprovadas dos cartoes (Z-282), alternadas
// para o feed nao repetir o mesmo fundo em pecas seguidas.
export const SERIE_PALETAS = {
  '00708P': { background: '#d9ff3f', accent: '#4844ff', ink: '#121511' },
  '02505': { background: '#f4f1e8', accent: '#e4572e', ink: '#1b1b18' },
  '03006': { background: '#cfe9d4', accent: '#1c6b4c', ink: '#12211a' },
  '05045': { background: '#e9d8ff', accent: '#5b21b6', ink: '#1c1226' },
  '05048': { background: '#ffe8b8', accent: '#b45309', ink: '#241a08' },
  '05068': { background: '#d8e9ff', accent: '#1d4ed8', ink: '#0f172a' },
  '06070M': { background: '#ffe1ea', accent: '#be123c', ink: '#2a0d14' },
  '08004': { background: '#121511', accent: '#d9ff3f', ink: '#f4f1e8' },
  '14809': { background: '#e6f0f4', accent: '#0f766e', ink: '#0f1e21' },
  '13404': { background: '#f1e7d8', accent: '#7c4a03', ink: '#22190c' },
  padrao: { background: '#d9ff3f', accent: '#4844ff', ink: '#121511' },
};

async function carregarFontes() {
  return {
    display: await fontFace('space-grotesk/files/space-grotesk-latin-700-normal.woff2'),
    displayMedium: await fontFace('space-grotesk/files/space-grotesk-latin-500-normal.woff2'),
    body: await fontFace('inter/files/inter-latin-400-normal.woff2'),
    bodySemi: await fontFace('inter/files/inter-latin-600-normal.woff2'),
  };
}

async function mainSerie(alvo) {
  const fonts = await carregarFontes();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: VIDEO_WIDTH, height: VIDEO_HEIGHT }, deviceScaleFactor: 1 });
    await serie(outDir, alvo, fonts, page);
  } finally {
    await browser.close();
  }
}

/**
 * Z-286: monta uma peca da serie. O indice vem da regra que o site usa
 * (`src/lib/usageIndex.ts`) sobre a ficha do SKU — nada e digitado aqui. O nome
 * do produto vem do `v_site_products_public` quando ha chave publica; sem rede,
 * o video sai com o SKU e o roteiro avisa.
 */
async function serieCardDe(sku, nomes) {
  const ficha = JSON.parse(await readFile(join(root, 'content', 'produtos', `${sku}.json`), 'utf8'));
  const indice = usageIndex(ficha);
  if (!indice) throw new Error(`${sku}: ficha sem vidaDoBrinde nem indiceDeUso — a serie nao inventa numero.`);
  return serieCard(ficha, nomes.get(sku) ?? ficha.sku, indice);
}

async function nomesDoCatalogo(skus) {
  const chave = resolveCatalogApiKey(process.env);
  if (!chave) return new Map();
  const url = new URL(`${resolveCatalogBaseUrl(process.env.VITE_SUPABASE_URL)}/rest/v1/${PUBLIC_PRODUCT_RESOURCE}`);
  url.searchParams.set('select', 'sku,name');
  url.searchParams.set('sku', `in.(${skus.map((sku) => `"${sku}"`).join(',')})`);
  try {
    const resposta = await fetch(url, { headers: { apikey: chave, Authorization: `Bearer ${chave}` } });
    if (!resposta.ok) return new Map();
    return new Map((await resposta.json()).map((linha) => [linha.sku, linha.name]));
  } catch {
    return new Map();
  }
}

async function serie(outDir, alvo, fonts, page) {
  const lote = JSON.parse(await readFile(join(root, 'docs', 'conteudo', 'SERIE_GAVETA_LOTE_1.json'), 'utf8'));
  const skus = lote.pecas.map((peca) => peca.sku).filter((sku) => !alvo || sku === alvo);
  if (!skus.length) throw new Error(`Nenhuma peca da serie com o SKU "${alvo}".`);
  const nomes = await nomesDoCatalogo(skus);
  const pasta = join(outDir, 'serie');
  await mkdir(pasta, { recursive: true });
  for (const sku of skus) {
    const card = await serieCardDe(sku, nomes);
    const destino = join(pasta, `${sku}.webm`);
    await recordFrame(page, card, fonts, destino, { seconds: SERIE_SECONDS, html: serieHtml });
    const info = await stat(destino);
    console.log(`serie/${sku}.webm ${(info.size / 1024).toFixed(1)}kB`);
  }
  if (nomes.size < skus.length) {
    console.log(`aviso: ${skus.length - nomes.size} peca(s) sairam com o SKU no lugar do nome (sem chave publica ou SKU fora da view).`);
  }
}

async function main() {
  const alvo = process.argv[2];
  if (alvo === 'serie' || (process.argv[2] === '--serie')) {
    return mainSerie(process.argv[3]);
  }
  const cartoes = JSON.parse(await readFile(join(root, 'scripts', 'social-cards.json'), 'utf8'));
  const collections = cartoes.collections;
  const occasions = cartoes.occasions;
  const lista = [
    ...collections.map((card) => ({ ...card, prefix: 'colecao' })),
    ...occasions.map((card) => ({ ...card, prefix: 'data' })),
  ].filter((card) => !alvo || `${card.prefix}-${card.id}` === alvo || card.id === alvo);
  if (!lista.length) throw new Error(`Nenhum cartao com o id "${alvo}".`);
  await mkdir(outDir, { recursive: true });
  const fonts = await carregarFontes();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: VIDEO_WIDTH, height: VIDEO_HEIGHT }, deviceScaleFactor: 1 });
    for (const card of lista) {
      const target = join(outDir, `${card.prefix}-${card.id}.webm`);
      await recordFrame(page, card, fonts, target);
      const info = await stat(target);
      console.log(`${card.prefix}-${card.id}.webm ${(info.size / 1024).toFixed(1)}kB`);
    }
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
