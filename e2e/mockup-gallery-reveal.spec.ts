import { deflateSync } from 'node:zlib';
import { expect, test, type Page } from '@playwright/test';
import { json, mockCatalog, novoTitular, signInByStorage } from './helpers/customerAccount';

/**
 * Miniaturas de "Meus mockups" em pontos: cada prévia salva se forma uma vez
 * quando aparece na tela, respeita "menos movimento" e nunca esconde a imagem
 * quando o servidor de arquivos recusa a leitura dos pixels (CORS).
 */
const titular = novoTitular('a1b2c3d4-0000-4000-8000-00000000a259', 'galeria@empresa.com');

function crc32(dados: Buffer): number {
  let crc = ~0;
  for (const byte of dados) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return ~crc >>> 0;
}

function bloco(tipo: string, dados: Buffer): Buffer {
  const corpo = Buffer.concat([Buffer.from(tipo, 'ascii'), dados]);
  const tamanho = Buffer.alloc(4);
  tamanho.writeUInt32BE(dados.length);
  const soma = Buffer.alloc(4);
  soma.writeUInt32BE(crc32(corpo));
  return Buffer.concat([tamanho, corpo, soma]);
}

/** PNG 240x240 de fundo branco com "produto" bege e "logo" verde: dá contorno de verdade. */
function previaSalva(): Buffer {
  const lado = 240;
  const linhas = Buffer.alloc(lado * (1 + lado * 3));
  for (let y = 0; y < lado; y += 1) {
    const inicio = y * (1 + lado * 3);
    for (let x = 0; x < lado; x += 1) {
      const logo = x >= 95 && x < 145 && y >= 115 && y < 165;
      const produto = x >= 50 && x < 190 && y >= 70 && y < 210;
      const cor = logo ? [31, 90, 82] : produto ? [214, 202, 176] : [255, 255, 255];
      linhas.set(cor, inicio + 1 + x * 3);
    }
  }
  const cabecalho = Buffer.alloc(13);
  cabecalho.writeUInt32BE(lado, 0);
  cabecalho.writeUInt32BE(lado, 4);
  cabecalho.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    bloco('IHDR', cabecalho),
    bloco('IDAT', deflateSync(linhas)),
    bloco('IEND', Buffer.alloc(0)),
  ]);
}

const MOCKUPS = [1, 2, 3].map((numero) => ({
  id: `2222222${numero}-2222-4222-8222-222222222222`,
  sku: `CAN-00${numero}`,
  area: { x: 30, y: 40, w: 30, h: 20 },
  logoAssetId: null,
  imageAssetId: `3333333${numero}-3333-4333-8333-333333333333`,
  imageUrl: `${titular.id}/reference/previa-${numero}.png`,
  imageAvailable: true,
  createdAt: '2026-12-20T12:00:00.000Z',
}));

async function abrirGaleria(page: Page, { cors }: { cors: boolean }) {
  await mockCatalog(page);
  for (const rpc of ['list_my_moments', 'list_my_kits', 'list_my_magazines', 'list_my_brand_kits', 'list_my_selections', 'get_my_customer_profile', 'claim_my_quote_requests']) {
    await page.route(`**/rest/v1/rpc/${rpc}`, (route) => json(route, []));
  }
  await page.route('**/rest/v1/rpc/get_my_quote_requests', (route) => json(route, { items: [], total: 0, page: 1, pageSize: 8 }));
  await page.route('**/rest/v1/rpc/list_my_mockups', (route) => json(route, { items: MOCKUPS }));
  const imagem = previaSalva();
  await page.route('**/storage/v1/object/sign/**', (route) => {
    const pedido = route.request();
    if (pedido.method() !== 'GET') {
      const caminho = new URL(pedido.url()).pathname.replace(/^.*\/storage\/v1/, '');
      return json(route, { signedURL: `${caminho}?token=teste` });
    }
    return route.fulfill({ contentType: 'image/png', body: imagem, headers: cors ? { 'access-control-allow-origin': '*' } : {} });
  });
  await signInByStorage(page, titular);
  await page.goto('/minha-conta');
  await expect(page.getByRole('heading', { name: 'Meus mockups' })).toBeVisible({ timeout: 15000 });
}

test('as miniaturas salvas se formam em pontos e depois mostram a imagem', async ({ page }) => {
  await abrirGaleria(page, { cors: true });
  const pontos = page.locator('canvas.mockup-gallery__reveal');
  const fotos = page.getByAltText(/^Prévia do mockup de/);
  await expect(fotos).toHaveCount(3, { timeout: 15000 });
  await page.getByRole('heading', { name: 'Meus mockups' }).scrollIntoViewIfNeeded();
  await expect(page.locator('canvas.mockup-gallery__reveal[data-playing]').first()).toBeVisible({ timeout: 10000 });
  await expect(pontos.first()).toHaveAttribute('aria-hidden', 'true');
  // O quadro de pontos cobre exatamente a miniatura, não o nome nem os botões.
  const [caixaPontos, caixaMiniatura] = [await pontos.first().boundingBox(), await page.locator('.mockup-gallery__thumb').first().boundingBox()];
  expect(Math.abs((caixaPontos?.width ?? 0) - (caixaMiniatura?.width ?? 1))).toBeLessThan(1);
  expect(Math.abs((caixaPontos?.height ?? 0) - (caixaMiniatura?.height ?? 1))).toBeLessThan(1);
  // Miniatura fora da tela (segunda linha no celular) espera a pessoa rolar até ela.
  await page.locator('.mockup-gallery__thumb').last().scrollIntoViewIfNeeded();
  await expect(pontos).toHaveCount(0, { timeout: 10000 });
  await expect(fotos.first()).toBeVisible();
  expect(await fotos.first().evaluate((foto: HTMLImageElement) => foto.naturalWidth)).toBe(240);
  // A prévia cabe inteira na miniatura (nada cortado), então os pontos caem em cima dela.
  const [caixaFoto, caixaFinal] = [await fotos.first().boundingBox(), await page.locator('.mockup-gallery__thumb').first().boundingBox()];
  expect(Math.abs((caixaFoto?.height ?? 0) - (caixaFinal?.height ?? 1))).toBeLessThan(1);
  expect(Math.abs((caixaFoto?.y ?? 0) - (caixaFinal?.y ?? 1))).toBeLessThan(1);
});

test('com "menos movimento" as miniaturas aparecem direto', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrirGaleria(page, { cors: true });
  const fotos = page.getByAltText(/^Prévia do mockup de/);
  await expect(fotos).toHaveCount(3, { timeout: 15000 });
  await expect(page.locator('canvas.mockup-gallery__reveal')).toHaveCount(0);
  await expect(fotos.first()).toBeVisible();
});

test('servidor de arquivos sem CORS: a imagem aparece mesmo assim, sem animação', async ({ page }) => {
  await abrirGaleria(page, { cors: false });
  const fotos = page.getByAltText(/^Prévia do mockup de/);
  await expect(fotos).toHaveCount(3, { timeout: 15000 });
  await page.locator('.mockup-gallery__thumb').last().scrollIntoViewIfNeeded();
  await expect(page.locator('canvas.mockup-gallery__reveal')).toHaveCount(0, { timeout: 10000 });
  await expect.poll(() => fotos.first().evaluate((foto: HTMLImageElement) => foto.naturalWidth), { timeout: 10000 }).toBe(240);
});
