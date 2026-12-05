import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import {
  celulas, comparar, linhasDoArquivo, main, objetoDaCelula, resumoMarkdown, validarAllowlist, versoesDoLedger,
} from '../scripts/database-drift-diff.mjs';

const allowlistReal = JSON.parse(readFileSync(new URL('../scripts/database-drift-allowlist.json', import.meta.url), 'utf8'));

const grants = (linhasTabela, defaults = []) => [
  '# Grants\n',
  '',
  'Roles da API.\n',
  '## Tabelas e views\n',
  '| objeto | role | privilégios |',
  '|---|---|---|',
  ...linhasTabela,
  '',
  '## Default privileges (aplicam-se a objetos NOVOS)\n',
  ...(defaults.length ? ['| schema | owner | tipo | ACL |', '|---|---|---|---|', ...defaults] : ['_nenhum_']),
].join('\n');

const policies = (linhasTabela) => [
  '# Policies (RLS)\n',
  '',
  '| tabela | policy | cmd | tipo | roles | USING | WITH CHECK |',
  '|---|---|---|---|---|---|---|',
  ...linhasTabela,
].join('\n');

const CAB_FUNCOES = '| função | args | retorno | linguagem | tipo | trigger fn | security definer | volatilidade | config | EXECUTE (roles API) | código | cron | triggers | banco | comentário |';
const funcoes = (linhasTabela, { estadoDasFontes = true } = {}) => [
  '# Functions / Procedures\n',
  ...(estadoDasFontes ? ['## Estado das fontes do mapa de referências\n', '| fonte | estado |', '|---|---|', '| código do repo | coleta atual |', ''] : []),
  CAB_FUNCOES,
  '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|',
  ...linhasTabela,
].join('\n');
const funcao = (nome, execute, { definer = 'sim', codigo = '—' } = {}) =>
  `| [${nome}](functions/public/x__abc.sql) | \`p_id uuid\` | \`jsonb\` | plpgsql | function |  | ${definer} | volatile | search_path="" | ${execute} | ${codigo} |  |  |  |  |`;
const migracoes = (versoes) => ['# Migrations aplicadas\n', '| versão | nome | statements |', '|---|---|---|',
  ...versoes.map((v) => `| ${v} | [m](migrations/${v}_m.sql) | 1 |`)].join('\n');

const AGORA = new Date('2026-12-01T12:00:00Z');
// Retrato de produção recente e com todas as migrations da main no ledger: o único estado que pode pedir issue.
const confiavel = {
  agora: AGORA, producaoGeradoEm: '2026-12-01T11:30:00Z',
  migracoesMain: ['20261129110000'], ledgerProducao: migracoes(['20261129110000']),
};
const lado = ({ g = grants([]), p = policies([]), f = funcoes([]) } = {}) => ({ 'grants.md': g, 'policies.md': p, 'functions.md': f });

const modo = (m, aceitas = []) => ({ modo: m, so_relatorio_ate: '2027-01-01', aceitas });

test('a allowlist versionada é válida e começa só relatório, sem itens', () => {
  assert.deepEqual(validarAllowlist(allowlistReal), []);
  assert.equal(allowlistReal.modo, 'so-relatorio');
  assert.deepEqual(allowlistReal.aceitas, []);
});

test('células respeitam pipe escapado e normalizam espaços', () => {
  assert.deepEqual(celulas('| a |  b   c | `x \\| y` |'), ['a', 'b c', '`x \\| y`']);
});

test('só public e site_private entram; cabeçalho e separador ficam de fora', () => {
  const { linhas, incompleto } = linhasDoArquivo(grants(
    ['| site_private.quotes | site_api | SELECT |', '| storage.objects | anon | SELECT |', '| public.x | anon | SELECT |'],
    ['| public | postgres | tables | service_role=arwd/postgres |', '| storage | postgres | tables | anon=r/postgres |'],
  ));
  assert.equal(incompleto, false);
  assert.deepEqual([...linhas].sort(), [
    'Default privileges (aplicam-se a objetos NOVOS) › public | postgres | tables | service_role=arwd/postgres',
    'Tabelas e views › public.x | anon | SELECT',
    'Tabelas e views › site_private.quotes | site_api | SELECT',
  ]);
});

