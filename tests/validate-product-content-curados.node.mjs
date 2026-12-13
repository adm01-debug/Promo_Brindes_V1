import { strict as assert } from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { readCurados, checkCuradosPresence } from '../scripts/validate-product-content.mjs';

function fixture(t, content) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'curados-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'curados.json');
  fs.writeFileSync(file, content, 'utf8');
  return file;
}

const viewFetch = (skus) => async () => ({ ok: true, json: async () => skus.map((sku) => ({ sku })) });

// O cache da conferencia e por SKU e TTL de 1h: o teste grava num diretorio proprio
// para nao reaproveitar (nem sujar) o cache real entre execucoes do `check`.
function tmpCache(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'curados-cache-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return path.join(dir, 'cache.json');
}

test('Z-066: curadoria bem formada vira lista de SKUs sem erro', (t) => {
  const file = fixture(t, JSON.stringify({ skus: ['caneca-x', 'caderno-y'] }));
  const { skus, errors } = readCurados(file);
  assert.deepEqual(skus, ['caneca-x', 'caderno-y']);
  assert.deepEqual(errors, []);
});

test('Z-066: SKU repetido e posicao vazia reprovam a curadoria', (t) => {
  const file = fixture(t, JSON.stringify({ skus: ['caneca-x', 'caneca-x', '  '] }));
  const { skus, errors } = readCurados(file);
  assert.deepEqual(skus, ['caneca-x']);
  assert.equal(errors.length, 2);
});

test('Z-066: formato diferente de {"skus": [...]} e JSON invalido reprovam', (t) => {
  assert.equal(readCurados(fixture(t, JSON.stringify({ itens: [] }))).errors.length, 1);
  assert.equal(readCurados(fixture(t, '{')).errors.length, 1);
});

test('Z-066: SKU que nao existe na view publica e erro, nao aviso', async (t) => {
  process.env.VITE_SUPABASE_URL = 'https://example.supabase.co';
  process.env.CATALOG_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test';
  const result = await checkCuradosPresence(['caneca-x', 'sumiu'], {}, { fetchImpl: viewFetch(['caneca-x']), cacheFile: tmpCache(t) });
  assert.equal(result.errors.length, 1);
  assert.match(result.errors[0], /sumiu/);
});

test('Z-066: sem chave da view a conferencia da curadoria vira aviso', async (t) => {
  const saved = { url: process.env.VITE_SUPABASE_URL, key: process.env.CATALOG_SUPABASE_PUBLISHABLE_KEY };
  delete process.env.VITE_SUPABASE_URL;
  delete process.env.CATALOG_SUPABASE_PUBLISHABLE_KEY;
  delete process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const result = await checkCuradosPresence(['caneca-x'], {}, { fetchImpl: viewFetch([]), cacheFile: tmpCache(t) });
  assert.deepEqual(result.errors, []);
  assert.match(result.warnings[0], /pulada/);
  if (saved.url) process.env.VITE_SUPABASE_URL = saved.url;
  if (saved.key) process.env.CATALOG_SUPABASE_PUBLISHABLE_KEY = saved.key;
});
