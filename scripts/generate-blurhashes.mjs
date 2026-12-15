#!/usr/bin/env node
// Z-069 ? gera `blurhash` de cada textura em `content/produtos/<SKU>.json`.
// Roda local (Node >= 24, strip de tipos nativo importa src/lib/blurhash.ts).
// `--check` valida, sem rede e sem dependência: toda textura publicada precisa
// de hash; o modo de geração precisa de `sharp` para decodificar a foto.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_DIR = path.join(ROOT, 'content', 'produtos');
const SIZE = 32;

async function loadEncoder() {
  const module = await import('../src/lib/blurhash.ts');
  return module.encodeBlurhash;
}

export function readProducts(dir = CONTENT_DIR) {
  try {
    return readdirSync(dir).filter((name) => name.endsWith('.json')).map((name) => ({
      file: path.join(dir, name),
      data: JSON.parse(readFileSync(path.join(dir, name), 'utf8')),
    }));
  } catch {
    return [];
  }
}

/** Caminho em content/ vira arquivo real; URL remota precisa de `--remote`. */
function resolvePhoto(photo) {
  if (!photo) return null;
  if (/^https?:/i.test(photo)) return photo;
  return path.join(ROOT, 'content', photo);
}

async function photoPixels(photo, allowRemote) {
  const sharp = await import('sharp');
  const target = resolvePhoto(photo);
  if (!target) return null;
  const input = /^https?:/i.test(target) ? target : readFileSync(target);
  if (typeof input === 'string' && !allowRemote) return null;
  const buffer = await sharp.default(input).resize(SIZE, SIZE, { fit: 'inside' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { pixels: new Uint8ClampedArray(buffer.data), width: buffer.info.width, height: buffer.info.height };
}

export function collectTextures(products = readProducts()) {
  const rows = [];
  for (const { file, data } of products) {
    for (const [index, texture] of (data.texturas ?? []).entries()) {
      rows.push({ file, data, index, texture });
    }
  }
  return rows;
}

/** Texturas publicadas que ainda não têm hash ? erro de build, não aviso. */
export function audit(products = readProducts()) {
  const rows = collectTextures(products);
  return { checked: rows.length, missing: rows.filter(({ texture }) => !texture.blurhash) };
}

function check() {
  const { checked, missing } = audit();
  if (missing.length) {
    for (const { file, index } of missing) console.error(`sem blurhash: ${path.relative(ROOT, file)} texturas[${index}]`);
    console.error(`${missing.length} textura(s) sem blurhash de ${checked}. Rode sem --check depois de instalar sharp.`);
    process.exitCode = 1;
    return;
  }
  console.log(`blurhash: ${checked} textura(s) conferida(s)`);
}

async function generate(allowRemote) {
  const encodeBlurhash = await loadEncoder();
  const rows = collectTextures();
  if (!rows.length) {
    console.log('blurhash: nenhum produto em content/produtos, nada a gerar');
    return;
  }
  let updated = 0;
  for (const { data, index, texture } of rows) {
    const photo = await photoPixels(texture.foto, allowRemote);
    if (!photo) {
      console.warn(`pulado (URL remota sem --remote): ${texture.foto}`);
      continue;
    }
    const hash = encodeBlurhash(photo.pixels, photo.width, photo.height, 4, 3);
    if (!hash) continue;
    if (data.texturas[index].blurhash !== hash) {
      data.texturas[index].blurhash = hash;
      updated += 1;
    }
  }
  const byFile = new Map();
  for (const { file, data } of collectTextures()) byFile.set(file, data);
  for (const [file, data] of byFile) writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
  console.log(`blurhash: ${updated} hash(es) atualizado(s) em ${byFile.size} arquivo(s)`);
}

export async function main(argv = process.argv.slice(2)) {
  if (argv.includes('--check')) {
    check();
    return;
  }
  try {
    await generate(argv.includes('--remote'));
  } catch (error) {
    if (error?.code === 'ERR_MODULE_NOT_FOUND' || /Cannot find package 'sharp'/.test(String(error?.message))) {
      console.error('sharp não instalado. Rode `npm i -D sharp` (só local, não entra no bundle) e repita.');
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
