// Z-069 ? o gerador de blurhash de texturas não pode publicar foto sem hash.
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { audit, collectTextures, readProducts } from '../scripts/generate-blurhashes.mjs';

async function withProducts(files, run) {
  const dir = await mkdtemp(path.join(tmpdir(), 'blurhash-'));
  try {
    for (const [name, data] of Object.entries(files)) await writeFile(path.join(dir, name), JSON.stringify(data), 'utf8');
    return await run(readProducts(dir));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test('conta texturas e denuncia as que estão sem blurhash', async () => {
  const products = await withProducts(
    {
      'A.json': { sku: 'A', texturas: [{ foto: 'produtos/A/1.jpg', alt: 'a' }, { foto: 'produtos/A/2.jpg', alt: 'b', blurhash: 'LEHV6nWB2yk8pyo0adR*.7kCMdnj' }] },
      'B.json': { sku: 'B', texturas: [{ foto: 'produtos/B/1.jpg', alt: 'c', blurhash: 'LEHV6nWB2yk8pyo0adR*.7kCMdnj' }] },
    },
    (loaded) => audit(loaded),
  );
  assert.equal(products.checked, 3);
  assert.equal(products.missing.length, 1);
  assert.equal(products.missing[0].texture.foto, 'produtos/A/1.jpg');
});

test('produto sem a camada de textura não conta', async () => {
  const products = await withProducts({ 'C.json': { sku: 'C' } }, (loaded) => audit(loaded));
  assert.deepEqual(products, { checked: 0, missing: [] });
});

test('collectTextures mantém o índice original da textura', async () => {
  const rows = await withProducts(
    { 'D.json': { sku: 'D', texturas: [{ foto: '1.jpg', alt: 'a' }, { foto: '2.jpg', alt: 'b' }] } },
    (loaded) => collectTextures(loaded),
  );
  assert.deepEqual(rows.map((row) => row.index), [0, 1]);
});
