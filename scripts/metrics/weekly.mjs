#!/usr/bin/env node
/**
 * Z-014: tabela semanal do Web Analytics da Vercel.
 *
 * O plano Hobby guarda cerca de um mes; sem esta exportacao a linha de base de
 * dezembro desaparece e a comparacao "antes x depois" nao existe mais. O script
 * le a API de Web Analytics com o token do dono e grava (ou atualiza) a tabela
 * em docs/metricas/<ano>-S<semana>.md, num bloco delimitado: rodar duas vezes
 * na mesma semana troca o bloco, nunca duplica.
 *
 * Endpoints conferidos no OpenAPI publico da Vercel (openapi.vercel.sh, 10/12/2026):
 *   GET /v1/query/web-analytics/visits/count
 *   GET /v1/query/web-analytics/visits/aggregate  (by=day|deviceType)
 *   GET /v1/query/web-analytics/events/aggregate  (by=eventName)
 * Todos exigem `projectId` e aceitam `teamId`/`slug`, `since` e `until`.
 *
 * Segredo: VERCEL_ANALYTICS_TOKEN (criar em vercel.com/account/tokens, escopo de
 * leitura do projeto). Nunca no codigo, nunca na resposta.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const METRICS_DIR = path.join(ROOT, 'docs', 'metricas');
export const API_BASE = 'https://api.vercel.com';
export const BLOCK_START = '<!-- metrics:auto:start -->';
export const BLOCK_END = '<!-- metrics:auto:end -->';

/**
 * Etapas do funil que o site consegue medir hoje. Orcamento e pedido vivem no
 * Promo Champions e entram na tabela por digitacao manual: sem isso "briefing
 * que vira pedido" nao e mensuravel (Y06).
 */
export const FUNNEL_STEPS = [
  { label: 'briefing iniciado', event: 'briefing_started' },
  { label: 'briefing enviado', event: 'quote_submitted' },
  { label: 'selecao compartilhada', event: 'selection_shared' },
  { label: 'primeira selecao', event: 'first_selection_made' },
  { label: 'ideia virou briefing', event: 'idea_to_briefing' },
];

/** Segunda-feira 00:00 e domingo 23:59:59.999 da semana ISO que contem `date`. */
export function isoWeekBounds(date = new Date()) {
  const day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const weekday = (day.getUTCDay() + 6) % 7;
  day.setUTCDate(day.getUTCDate() - weekday);
  const until = new Date(day);
  until.setUTCDate(until.getUTCDate() + 7);
  until.setUTCMilliseconds(-1);
  return { since: day.getTime(), until: until.getTime(), key: isoWeekKey(day) };
}

/** Chave `<ano>-S<semana>` da semana ISO. */
export function isoWeekKey(date) {
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const weekday = (target.getUTCDay() + 6) % 7;
  target.setUTCDate(target.getUTCDate() - weekday + 3);
  const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
  const firstWeekday = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstWeekday + 3);
  const week = 1 + Math.round((target - firstThursday) / (7 * 24 * 60 * 60 * 1000));
  return `${target.getUTCFullYear()}-S${String(week).padStart(2, '0')}`;
}

/** `AAAA-MM-DD` de um timestamp, em UTC (o painel da Vercel usa UTC). */
export function isoDate(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

export function parseArgs(argv) {
  const args = { week: null, since: null, until: null, dryRun: false, out: null };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--dry-run') args.dryRun = true;
    else if (arg === '--week') args.week = argv[++index];
    else if (arg === '--since') args.since = argv[++index];
    else if (arg === '--until') args.until = argv[++index];
    else if (arg === '--out') args.out = argv[++index];
    else throw new Error(`argumento desconhecido: ${arg}`);
  }
  if (args.since || args.until) {
    if (!args.since || !args.until) throw new Error('--since e --until andam juntos');
    const since = Date.parse(args.since);
    const until = Date.parse(args.until);
    if (Number.isNaN(since) || Number.isNaN(until)) throw new Error('--since/--until precisam ser data ISO');
    if (until <= since) throw new Error('--until precisa ser depois de --since');
    return { ...args, range: { since, until, key: `${isoDate(since)}_${isoDate(until)}` } };
  }
  if (args.week) {
    const match = /^(\d{4})-S(\d{2})$/.exec(args.week);
    if (!match) throw new Error('--week precisa ser AAAA-SWW, por exemplo 2026-S49');
    const year = Number(match[1]);
    const week = Number(match[2]);
    const jan4 = new Date(Date.UTC(year, 0, 4));
    const weekday = (jan4.getUTCDay() + 6) % 7;
    const mondayOfWeek1 = new Date(jan4);
    mondayOfWeek1.setUTCDate(jan4.getUTCDate() - weekday);
    const since = new Date(mondayOfWeek1);
    since.setUTCDate(mondayOfWeek1.getUTCDate() + (week - 1) * 7);
    const until = new Date(since);
    until.setUTCDate(until.getUTCDate() + 7);
    until.setUTCMilliseconds(-1);
    return { ...args, range: { since: since.getTime(), until: until.getTime(), key: `${year}-S${String(week).padStart(2, '0')}` } };
  }
  return { ...args, range: isoWeekBounds(new Date()) };
}

