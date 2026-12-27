#!/usr/bin/env node
/**
 * Z-169: "o produto convence?" sem viés.
 *
 * Compara o MESMO produto antes e depois de ganhar a camada editorial, nunca os
 * produtos curados com o resto do catálogo (os curados já são os mais fortes, e
 * a diferença seria da escolha, não da camada). A data da troca é o campo
 * `camadaNoArEm` de `content/produtos/<SKU>.json`.
 *
 * Definição completa: docs/metricas/linha-de-base-2026-12.md, seção 8.
 *
 *   taxa = visitantes com product_saved ÷ visitantes com product_viewed
 *
 * As duas janelas têm o mesmo tamanho, em semanas inteiras (mesma composição de
 * dias da semana), e o dia da publicação fica fora das duas.
 *
 * Uso: node scripts/metrics/convince.mjs [--days 28] [--min-viewers 30]
 * Ambiente: VERCEL_ANALYTICS_TOKEN, VERCEL_PROJECT_ID, VERCEL_TEAM_ID e a chave
 * publicável do catálogo (CATALOG_SUPABASE_PUBLISHABLE_KEY ou
 * VITE_SUPABASE_PUBLISHABLE_KEY). Só imprime a tabela; não grava nada.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from './weekly.mjs';
import { PUBLIC_PRODUCT_RESOURCE, resolveCatalogApiKey, resolveCatalogBaseUrl } from '../../shared/catalogAccess.ts';
import { parseLocalDate } from '../../shared/dates.ts';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PRODUCTS_DIR = path.join(ROOT, 'content', 'produtos');
const ALIASES_PATH = path.join(ROOT, 'content', 'aliases.json');
const DAY_MS = 86_400_000;

export const DEFAULT_DAYS = 28;
/** Piso de leitura, não meta: abaixo disso uma pessoa a mais muda a taxa em vários pontos. */
export const DEFAULT_MIN_VIEWERS = 30;

export function parseArgs(argv) {
  const args = { days: DEFAULT_DAYS, minViewers: DEFAULT_MIN_VIEWERS };
  for (let index = 0; index < argv.length; index += 2) {
    const key = { '--days': 'days', '--min-viewers': 'minViewers' }[argv[index]];
    if (!key) throw new Error(`argumento desconhecido: ${argv[index]}`);
    const value = Number(argv[index + 1]);
    if (!Number.isInteger(value) || value < 1) throw new Error(`${argv[index]} precisa ser um inteiro positivo`);
    args[key] = value;
  }
  if (args.days < 7) throw new Error('--days precisa ser de pelo menos 7 (uma semana inteira)');
  return args;
}

/** Fichas de `content/produtos/` com a data em que a camada entrou no ar (ou `null`). */
export function listLayeredProducts(dir = PRODUCTS_DIR) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => {
      const product = JSON.parse(readFileSync(path.join(dir, name), 'utf8'));
      const date = product.camadaNoArEm ?? null;
      if (date !== null && !parseLocalDate(date)) {
        throw new Error(`${name}: camadaNoArEm "${date}" não é uma data AAAA-MM-DD`);
      }
      return { sku: product.sku, date };
    });
}

/**
 * Janelas em UTC (o fuso do painel) em volta do dia da publicação. Só conta dia
 * fechado: o "depois" encurta até a última semana completa e o "antes" encurta
 * junto. Devolve `null` enquanto não houver uma semana inteira depois.
 */
export function comparisonWindows(date, { now = new Date(), days = DEFAULT_DAYS } = {}) {
  const launch = Date.parse(`${date}T00:00:00.000Z`);
  const today = Math.floor(now.getTime() / DAY_MS) * DAY_MS;
  const completeAfter = Math.max(0, Math.round((today - launch) / DAY_MS) - 1);
  const size = Math.floor(Math.min(days, completeAfter) / 7) * 7;
  if (size < 7) return null;
  const window = (start) => ({
    since: new Date(start).toISOString(),
    until: new Date(start + size * DAY_MS - 1).toISOString(),
  });
  return { days: size, before: window(launch - size * DAY_MS), after: window(launch + DAY_MS) };
}

