import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Z-160: o bloco "combina com" so aparece quando o conteudo aponta para SKUs
// que existem. Um SKU que sai do catalogo deixaria a secao pela metade, entao
// esta varredura reprova antes de o site quebrar.

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pasta = path.join(raiz, 'content', 'produtos');

function fichas() {
  const mapa = new Map();
  for (const nome of readdirSync(pasta)) {
    if (!nome.endsWith('.json')) continue;
    const ficha = JSON.parse(readFileSync(path.join(pasta, nome), 'utf8'));
    mapa.set(ficha.sku, ficha);
  }
  return mapa;
}

test('todo SKU de combinaCom existe e nao aponta para si mesmo (Z-160)', () => {
  const mapa = fichas();
  const problemas = [];
  for (const [sku, ficha] of mapa) {
    for (const par of ficha.combinaCom ?? []) {
      if (par === sku) problemas.push(`${sku} combina com ele mesmo`);
      else if (!mapa.has(par)) problemas.push(`${sku} combina com ${par}, que nao tem ficha`);
    }
  }
  assert.deepEqual(problemas, []);
});

test('quem tem combinaCom tem pelo menos dois pares, senao o bloco some (Z-160)', () => {
  const curtos = [];
  for (const [sku, ficha] of fichas()) {
    const pares = ficha.combinaCom ?? [];
    if (pares.length && pares.length < 2) curtos.push(`${sku} lista ${pares.length} par`);
  }
  assert.deepEqual(curtos, []);
});