/** Cliente minimo da API: uma funcao `get(path, params)` injetavel no teste. */
export function createClient({ token, projectId, teamId = null, fetchImpl = globalThis.fetch, base = API_BASE }) {
  if (!token) throw new Error('VERCEL_ANALYTICS_TOKEN ausente');
  if (!projectId) throw new Error('VERCEL_PROJECT_ID ausente');
  async function get(endpoint, params) {
    const url = new URL(endpoint, base);
    for (const [key, value] of Object.entries({ ...params, projectId, ...(teamId ? { teamId } : {}) })) {
      if (value === undefined || value === null || value === '') continue;
      if (Array.isArray(value)) for (const item of value) url.searchParams.append(key, item);
      else url.searchParams.set(key, String(value));
    }
    const response = await fetchImpl(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(`Vercel API ${response.status} em ${endpoint}: ${body.slice(0, 200)}`);
    }
    const json = await response.json();
    return Array.isArray(json?.data) ? json.data : json;
  }
  return { get };
}

/** Soma `count` e `visitors` de uma lista de grupos devolvida pela API. */
export function sumGroups(groups) {
  let count = 0;
  let visitors = 0;
  for (const group of groups ?? []) {
    count += Number(group.count ?? 0);
    visitors += Number(group.visitors ?? 0);
  }
  return { count, visitors };
}

/** Junta as respostas da API no formato que a tabela consome. */
export function buildReport({ range, totals, devices, days, events, notes = {} }) {
  const deviceRows = (devices ?? []).map((group) => ({
    device: group.deviceType || 'desconhecido',
    count: Number(group.count ?? 0),
    visitors: Number(group.visitors ?? 0),
  }));
  const eventCounts = new Map((events ?? []).map((group) => [group.eventName, Number(group.count ?? 0)]));
  return {
    range,
    totals: { count: Number(totals?.count ?? 0), visitors: Number(totals?.visitors ?? 0) },
    devices: deviceRows,
    days: (days ?? []).map((group) => ({ date: group.day || group.date || '', count: Number(group.count ?? 0), visitors: Number(group.visitors ?? 0) })),
    funnel: FUNNEL_STEPS.map((step) => ({ label: step.label, event: step.event, count: eventCounts.get(step.event) ?? 0 })),
    notes,
  };
}

const pct = (part, whole) => (whole > 0 ? `${((part / whole) * 100).toFixed(1)}%` : '—');