/** SKU -> ids do catálogo: os eventos levam o id do produto, a ficha leva o SKU. */
export async function resolveProductIds(skus, { env = process.env, aliases = {}, fetchImpl = fetch } = {}) {
  const key = resolveCatalogApiKey(env);
  if (!key) throw new Error('chave publicável do catálogo ausente (CATALOG_SUPABASE_PUBLISHABLE_KEY)');
  const current = new Map(skus.map((sku) => [aliases[sku] ?? sku, sku]));
  const list = [...current.keys()].map((sku) => `"${sku.replaceAll('"', '')}"`).join(',');
  const url = new URL(`/rest/v1/${PUBLIC_PRODUCT_RESOURCE}`, resolveCatalogBaseUrl(env.VITE_SUPABASE_URL));
  url.searchParams.set('select', 'id,sku');
  url.searchParams.set('sku', `in.(${list})`);
  const response = await fetchImpl(url, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  if (!response.ok) throw new Error(`catálogo respondeu HTTP ${response.status}`);
  const ids = new Map();
  for (const row of await response.json()) {
    const sku = current.get(row.sku);
    if (sku) ids.set(sku, [...(ids.get(sku) ?? []), row.id]);
  }
  return ids;
}

async function countWindow(client, ids, window) {
  const list = ids.map((id) => `'${String(id).replaceAll("'", "''")}'`).join(',');
  const groups = await client.get('/v1/query/web-analytics/events/aggregate', {
    ...window,
    by: 'eventName',
    filter: `eventName in ('product_viewed','product_saved') and eventData/product_id in (${list})`,
    limit: 10,
  });
  const visitors = (event) => Number(groups.find((group) => group.eventName === event)?.visitors ?? 0);
  return { viewers: visitors('product_viewed'), savers: visitors('product_saved') };
}

/** Uma linha por ficha; cada consulta filtra pelo próprio produto, nas duas janelas. */
export async function collect({ client, products, ids, now = new Date(), days = DEFAULT_DAYS }) {
  const rows = [];
  for (const { sku, date } of products) {
    if (!date) {
      rows.push({ sku, date, skipped: 'sem camadaNoArEm' });
      continue;
    }
    const windows = comparisonWindows(date, { now, days });
    const productIds = ids.get(sku);
    if (!windows) rows.push({ sku, date, skipped: 'aguardando uma semana completa depois' });
    else if (!productIds?.length) rows.push({ sku, date, skipped: 'SKU fora do catálogo público' });
    else {
      // Em série de propósito: são poucas dezenas de consultas e a API limita a taxa.
      const before = await countWindow(client, productIds, windows.before);
      const after = await countWindow(client, productIds, windows.after);
      rows.push({ sku, date, days: windows.days, before, after });
    }
  }
  return rows;
}

const rate = ({ viewers, savers }) => (viewers > 0 ? (savers / viewers) * 100 : null);
const cell = (window) => {
  const value = rate(window);
  return `${window.savers}/${window.viewers}${value === null ? '' : ` (${value.toFixed(1)}%)`}`;
};

export function renderTable(rows, { minViewers = DEFAULT_MIN_VIEWERS } = {}) {
  const lines = [
    '| SKU | Camada no ar em | Dias por janela | Antes (salvou/viu) | Depois (salvou/viu) | Leitura |',
    '| --- | --- | --- | --- | --- | --- |',
  ];
  for (const row of rows) {
    if (row.skipped) {
      lines.push(`| ${row.sku} | ${row.date ?? '—'} | — | — | — | ${row.skipped} |`);
      continue;
    }
    let reading = `amostra insuficiente (menos de ${minViewers} visitantes numa janela)`;
    if (row.before.viewers >= minViewers && row.after.viewers >= minViewers) {
      const delta = rate(row.after) - rate(row.before);
      reading = `${delta >= 0 ? '+' : ''}${delta.toFixed(1)} ponto(s)`;
    }
    lines.push(`| ${row.sku} | ${row.date} | ${row.days} | ${cell(row.before)} | ${cell(row.after)} | ${reading} |`);
  }
  if (rows.length === 0) lines.push('| — | — | — | — | — | nenhuma ficha de conteúdo |');
  return lines.join('\n');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const client = createClient({
    token: process.env.VERCEL_ANALYTICS_TOKEN,
    projectId: process.env.VERCEL_PROJECT_ID || process.env.VERCEL_PROJECT_NAME || 'promo-brindes-v1',
    teamId: process.env.VERCEL_TEAM_ID || process.env.VERCEL_ORG_ID || null,
  });
  const products = listLayeredProducts();
  const aliases = existsSync(ALIASES_PATH) ? JSON.parse(readFileSync(ALIASES_PATH, 'utf8')) : {};
  const ids = await resolveProductIds(products.filter((product) => product.date).map((product) => product.sku), { aliases });
  console.log(renderTable(await collect({ client, products, ids, days: args.days }), args));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`convince falhou: ${error.message}`);
    process.exitCode = 1;
  });
}
