import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { readFileSync, copyFileSync, existsSync } from 'node:fs';

const OUT = 'docs/INDICE_EXECUCAO_PLANOS_20261122.md';
const SCRIPT = 'scripts/gerar-indice-etapas.mjs';

test('o índice está regerado para o HEAD atual (nada de inventário apodrecido)', () => {
  assert.ok(existsSync(OUT), `${OUT} não existe; rode npm run planos:indice`);
  const antes = readFileSync(OUT, 'utf8');
  const backup = `${OUT}.bak`;
  copyFileSync(OUT, backup);
  try {
    execFileSync('node', [SCRIPT], { stdio: 'pipe' });
    const depois = readFileSync(OUT, 'utf8');
    // A linha do cabeçalho carrega data e sha, que mudam a cada execução.
    const semCabecalho = (texto) => texto.split('\n').filter((l) => !l.startsWith('> Gerado por')).join('\n');
    assert.equal(
      semCabecalho(depois),
      semCabecalho(antes),
      `${OUT} está defasado em relação ao código. Rode: npm run planos:indice`,
    );
  } finally {
    copyFileSync(backup, OUT);
    execFileSync('rm', ['-f', backup]);
  }
});

test('os cabeçalhos dos dois planos não afirmam que nada foi executado', () => {
  for (const plano of [
    'docs/PLANO_CORRECOES_190_ETAPAS_20261122.md',
    'docs/PLANO_UX_NAVEGACAO_200_ETAPAS_20261122.md',
  ]) {
    const texto = readFileSync(plano, 'utf8');
    assert.ok(
      !/Nenhuma etapa deste documento foi executada/.test(texto),
      `${plano} ainda declara que nenhuma etapa foi executada; o índice prova o contrário.`,
    );
    assert.match(
      texto,
      /INDICE_EXECUCAO_PLANOS_20261122\.md/,
      `${plano} tem de apontar o índice de execução como fonte do que já entrou.`,
    );
  }
});

test('o índice declara que "sem evidência" não é o mesmo que "não feita"', () => {
  const texto = readFileSync(OUT, 'utf8');
  assert.match(texto, /n[ãa]o quer dizer "n[ãa]o feita"/i);
  assert.match(texto, /leia o código/i);
});