/** Tabelas markdown do bloco automatico. */
export function renderMarkdown(report) {
  const { range, totals, devices, days, funnel } = report;
  const lines = [];
  lines.push(`## ${range.key}: ${isoDate(range.since)} a ${isoDate(range.until)}`);
  lines.push('');
  lines.push('### Visitas');
  lines.push('');
  lines.push('| Métrica | Valor |');
  lines.push('| --- | --- |');
  lines.push(`| Visitas (page views) | ${totals.count} |`);
  lines.push(`| Visitantes | ${totals.visitors} |`);
  lines.push(`| Páginas por visitante | ${totals.visitors > 0 ? (totals.count / totals.visitors).toFixed(2) : '—'} |`);
  lines.push('');
  lines.push('### Por dispositivo');
  lines.push('');
  lines.push('| Dispositivo | Visitas | Participação | Visitantes |');
  lines.push('| --- | --- | --- | --- |');
  for (const row of devices) lines.push(`| ${row.device} | ${row.count} | ${pct(row.count, totals.count)} | ${row.visitors} |`);
  if (devices.length === 0) lines.push('| — | 0 | — | 0 |');
  lines.push('');
  lines.push('### Por dia');
  lines.push('');
  lines.push('| Dia | Visitas | Visitantes |');
  lines.push('| --- | --- | --- |');
  for (const row of days) lines.push(`| ${row.date} | ${row.count} | ${row.visitors} |`);
  if (days.length === 0) lines.push('| — | 0 | 0 |');
  lines.push('');
  lines.push('### Funil (eventos do site)');
  lines.push('');
  lines.push('| Etapa | Evento | Ocorrências | Por visita |');
  lines.push('| --- | --- | --- | --- |');
  for (const row of funnel) lines.push(`| ${row.label} | \`${row.event}\` | ${row.count} | ${pct(row.count, totals.count)} |`);
  lines.push('');
  lines.push('Orçamento enviado, pedido fechado e receita vêm do Promo Champions e entram à mão nesta tabela:');
  lines.push('o site não mede esses dois passos (Y06).');
  if (report.notes.manual) {
    lines.push('');
    lines.push(report.notes.manual);
  }
  return lines.join('\n');
}

/** Troca o bloco delimitado no arquivo existente, ou cria o arquivo com ele. */
export function upsertBlock(existing, block) {
  const wrapped = `${BLOCK_START}\n${block}\n${BLOCK_END}`;
  if (!existing || existing.trim() === '') return `${wrapped}\n`;
  const start = existing.indexOf(BLOCK_START);
  const end = existing.indexOf(BLOCK_END);
  if (start === -1 || end === -1 || end < start) return `${existing.trimEnd()}\n\n${wrapped}\n`;
  return `${existing.slice(0, start)}${wrapped}${existing.slice(end + BLOCK_END.length)}`;
}

export function reportPath(rangeKey, out = null) {
  if (!out) return path.join(METRICS_DIR, `${rangeKey}.md`);
  // `--out` vem da linha de comando: so vale dentro do repositorio, nunca `..` para fora.
  const resolved = path.resolve(ROOT, out);
  if (!resolved.startsWith(`${ROOT}${path.sep}`)) {
    throw new Error(`--out precisa apontar para um arquivo dentro do repositorio (recebi: ${out})`);
  }
  return resolved;
}

export function writeReport(file, block) {
  mkdirSync(path.dirname(file), { recursive: true });
  // Ler direto e tratar ENOENT: existsSync + readFileSync e corrida de sistema de arquivos (js/file-system-race).
  let existing = '';
  try {
    existing = readFileSync(file, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  writeFileSync(file, upsertBlock(existing, block), 'utf8');
  return file;
}

async function collect(client, range) {
  const query = { since: new Date(range.since).toISOString(), until: new Date(range.until).toISOString() };
  const [totals, devices, days, events] = await Promise.all([
    client.get('/v1/query/web-analytics/visits/count', query),
    client.get('/v1/query/web-analytics/visits/aggregate', { ...query, by: 'deviceType', limit: 10 }),
    client.get('/v1/query/web-analytics/visits/aggregate', { ...query, by: 'day', limit: 10 }),
    client.get('/v1/query/web-analytics/events/aggregate', { ...query, by: 'eventName', limit: 50 }),
  ]);
  return buildReport({ range, totals, devices, days, events });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const client = createClient({
    token: process.env.VERCEL_ANALYTICS_TOKEN,
    projectId: process.env.VERCEL_PROJECT_ID || process.env.VERCEL_PROJECT_NAME || 'promo-brindes-v1',
    teamId: process.env.VERCEL_TEAM_ID || process.env.VERCEL_ORG_ID || null,
  });
  const report = await collect(client, args.range);
  const block = renderMarkdown(report);
  if (args.dryRun) {
    console.log(block);
    return;
  }
  const file = writeReport(reportPath(args.range.key, args.out), block);
  console.log(`Linha de base ${args.range.key}: ${report.totals.count} visitas, ${report.totals.visitors} visitantes -> ${path.relative(ROOT, file)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`metrics:weekly falhou: ${error.message}`);
    console.error('Confira VERCEL_ANALYTICS_TOKEN (escopo de leitura) e VERCEL_PROJECT_ID; para conferir o formato sem rede, use --dry-run com as variaveis preenchidas.');
    process.exitCode = 1;
  });
}
