import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BLOCK_END,
  BLOCK_START,
  FUNNEL_STEPS,
  buildReport,
  createClient,
  isoDate,
  isoWeekBounds,
  isoWeekKey,
  parseArgs,
  renderMarkdown,
  reportPath,
  sumGroups,
  upsertBlock,
  writeReport,
} from '../scripts/metrics/weekly.mjs';

test('a semana ISO comeca na segunda e fecha no domingo 23:59:59.999', () => {
  const range = isoWeekBounds(new Date('2026-12-10T15:00:00Z'));
  assert.equal(range.key, '2026-S50');
  assert.equal(isoDate(range.since), '2026-12-07');
  assert.equal(new Date(range.until).toISOString(), '2026-12-13T23:59:59.999Z');
});

test('a virada de ano respeita a semana ISO, nao o mes', () => {
  // 2026 tem 53 semanas (1o de janeiro cai numa quinta); 01/01/2027 ainda e S53 de 2026.
  assert.equal(isoWeekKey(new Date('2027-01-01T12:00:00Z')), '2026-S53');
  assert.equal(isoWeekKey(new Date('2026-12-28T12:00:00Z')), '2026-S53');
  assert.equal(isoWeekKey(new Date('2026-01-01T12:00:00Z')), '2026-S01');
});

test('--week aponta para a segunda-feira daquela semana', () => {
  const args = parseArgs(['--week', '2026-S50']);
  assert.equal(isoDate(args.range.since), '2026-12-07');
  assert.equal(args.dryRun, false);
  assert.throws(() => parseArgs(['--week', '2026-50']), /AAAA-SWW/);
});

test('--since/--until precisam andar juntos e na ordem certa', () => {
  const args = parseArgs(['--since', '2026-11-01', '--until', '2026-11-15', '--dry-run']);
  assert.equal(args.dryRun, true);
  assert.equal(args.range.key, '2026-11-01_2026-11-15');
  assert.throws(() => parseArgs(['--since', '2026-11-01']), /andam juntos/);
  assert.throws(() => parseArgs(['--since', '2026-11-15', '--until', '2026-11-01']), /depois/);
  assert.throws(() => parseArgs(['--quarta']), /desconhecido/);
});

test('sem token ou projeto o cliente falha antes de qualquer requisicao', () => {
  assert.throws(() => createClient({ token: '', projectId: 'prj_1' }), /VERCEL_ANALYTICS_TOKEN/);
  assert.throws(() => createClient({ token: 't', projectId: '' }), /VERCEL_PROJECT_ID/);
});

test('a requisicao leva token, projeto, time e os parametros do endpoint', async () => {
  const calls = [];
  const client = createClient({
    token: 'segredo-do-teste',
    projectId: 'prj_abc',
    teamId: 'team_xyz',
    fetchImpl: async (url, init) => {
      calls.push({ url: url.toString(), headers: init.headers });
      return { ok: true, json: async () => ({ data: [] }) };
    },
  });
  await client.get('/v1/query/web-analytics/visits/count', { since: '2026-12-07T00:00:00Z', until: '2026-12-13T23:59:59.999Z', by: ['day', 'deviceType'] });
  const url = new URL(calls[0].url);
  assert.equal(url.pathname, '/v1/query/web-analytics/visits/count');
  assert.equal(url.searchParams.get('projectId'), 'prj_abc');
  assert.equal(url.searchParams.get('teamId'), 'team_xyz');
  assert.equal(url.searchParams.get('since'), '2026-12-07T00:00:00Z');
  assert.deepEqual(url.searchParams.getAll('by'), ['day', 'deviceType']);
  assert.equal(calls[0].headers.Authorization, 'Bearer segredo-do-teste');
  // O token nunca aparece na URL.
  assert.equal(calls[0].url.includes('segredo-do-teste'), false);
});

test('resposta de erro da API vira mensagem que diz o status e o endpoint', async () => {
  const client = createClient({
    token: 't',
    projectId: 'prj_abc',
    fetchImpl: async () => ({ ok: false, status: 401, text: async () => '{"error":"not_authorized"}' }),
  });
  await assert.rejects(
    () => client.get('/v1/query/web-analytics/visits/count', {}),
    /Vercel API 401 em \/v1\/query\/web-analytics\/visits\/count/,
  );
});

