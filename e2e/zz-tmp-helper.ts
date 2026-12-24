import { deflateSync } from 'node:zlib';
import { expect, type Page } from '@playwright/test';
import { mockCatalog } from './support/catalog-mocks';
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

/** PNG 240x240 de fundo branco com um "produto" bege no meio: dá contorno de verdade. */
function fotoDeProduto(): Buffer {
  const lado = 240;
  const linhas = Buffer.alloc(lado * (1 + lado * 3));
  for (let y = 0; y < lado; y += 1) {
    const inicio = y * (1 + lado * 3);
    for (let x = 0; x < lado; x += 1) {
      const produto = x >= 50 && x < 190 && y >= 70 && y < 210;
      const cor = produto ? [214, 202, 176] : [255, 255, 255];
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

const LOGO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR4nGM4IaCHFTEMLQkAvr9BgQuV42AAAAAASUVORK5CYII=';
export async function abrirPreviaParaCaptura(page: Page) {
  await mockCatalog(page);
  await page.route('**/images/product-placeholder.svg', (route) => route.fulfill({ contentType: 'image/png', body: fotoDeProduto() }));
  await page.addInitScript((logo) => {
    window.localStorage.setItem('pb:brand-kit-draft', JSON.stringify({ e: Date.now() + 86400000, v: JSON.stringify({
      name: 'Marca do teste',
      logoDataUrl: logo,
      logoWidth: 8,
      logoHeight: 8,
      backgroundRemoved: false,
      palette: [{ hex: '#c8102e' }],
      primary: { hex: '#c8102e' },
      secondary: null,
      rightsDeclared: true,
      savedAt: new Date().toISOString(),
    }) }));
  }, LOGO);
  await page.goto('/produto/mochila-executiva-sustentavel');
  const abrir = page.getByRole('button', { name: /Ver com minha marca/ }).first();
  await expect(abrir).toBeVisible({ timeout: 15000 });
  await abrir.click();
}
