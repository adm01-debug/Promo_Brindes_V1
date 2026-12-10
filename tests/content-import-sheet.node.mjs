import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseSheet, rowToProduct } from '../scripts/content/import-sheet.mjs';

const header = 'sku;atualizadoEm;seo_titulo;texturas;tecnicas;indice_valor;indice_fonte;area_x;area_y;area_w;area_h';

test('le a planilha modelo publicada no repositorio', () => {
  const sheet = readFileSync('content/planilha-modelo.csv', 'utf8');
  const rows = parseSheet(sheet);
  assert.equal(rows.length, 1);
  const product = rowToProduct(rows[0]);
  assert.equal(product.sku, '02469');
  assert.equal(product.areaLogo.w, 36);
  assert.deepEqual(product.combinaCom, ['02470', '03112']);
  assert.equal(product.texturas[0].alt, 'Capa de PU com grão fino');
  assert.equal(product.tecnicas[0].serveParaLogoPequeno, true);
});

test('campo vazio sai do JSON em vez de virar string vazia', () => {
  const sheet = `${header}\n00001;2026-12-15;;;;4;asi;;;;\n`;
  const product = rowToProduct(parseSheet(sheet)[0]);
  assert.equal('seo' in product, false);
  assert.equal('texturas' in product, false);
  // areaLogo so existe quando alguma dimensao foi preenchida.
  assert.equal('areaLogo' in product, false);
});

test('reprova SKU sem data e indice sem fonte', () => {
  assert.throws(() => rowToProduct({ sku: '1' }), /atualizadoEm/);
  assert.throws(
    () => rowToProduct({ sku: '00002', atualizadoEm: '2026-12-15', indice_valor: '4' }),
    /indiceDeUso precisa de fonte/,
  );
});

test('lista composta usa | e aceita planilha separada por virgula', () => {
  const rows = parseSheet('sku,atualizadoEm,combina_com\n00003,2026-12-15,00004|00005\n');
  assert.deepEqual(rowToProduct(rows[0]).combinaCom, ['00004', '00005']);
});

test('escreve um arquivo por SKU no diretorio de saida', async () => {
  const { importSheet } = await import('../scripts/content/import-sheet.mjs');
  const dir = mkdtempSync(path.join(tmpdir(), 'conteudo-'));
  const sheet = path.join(dir, 'planilha.csv');
  writeFileSync(sheet, `${header}\n00009;2026-12-15;Titulo;;;;;;;\n`, 'utf8');
  const out = path.join(dir, 'produtos');
  const written = importSheet(sheet, out);
  assert.equal(written.length, 1);
  const generated = JSON.parse(readFileSync(written[0], 'utf8'));
  assert.equal(generated.sku, '00009');
  assert.equal(generated.seo.titulo, 'Titulo');
});