test('banner de seção NÃO VERIFICADO marca o arquivo como incompleto', () => {
  const texto = grants([]).replace('Roles da API.', '> ⚠️ **NÃO VERIFICADO** — seção `grants` indisponível.\n\nRoles da API.');
  assert.equal(linhasDoArquivo(texto).incompleto, true);
});

test('sem diferença: completo e nenhuma issue', () => {
  const g = grants(['| site_private.a | site_api | SELECT |']);
  const p = policies(['| public.t | p1 | SELECT | PERMISSIVE | authenticated | `true` |  |']);
  const r = comparar({ local: lado({ g, p }), producao: lado({ g, p }), allowlist: modo('abre-issue'), ...confiavel });
  assert.equal(r.completo, true);
  assert.equal(r.novas.length, 0);
  assert.equal(r.abrir_issue, false);
  assert.equal(r.fechar_issue, true);
});

test('policy de storage.objects removida em produção aparece no diff (uploads do briefing)', () => {
  const linhaPolicy = "| storage.objects | customer_briefing_assets_select_own | SELECT | PERMISSIVE | authenticated | `((bucket_id = 'customer-briefing-assets'::text) AND owns_my_briefing_asset_path(name))` |  |";
  const r = comparar({
    local: lado({ p: policies([linhaPolicy, '| auth.users | p_auth | SELECT | PERMISSIVE | anon | `true` |  |']) }),
    producao: lado({ p: policies([]) }),
    allowlist: modo('abre-issue'), ...confiavel,
  });
  assert.equal(r.novas.length, 1, 'auth.users segue fora do escopo');
  assert.equal(r.novas[0].arquivo, 'policies.md');
  assert.equal(r.novas[0].lado, 'so-migrations');
  assert.match(r.novas[0].linha, /^\(início\) › storage\.objects \| customer_briefing_assets_select_own \|/);
  assert.equal(r.abrir_issue, true);
});

test('EXECUTE de função concedido a anon em produção aparece no diff; coluna código não conta', () => {
  const r = comparar({
    local: lado({ f: funcoes([funcao('public.attach_my_briefing_assets_to_quote', 'authenticated')], { estadoDasFontes: false }) }),
    producao: lado({ f: funcoes([funcao('public.attach_my_briefing_assets_to_quote', 'anon, authenticated', { codigo: 'src/lib/briefingAssets.ts' })]) }),
    allowlist: modo('abre-issue'), ...confiavel,
  });
  assert.deepEqual(r.novas, [
    { arquivo: 'functions.md', lado: 'so-migrations', linha: 'functions.md › public.attach_my_briefing_assets_to_quote | `p_id uuid` | sim | authenticated' },
    { arquivo: 'functions.md', lado: 'so-producao', linha: 'functions.md › public.attach_my_briefing_assets_to_quote | `p_id uuid` | sim | anon, authenticated' },
  ]);
  assert.equal(r.abrir_issue, true);

  const soCodigo = comparar({
    local: lado({ f: funcoes([funcao('public.f', 'service_role')], { estadoDasFontes: false }) }),
    producao: lado({ f: funcoes([funcao('public.f', 'service_role', { codigo: 'api/x.ts' }), funcao('extensions.g', 'anon')]) }),
    allowlist: modo('abre-issue'), ...confiavel,
  });
  assert.equal(soCodigo.novas.length, 0, 'código, tabela de fontes e schema extensions não são drift de ACL');
});

test('security definer ligado em produção também é drift', () => {
  const r = comparar({
    local: lado({ f: funcoes([funcao('site_private.f', 'service_role', { definer: 'não' })]) }),
    producao: lado({ f: funcoes([funcao('site_private.f', 'service_role', { definer: 'sim' })]) }),
    allowlist: modo('so-relatorio'), ...confiavel,
  });
  assert.equal(r.novas.length, 2);
});

test('nome da função sem SQL disponível é normalizado igual ao com link', () => {
  assert.equal(objetoDaCelula('[public.f](functions/public/f__1.sql)'), 'public.f');
  assert.equal(objetoDaCelula('`public.f` (SQL indisponível)'), 'public.f');
  assert.equal(objetoDaCelula('site_private.x'), 'site_private.x');
});

