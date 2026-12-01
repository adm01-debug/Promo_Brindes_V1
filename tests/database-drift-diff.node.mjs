import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { celulas, comparar, linhasDoArquivo, main, resumoMarkdown, validarAllowlist } from '../scripts/database-drift-diff.mjs';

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
  const r = comparar({ local: { 'grants.md': g, 'policies.md': p }, producao: { 'grants.md': g, 'policies.md': p }, allowlist: modo('abre-issue') });
  assert.equal(r.completo, true);
  assert.equal(r.novas.length, 0);
  assert.equal(r.abrir_issue, false);
});

test('modo só relatório nunca pede issue, mesmo com diferença nova', () => {
  const r = comparar({
    local: { 'grants.md': grants(['| site_private.a | site_api | SELECT |']), 'policies.md': policies([]) },
    producao: { 'grants.md': grants(['| site_private.a | site_api | INSERT, SELECT |']), 'policies.md': policies([]) },
    allowlist: modo('so-relatorio'),
  });
  assert.deepEqual(r.novas.map((d) => d.lado), ['so-migrations', 'so-producao']);
  assert.equal(r.abrir_issue, false);
  assert.match(resumoMarkdown(r), /só relatório/);
});

test('modo abre-issue: diferença aceita não abre; só a de fora da lista abre', () => {
  const local = { 'grants.md': grants(['| public.a | anon | SELECT |']), 'policies.md': policies([]) };
  const producao = { 'grants.md': grants(['| public.b | anon | SELECT |']), 'policies.md': policies([]) };
  const aceitaTudo = modo('abre-issue', [
    { arquivo: 'grants.md', lado: 'so-migrations', linha: 'Tabelas e views › public.a | anon | SELECT', motivo: 'grant da plataforma' },
    { arquivo: 'grants.md', lado: 'so-producao', linha: 'Tabelas e views › public.b | anon | SELECT', motivo: 'grant da plataforma' },
  ]);
  const r1 = comparar({ local, producao, allowlist: aceitaTudo });
  assert.equal(r1.novas.length, 0);
  assert.equal(r1.aceitas.length, 2);
  assert.equal(r1.abrir_issue, false);

  const r2 = comparar({ local, producao, allowlist: modo('abre-issue', [aceitaTudo.aceitas[0]]) });
  assert.deepEqual(r2.novas, [{ arquivo: 'grants.md', lado: 'so-producao', linha: 'Tabelas e views › public.b | anon | SELECT' }]);
  assert.equal(r2.abrir_issue, true);
});

test('item da allowlist que não aparece mais é listado como obsoleto', () => {
  const g = grants([]);
  const p = policies([]);
  const item = { arquivo: 'policies.md', lado: 'so-producao', linha: '(início) › public.t | p | ALL | PERMISSIVE | anon | | ', motivo: 'policy antiga' };
  const r = comparar({ local: { 'grants.md': g, 'policies.md': p }, producao: { 'grants.md': g, 'policies.md': p }, allowlist: modo('abre-issue', [item]) });
  assert.equal(r.obsoletas.length, 1);
  assert.equal(r.abrir_issue, false);
});

test('arquivo ausente ou incompleto: comparação indisponível e nenhuma issue', () => {
  const r = comparar({
    local: { 'grants.md': grants([]), 'policies.md': null },
    producao: { 'grants.md': grants(['| public.a | anon | SELECT |']), 'policies.md': policies([]) },
    allowlist: modo('abre-issue'),
  });
  assert.equal(r.completo, false);
  assert.equal(r.abrir_issue, false);
  assert.match(resumoMarkdown(r), /comparação indisponível/);
});

test('prazo do mês de observação vencido aparece no resumo', () => {
  const g = grants([]);
  const p = policies([]);
  const r = comparar({
    local: { 'grants.md': g, 'policies.md': p }, producao: { 'grants.md': g, 'policies.md': p },
    allowlist: modo('so-relatorio'), agora: new Date('2027-01-05T00:00:00Z'),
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
  writeFileSync(join(dir, 'producao', 'manifest.json'), JSON.stringify({ gerado_em: '2026-12-01T11:23:51Z' }));
  const allow = join(dir, 'allow.json');
  writeFileSync(allow, JSON.stringify(modo('so-relatorio')));
  const output = join(dir, 'out.txt');
  writeFileSync(output, '');
  const log = console.log;
  console.log = () => {};
  try {
    const code = main(['--local', join(dir, 'local'), '--producao', join(dir, 'producao'), '--allowlist', allow, '--out', join(dir, 'out')], { GITHUB_OUTPUT: output });
    assert.equal(code, 0);
  } finally {
    console.log = log;
  }
  const json = JSON.parse(readFileSync(join(dir, 'out', 'drift.json'), 'utf8'));
  assert.equal(json.novas.length, 1);
  assert.equal(json.producao_gerado_em, '2026-12-01T11:23:51Z');
  assert.match(readFileSync(join(dir, 'out', 'drift.md'), 'utf8'), /- Tabelas e views › public\.a \| anon \| SELECT/);
  assert.match(readFileSync(output, 'utf8'), /abrir_issue=false\ncompleto=true\nnovas=1/);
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
