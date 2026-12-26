// Z-169: "o produto convence?" — mesmo produto antes e depois da camada.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  collect,
  comparisonWindows,
  listLayeredProducts,
  parseArgs,
  renderTable,
  resolveProductIds,
} from '../scripts/metrics/convince.mjs';
import { validateProductSchema } from '../scripts/validate-product-content.mjs';

const SCHEMA = JSON.parse(readFileSync(path.join(process.cwd(), 'content/schema/produto.schema.json'), 'utf8'));

test('o esquema aceita a data da camada e recusa formato errado', () => {
  const base = { sku: '02469', atualizadoEm: '2026-12-15' };
  assert.deepEqual(validateProductSchema({ ...base, camadaNoArEm: '2026-12-17' }, SCHEMA), []);
  assert.ok(validateProductSchema({ ...base, camadaNoArEm: '17/12/2026' }, SCHEMA).some((e) => e.includes('camadaNoArEm')));
});

test('as janelas têm o mesmo tamanho, em semanas inteiras, sem o dia da publicação', () => {
  // 17/12 no ar; em 26/12 há 8 dias fechados depois (18 a 25): conta uma semana.
  const windows = comparisonWindows('2026-12-17', { now: new Date('2026-12-26T12:00:00Z') });
  assert.equal(windows.days, 7);
  assert.deepEqual(windows.before, { since: '2026-12-10T00:00:00.000Z', until: '2026-12-16T23:59:59.999Z' });
  assert.deepEqual(windows.after, { since: '2026-12-18T00:00:00.000Z', until: '2026-12-24T23:59:59.999Z' });
});

test('sem uma semana completa depois não há comparação, e o teto vale', () => {
  assert.equal(comparisonWindows('2026-12-17', { now: new Date('2026-12-24T23:00:00Z') }), null);
  assert.equal(comparisonWindows('2026-12-17', { now: new Date('2026-12-25T00:00:00Z') }).days, 7);
  assert.equal(comparisonWindows('2027-03-01', { now: new Date('2026-12-26T00:00:00Z') }), null);
  assert.equal(comparisonWindows('2026-12-17', { now: new Date('2027-06-01T00:00:00Z') }).days, 28);
});

test('lê a data da ficha e recusa data inexistente', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'z169-'));
  try {
    writeFileSync(path.join(dir, 'A-1.json'), JSON.stringify({ sku: 'A-1', camadaNoArEm: '2026-12-17' }));
    writeFileSync(path.join(dir, 'B-2.json'), JSON.stringify({ sku: 'B-2' }));
    assert.deepEqual(listLayeredProducts(dir), [{ sku: 'A-1', date: '2026-12-17' }, { sku: 'B-2', date: null }]);
    writeFileSync(path.join(dir, 'C-3.json'), JSON.stringify({ sku: 'C-3', camadaNoArEm: '2026-02-30' }));
    assert.throws(() => listLayeredProducts(dir), /C-3\.json.*2026-02-30/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('resolve o id do catálogo pelo SKU, seguindo o alias', async () => {
  let asked;
  const fetchImpl = async (url) => {
    asked = url;
    return { ok: true, json: async () => [{ id: 'uuid-1', sku: 'NOVO' }] };
  };
  const env = { CATALOG_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_teste' };
  const ids = await resolveProductIds(['VELHO'], { env, aliases: { VELHO: 'NOVO' }, fetchImpl });
  assert.deepEqual([...ids], [['VELHO', ['uuid-1']]]);
  assert.equal(asked.searchParams.get('sku'), 'in.("NOVO")');
  await assert.rejects(resolveProductIds(['A'], { env: {}, fetchImpl }), /chave publicável/);
});

test('cada consulta filtra o próprio produto, antes e depois; quem não dá para comparar não consulta', async () => {
  const calls = [];
  const client = {
    async get(endpoint, params) {
      calls.push({ endpoint, ...params });
      const after = params.since.startsWith('2026-12-18');
      return [
        { eventName: 'product_viewed', visitors: 40, count: 90 },
        { eventName: 'product_saved', visitors: after ? 8 : 4, count: 20 },
      ];
    },
  };
  const rows = await collect({
    client,
    products: [{ sku: 'A-1', date: '2026-12-17' }, { sku: 'B-2', date: null }, { sku: 'C-3', date: '2026-12-17' }],
    ids: new Map([['A-1', ['uuid-a']]]),
    now: new Date('2026-12-26T12:00:00Z'),
  });
  assert.equal(calls.length, 2);
  for (const call of calls) {
    assert.equal(call.endpoint, '/v1/query/web-analytics/events/aggregate');
    assert.match(call.filter, /eventData\/product_id in \('uuid-a'\)/);
  }
  // Visitantes, não ocorrências.
  assert.deepEqual(rows[0].before, { viewers: 40, savers: 4 });
  assert.deepEqual(rows[0].after, { viewers: 40, savers: 8 });
  assert.equal(rows[1].skipped, 'sem camadaNoArEm');
  assert.equal(rows[2].skipped, 'SKU fora do catálogo público');
  assert.match(renderTable(rows), /\| A-1 \| 2026-12-17 \| 7 \| 4\/40 \(10\.0%\) \| 8\/40 \(20\.0%\) \| \+10\.0 ponto\(s\) \|/);
});

test('com pouca gente numa das janelas a tabela não declara diferença', () => {
  const table = renderTable([{ sku: 'A-1', date: '2026-12-17', days: 7, before: { viewers: 2, savers: 0 }, after: { viewers: 50, savers: 5 } }]);
  assert.match(table, /amostra insuficiente/);
  assert.doesNotMatch(table, /ponto\(s\)/);
});

test('argumentos: padrão de 28 dias e nada de janela menor que uma semana', () => {
  assert.deepEqual(parseArgs([]), { days: 28, minViewers: 30 });
  assert.deepEqual(parseArgs(['--days', '14', '--min-viewers', '50']), { days: 14, minViewers: 50 });
  assert.throws(() => parseArgs(['--days', '3']), /pelo menos 7/);
  assert.throws(() => parseArgs(['--semana', '1']), /desconhecido/);
});