test('retrato de produção velho, sem idade ou com migration fora do ledger nunca pede issue', () => {
  const base = {
    local: lado({ g: grants(['| site_private.x | site_api | SELECT |']) }),
    producao: lado(),
    allowlist: modo('abre-issue'),
  };
  const velho = comparar({ ...base, ...confiavel, producaoGeradoEm: '2026-12-01T04:00:00Z' });
  assert.equal(velho.abrir_issue, false);
  assert.match(velho.nao_confiavel.join(' '), /8 h \(limite 6 h\)/);

  const semIdade = comparar({ ...base, ...confiavel, producaoGeradoEm: null });
  assert.equal(semIdade.abrir_issue, false);
  assert.match(semIdade.nao_confiavel.join(' '), /idade do retrato de produção desconhecida/);

  // Migration mergeada às 05:15, contexto tirou o retrato antes do release aplicar: diff esperado, sem issue.
  const pendente = comparar({ ...base, ...confiavel, migracoesMain: ['20261129110000', '20261201051500'] });
  assert.equal(pendente.completo, true);
  assert.equal(pendente.abrir_issue, false);
  assert.equal(pendente.fechar_issue, false);
  assert.deepEqual(pendente.migracoes_pendentes, ['20261201051500']);
  assert.match(resumoMarkdown(pendente), /Retrato de produção não confiável agora[\s\S]*20261201051500/);

  const semLedger = comparar({ ...base, ...confiavel, ledgerProducao: null });
  assert.equal(semLedger.abrir_issue, false);
  const semLista = comparar({ ...base, ...confiavel, migracoesMain: null });
  assert.equal(semLista.abrir_issue, false);

  assert.equal(comparar({ ...base, ...confiavel }).abrir_issue, true);
});

test('ledger incompleto não é conferido', () => {
  assert.equal(versoesDoLedger(null), null);
  assert.equal(versoesDoLedger('# M\n\n> ⚠️ **NÃO VERIFICADO** — seção `migrations`.\n'), null);
  assert.deepEqual([...versoesDoLedger(migracoes(['20260908230000', '20261129110000']))], ['20260908230000', '20261129110000']);
});

test('modo só relatório nunca pede issue, mesmo com diferença nova', () => {
  const r = comparar({
    local: lado({ g: grants(['| site_private.a | site_api | SELECT |']) }),
    producao: lado({ g: grants(['| site_private.a | site_api | INSERT, SELECT |']) }),
    allowlist: modo('so-relatorio'), ...confiavel,
  });
  assert.deepEqual(r.novas.map((d) => d.lado), ['so-migrations', 'so-producao']);
  assert.equal(r.abrir_issue, false);
  assert.match(resumoMarkdown(r), /só relatório/);
});

test('modo abre-issue: diferença aceita não abre; só a de fora da lista abre', () => {
  const local = lado({ g: grants(['| public.a | anon | SELECT |']) });
  const producao = lado({ g: grants(['| public.b | anon | SELECT |']) });
  const aceitaTudo = modo('abre-issue', [
    { arquivo: 'grants.md', lado: 'so-migrations', linha: 'Tabelas e views › public.a | anon | SELECT', motivo: 'grant da plataforma' },
    { arquivo: 'grants.md', lado: 'so-producao', linha: 'Tabelas e views › public.b | anon | SELECT', motivo: 'grant da plataforma' },
  ]);
  const r1 = comparar({ local, producao, allowlist: aceitaTudo, ...confiavel });
  assert.equal(r1.novas.length, 0);
  assert.equal(r1.aceitas.length, 2);
  assert.equal(r1.abrir_issue, false);

  const r2 = comparar({ local, producao, allowlist: modo('abre-issue', [aceitaTudo.aceitas[0]]), ...confiavel });
  assert.deepEqual(r2.novas, [{ arquivo: 'grants.md', lado: 'so-producao', linha: 'Tabelas e views › public.b | anon | SELECT' }]);
  assert.equal(r2.abrir_issue, true);
});

