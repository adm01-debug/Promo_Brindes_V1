import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { extrairDocs, extrairNaoEBug } from '../scripts/ci/render-workflow-docs.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR_WF = join(RAIZ, '.github', 'workflows');
const run = promisify(execFile);

test('extrai o bloco # docs: com as quatro chaves', () => {
  const texto = [
    '# docs:',
    '#   gatilho: push em main',
    '#   prova: que nada quebrou',
    '#   falha: a PR fica vermelha',
    '#   avisa: o autor da PR',
    'name: Exemplo',
  ].join('\n');
  assert.deepEqual(extrairDocs(texto), {
    gatilho: 'push em main',
    prova: 'que nada quebrou',
    falha: 'a PR fica vermelha',
    avisa: 'o autor da PR',
  });
});

test('linha mais indentada continua o valor da chave anterior', () => {
  const texto = [
    '# docs:',
    '#   gatilho: diário',
    '#   prova: resumo do run com o Advisor',
    '#     e o diff de grants',
    '#   falha: job vermelho',
    '#   avisa: issue de drift',
  ].join('\n');
  assert.equal(extrairDocs(texto).prova, 'resumo do run com o Advisor e o diff de grants');
});

test('workflow sem bloco devolve null', () => {
  assert.equal(extrairDocs('name: X\non: push\n'), null);
});

test('extrai itens de # nao-e-bug: e junta a continuação indentada', () => {
  const texto = [
    '# nao-e-bug:',
    '#   - sem-commit: nada mudou',
    '#   - retrato-antigo: retrato de produção com mais de 6 h',
    '#     mostra o diff marcado',
    'name: X',
  ].join('\n');
  assert.deepEqual(extrairNaoEBug(texto), [
    { chave: 'sem-commit', descricao: 'nada mudou' },
    { chave: 'retrato-antigo', descricao: 'retrato de produção com mais de 6 h mostra o diff marcado' },
  ]);
});

test('todo workflow tem # docs: com gatilho, prova, falha e avisa', async () => {
  const arquivos = (await readdir(DIR_WF)).filter((f) => f.endsWith('.yml'));
  assert.ok(arquivos.length > 0);
  const faltando = [];
  for (const arquivo of arquivos) {
    const bloco = extrairDocs(await readFile(join(DIR_WF, arquivo), 'utf8'));
    if (!bloco) {
      faltando.push(`${arquivo}: sem bloco`);
      continue;
    }
    for (const campo of ['gatilho', 'prova', 'falha', 'avisa']) {
      if (!bloco[campo]) faltando.push(`${arquivo}: sem ${campo}`);
    }
  }
  assert.deepEqual(faltando, []);
});

test('docs/ci/README.md está regerado para os workflows atuais', async () => {
  await run('node', [join(RAIZ, 'scripts/ci/render-workflow-docs.mjs'), '--check'], { cwd: RAIZ });
});
