import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { avaliar, lerTabela, contarArquivo, DOC_PADRAO, TOTAL_ESPERADO } from '../scripts/e490/contar-etapas.mjs';

const CABECALHO = '| Etapa | Titulo | Veredito | Evidencia ou decisao | Citada em |\n|---|---|---|---|---|\n';
const LINHA = (id, veredito = 'feita', evidencia = '`AGENTS.md:1`') =>
  `| \`${id}\` | Etapa ${id} | ${veredito} | ${evidencia} | docs/plano-z/01-blocos-A-B.md |`;
const documento = (linhas) => `# doc\n\n${CABECALHO}${linhas.join('\n')}\n`;

const TODAS = Array.from({ length: TOTAL_ESPERADO }, (_, i) => LINHA(`Z-${String(i + 1).padStart(3, '0')}`));

test('E490: o documento da main tem as 300 etapas com veredito e passa no contador', () => {
  const r = contarArquivo(DOC_PADRAO);
  assert.equal(r.erro, undefined);
  assert.deepEqual(r.problemas, []);
  assert.equal(r.total, TOTAL_ESPERADO);
  assert.equal(r.total, r.feitas + r.dispensadas + r.pendentes);
});

test('E490: aceita os extremos Z-001 e Z-300 e nao inventa etapa em falta', () => {
  const r = avaliar(lerTabela(documento([LINHA('Z-001'), LINHA('Z-300', 'dispensada')])), 2);
  assert.deepEqual(r.problemas, []);
  assert.equal(r.feitas, 1);
  assert.equal(r.dispensadas, 1);
});

test('E490: ID repetido reprova', () => {
  const r = avaliar(lerTabela(documento([...TODAS, LINHA('Z-001')])));
  assert.deepEqual(r.repetidos, ['Z-001']);
  assert.ok(r.problemas.some((p) => p.includes('ID repetido')));
});

test('E490: evidencia vazia reprova', () => {
  const linhas = [...TODAS.slice(1), LINHA('Z-001', 'feita', '')];
  const r = avaliar(lerTabela(documento(linhas)));
  assert.deepEqual(r.vazios, ['Z-001']);
  assert.ok(r.problemas.some((p) => p.includes('evidencia vazia')));
});

test('E490: veredito fora de feita, dispensada e pendente reprova', () => {
  const r = avaliar(lerTabela(documento([LINHA('Z-001', 'bloqueada')])));
  assert.ok(r.problemas.some((p) => p.includes('bloqueada')));
});

test('E490: total divergente reprova', () => {
  const r = avaliar(lerTabela(documento(TODAS.slice(0, 10))));
  assert.ok(r.problemas.some((p) => p.includes('total divergente: 10')));
});

test('E490: tabela sem linhas reprova e nunca conta como zero pendentes', () => {
  const r = avaliar(lerTabela('# doc sem tabela\n'));
  assert.ok(r.problemas.includes('tabela sem linhas'));
  assert.notEqual(r.problemas.length, 0);
});

test('E490: arquivo ilegivel e erro, nao sucesso', () => {
  const dir = mkdtempSync(join(tmpdir(), 'e490-'));
  try {
    const r = contarArquivo(join(dir, 'nao-existe.md'));
    assert.ok(r.erro, 'precisa devolver erro');
    const saida = spawnSync(process.execPath, ['scripts/e490/contar-etapas.mjs', join(dir, 'nao-existe.md')], { encoding: 'utf8' });
    assert.notEqual(saida.status, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('E490: duas execucoes paralelas dao a mesma saida (o script so le)', () => {
  const antes = readFileSync(DOC_PADRAO, 'utf8');
  const rodar = () => execFileSync(process.execPath, ['scripts/e490/contar-etapas.mjs'], { encoding: 'utf8' });
  const [a, b] = [rodar(), rodar()];
  assert.equal(a, b);
  assert.match(a, /^total=300 feitas=\d+ dispensadas=\d+ pendentes=\d+$/m);
  assert.equal(readFileSync(DOC_PADRAO, 'utf8'), antes);
});

test('E490: falha com codigo diferente de zero quando a tabela tem defeito', () => {
  const dir = mkdtempSync(join(tmpdir(), 'e490-'));
  try {
    const alvo = join(dir, 'doc.md');
    writeFileSync(alvo, documento([LINHA('Z-001'), LINHA('Z-001')]));
    const saida = spawnSync(process.execPath, ['scripts/e490/contar-etapas.mjs', alvo, '1'], { encoding: 'utf8' });
    assert.equal(saida.status, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