test('item da allowlist que não aparece mais é listado como obsoleto', () => {
  const g = grants([]);
  const p = policies([]);
  const item = { arquivo: 'policies.md', lado: 'so-producao', linha: '(início) › public.t | p | ALL | PERMISSIVE | anon | | ', motivo: 'policy antiga' };
  const r = comparar({ local: lado({ g, p }), producao: lado({ g, p }), allowlist: modo('abre-issue', [item]), ...confiavel });
  assert.equal(r.obsoletas.length, 1);
  assert.equal(r.abrir_issue, false);
});

test('arquivo ausente ou incompleto: comparação indisponível e nenhuma issue', () => {
  const r = comparar({
    local: { ...lado(), 'policies.md': null },
    producao: lado({ g: grants(['| public.a | anon | SELECT |']) }),
    allowlist: modo('abre-issue'), ...confiavel,
  });
  assert.equal(r.completo, false);
  assert.equal(r.abrir_issue, false);
  assert.equal(r.fechar_issue, false);
  assert.match(resumoMarkdown(r), /comparação indisponível/);
});

test('prazo do mês de observação vencido aparece no resumo', () => {
  const g = grants([]);
  const p = policies([]);
  const r = comparar({
    local: lado({ g, p }), producao: lado({ g, p }),
    allowlist: modo('so-relatorio'), ...confiavel, agora: new Date('2027-01-05T00:00:00Z'),
  });
  assert.equal(r.prazo_vencido, true);
  assert.match(resumoMarkdown(r), /período só de relatório terminou/);
});

test('allowlist inválida é recusada com mensagem', () => {
  assert.ok(validarAllowlist({ modo: 'x', so_relatorio_ate: 'amanhã', aceitas: [{}] }).length >= 4);
});

test('CLI grava drift.md, drift.json e GITHUB_OUTPUT', () => {
  const dir = mkdtempSync(join(tmpdir(), 'drift-'));
  for (const lado of ['local', 'producao']) mkdirSync(join(dir, lado));
  writeFileSync(join(dir, 'local', 'grants.md'), grants(['| public.a | anon | SELECT |']));
  writeFileSync(join(dir, 'local', 'policies.md'), policies([]));
  writeFileSync(join(dir, 'producao', 'grants.md'), grants([]));
  writeFileSync(join(dir, 'producao', 'policies.md'), policies([]));
  writeFileSync(join(dir, 'local', 'functions.md'), funcoes([]));
  writeFileSync(join(dir, 'producao', 'functions.md'), funcoes([]));
  writeFileSync(join(dir, 'producao', 'migrations.md'), migracoes(['20261129110000']));
  writeFileSync(join(dir, 'producao', 'manifest.json'), JSON.stringify({ gerado_em: '2026-12-01T11:23:51Z' }));
  mkdirSync(join(dir, 'migrations'));
  writeFileSync(join(dir, 'migrations', '20261129110000_log_pii.sql'), 'select 1;');
  writeFileSync(join(dir, 'migrations', 'README.md'), 'não é migration');
  const allow = join(dir, 'allow.json');
  writeFileSync(allow, JSON.stringify(modo('so-relatorio')));
  const output = join(dir, 'out.txt');
  writeFileSync(output, '');
  const log = console.log;
  console.log = () => {};
  try {
    const code = main([
      '--local', join(dir, 'local'), '--producao', join(dir, 'producao'), '--allowlist', allow, '--out', join(dir, 'out'),
      '--migrations', join(dir, 'migrations'),
    ], { GITHUB_OUTPUT: output });
    assert.equal(code, 0);
  } finally {
    console.log = log;
  }
  const json = JSON.parse(readFileSync(join(dir, 'out', 'drift.json'), 'utf8'));
  assert.equal(json.novas.length, 1);
  assert.equal(json.producao_gerado_em, '2026-12-01T11:23:51Z');
  assert.deepEqual(json.migracoes_pendentes, []);
  assert.match(readFileSync(join(dir, 'out', 'drift.md'), 'utf8'), /- Tabelas e views › public\.a \| anon \| SELECT/);
  assert.match(readFileSync(output, 'utf8'), /abrir_issue=false\nfechar_issue=false\ncompleto=true\nnovas=1/);
});

test('CLI recusa uso inválido', () => {
  const err = console.error;
  console.error = () => {};
  try {
    assert.equal(main(['--local', 'x']), 2);
  } finally {
    console.error = err;
  }
});
