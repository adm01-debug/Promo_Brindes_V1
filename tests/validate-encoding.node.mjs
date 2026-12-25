import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { findMojibake, scanTree } from '../scripts/validate-encoding.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(ROOT, 'scripts', 'validate-encoding.mjs');

// As sequências abaixo são montadas por código, nunca coladas: a guarda varre a
// própria suíte, então um exemplo quebrado literal aqui seria acusado.
const quebrado = (texto) => [...Buffer.from(texto, 'utf8')].map((b) => String.fromCharCode(b)).join('')
  .replace(/[\u0080-\u009f]/g, (c) => ({ '\u0080': '\u20ac', '\u0093': '\u201c', '\u0094': '\u201d', '\u0097': '\u2014', '\u0085': '\u2026' })[c] ?? c);

test('acusa cedilha gravada como dois caracteres e diz qual era o certo', () => {
  const achados = findMojibake(`const t = '160 ${quebrado('peças')}';`);
  assert.equal(achados.length, 1);
  assert.equal(achados[0].line, 1);
  assert.equal(achados[0].suggestion, 'ç');
});

test('acusa as aspas curvas quebradas, abertura e fecho', () => {
  const achados = findMojibake(`<p>${quebrado('“')}ideia${quebrado('”')}</p>`);
  assert.deepEqual(achados.map((a) => a.suggestion), ['“', '”']);
});

test('acusa o ponto medial e o sinal de vezes do resumo do kit', () => {
  const achados = findMojibake(`${quebrado('·')} 50 kits ${quebrado('×')} 3 un.`);
  assert.deepEqual(achados.map((a) => a.suggestion), ['·', '×']);
});

test('acusa as reticências e o travessão', () => {
  const achados = findMojibake(`${quebrado('impressão…')} ${quebrado('—')}`);
  assert.deepEqual(achados.map((a) => a.suggestion).sort(), ['—', '…', 'ã'].sort());
});

test('NÃO e SALMÃO não são texto quebrado', () => {
  // Ã seguido de ASCII é português correto: a guarda não pode reprovar o site
  // inteiro por causa de "NÃO DEU PARA ABRIR AGORA" e "SALMÃO".
  assert.deepEqual(findMojibake('NÃO DEU PARA ABRIR AGORA; cor SALMÃO; LIMÃO; CÂMARA'), []);
});

test('texto correto com acento, cedilha e aspas curvas passa', () => {
  assert.deepEqual(findMojibake('“160 peças · versão 2 × 3 un. — impressão…”'), []);
});

test('aponta a linha certa em arquivo de várias linhas', () => {
  const achados = findMojibake(['linha certa', 'outra certa', `${quebrado('versão')} 2`].join('\n'));
  assert.deepEqual(achados.map((a) => a.line), [3]);
});

test('varredura devolve arquivo, linha e sugestão', () => {
  const achados = scanTree(
    ['/src'],
    [],
    () => ['/src/a.tsx'],
    () => `const x = '${quebrado('peças')}';`,
    () => true,
  );
  assert.equal(achados.length, 1);
  assert.equal(achados[0].file, '/src/a.tsx');
  assert.equal(achados[0].suggestion, 'ç');
});

test('pasta sem arquivo de código falha em vez de aprovar silenciosamente', () => {
  assert.throws(() => scanTree(['/src'], [], () => [], () => '', () => true), /Nenhum arquivo de código encontrado em \/src/);
});

test('CLI: código 0 no repositório atual', () => {
  const atual = spawnSync(process.execPath, [SCRIPT], { encoding: 'utf8' });
  assert.equal(atual.status, 0, atual.stderr);
  assert.match(atual.stdout, /Codificação íntegra/);
});

test('CLI: arquivo quebrado sai com código 1 e cita arquivo, linha e correção', (t) => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'encoding-'));
  t.after(() => fs.rmSync(raiz, { recursive: true, force: true }));
  fs.mkdirSync(path.join(raiz, 'scripts'));
  fs.mkdirSync(path.join(raiz, 'src'));
  fs.copyFileSync(SCRIPT, path.join(raiz, 'scripts', 'validate-encoding.mjs'));
  fs.writeFileSync(path.join(raiz, 'src', 'Tela.tsx'), `export const t = '160 ${quebrado('peças')}';\n`);
  const resultado = spawnSync(process.execPath, [path.join(raiz, 'scripts', 'validate-encoding.mjs')], { encoding: 'utf8' });
  assert.equal(resultado.status, 1, resultado.stdout);
  assert.match(resultado.stderr, /Texto quebrado \(UTF-8 gravado como Latin-1\/Windows-1252\)/);
  assert.match(resultado.stderr, /src\/Tela\.tsx:1 {2}"[^"]+" deveria ser "ç"/);
  assert.equal(resultado.stdout, '');
});