test('o relatorio junta dispositivos, dias e funil na ordem das etapas', () => {
  const report = buildReport({
    range: { since: Date.parse('2026-12-07T00:00:00Z'), until: Date.parse('2026-12-13T23:59:59.999Z'), key: '2026-S50' },
    totals: { count: 1000, visitors: 800 },
    devices: [{ deviceType: 'mobile', count: 600, visitors: 480 }, { deviceType: 'desktop', count: 400, visitors: 320 }],
    days: [{ day: '2026-12-07', count: 200, visitors: 180 }],
    events: [{ eventName: 'quote_submitted', count: 20 }, { eventName: 'briefing_started', count: 40 }],
  });
  assert.equal(report.funnel[0].event, 'briefing_started');
  assert.equal(report.funnel[0].count, 40);
  assert.equal(report.funnel[1].count, 20);
  // Etapa sem evento naquela semana aparece zerada, nao desaparece.
  assert.equal(report.funnel.length, FUNNEL_STEPS.length);
  assert.equal(report.funnel.at(-1).count, 0);
  assert.deepEqual(sumGroups([{ count: 3, visitors: 2 }, { count: 4, visitors: 3 }]), { count: 7, visitors: 5 });
});

test('a tabela usa taxas, nomeia o evento e declara o que vem do Champions', () => {
  const markdown = renderMarkdown(buildReport({
    range: { since: Date.parse('2026-12-07T00:00:00Z'), until: Date.parse('2026-12-13T23:59:59.999Z'), key: '2026-S50' },
    totals: { count: 1000, visitors: 800 },
    devices: [{ deviceType: 'mobile', count: 600, visitors: 480 }],
    days: [{ day: '2026-12-07', count: 200, visitors: 180 }],
    events: [{ eventName: 'quote_submitted', count: 20 }],
  }));
  assert.match(markdown, /## 2026-S50: 2026-12-07 a 2026-12-13/);
  assert.match(markdown, /Páginas por visitante \| 1\.25/);
  assert.match(markdown, /\| mobile \| 600 \| 60\.0% \| 480 \|/);
  assert.match(markdown, /`quote_submitted` \| 20 \| 2\.0%/);
  assert.match(markdown, /Promo Champions/);
  // Sem visitas nao ha divisao por zero nem "NaN" na tabela.
  const vazio = renderMarkdown(buildReport({ range: { since: 0, until: 1, key: 'vazio' }, totals: {}, devices: [], days: [], events: [] }));
  assert.equal(vazio.includes('NaN'), false);
});

test('rodar duas vezes na mesma semana troca o bloco, nunca duplica', () => {
  const primeira = upsertBlock('', 'tabela A');
  assert.equal(primeira, `${BLOCK_START}\ntabela A\n${BLOCK_END}\n`);
  const segunda = upsertBlock(primeira, 'tabela B');
  assert.equal(segunda, `${BLOCK_START}\ntabela B\n${BLOCK_END}\n`);
  assert.equal(segunda.split(BLOCK_START).length, 2);
});

test('texto escrito a mao no arquivo sobrevive a atualizacao do bloco', () => {
  const manual = `# Linha de base\n\nNota do dono: ferias na segunda semana.\n\n${BLOCK_START}\nvelho\n${BLOCK_END}\n`;
  const atualizado = upsertBlock(manual, 'novo');
  assert.match(atualizado, /Nota do dono: ferias na segunda semana\./);
  assert.match(atualizado, /novo/);
  assert.equal(atualizado.includes('velho'), false);
  // Arquivo sem bloco recebe o bloco no fim, sem perder o conteudo.
  const semBloco = upsertBlock('# Titulo\n\ncorpo\n', 'novo');
  assert.match(semBloco, /# Titulo/);
  assert.match(semBloco, /corpo/);
  assert.match(semBloco, /novo/);
});

test('--out so grava dentro do repositorio', () => {
  assert.equal(reportPath('2026-S50').endsWith('2026-S50.md'), true);
  assert.equal(reportPath('2026-S50', 'docs/metricas/provisorio.md').endsWith('docs/metricas/provisorio.md'), true);
  assert.throws(() => reportPath('2026-S50', '../../fora.md'), /dentro do repositorio/);
});

test('grava o relatorio em arquivo novo e reescreve o bloco no existente', async () => {
  const { mkdtempSync, readFileSync: ler } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const dir = mkdtempSync(join(tmpdir(), 'weekly-'));
  const file = join(dir, '2026-S50.md');
  writeReport(file, 'tabela A');
  assert.match(ler(file, 'utf8'), /tabela A/);
  writeReport(file, 'tabela B');
  const texto = ler(file, 'utf8');
  assert.match(texto, /tabela B/);
  assert.equal(texto.includes('tabela A'), false);
});
