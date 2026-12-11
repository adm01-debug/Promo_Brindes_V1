import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';

const script = resolve('scripts/stage-content.mjs');
// Diretorios proprios (nao a pasta real content/produtos/) para nao colidir
// com outros arquivos de teste (ex.: validate-persuasion-limits) que varrem
// o conteudo real em paralelo (node --test roda arquivos concorrentemente).
const productsDir = mkdtempSync(join(tmpdir(), 'stage-content-produtos-'));
const generated = join(mkdtempSync(join(tmpdir(), 'stage-content-saida-')), 'content.generated.json');

const run = () => spawnSync(process.execPath, [script], {
  encoding: 'utf8',
  env: { ...process.env, CONTENT_PRODUCTS_DIR: productsDir, CONTENT_INDEX_DESTINATION: generated },
});

function withTempProduct(file, contents, body) {
  const path = join(productsDir, file);
  writeFileSync(path, JSON.stringify(contents), 'utf8');
  try {
    return body();
  } finally {
    rmSync(path, { force: true });
  }
}

test.afterEach(() => {
  rmSync(generated, { force: true });
});

test('gera um indice vazio quando nao ha conteudo publicado', () => {
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.ok(existsSync(generated));
  assert.deepEqual(JSON.parse(readFileSync(generated, 'utf8')), {});
});

test('inclui um produto valido no indice, indexado pelo sku', () => {
  withTempProduct('09999.json', { sku: '09999', atualizadoEm: '2026-12-15', seo: { titulo: 'Teste' } }, () => {
    const result = run();
    assert.equal(result.status, 0, result.stderr);
    const index = JSON.parse(readFileSync(generated, 'utf8'));
    assert.equal(index['09999'].seo.titulo, 'Teste');
  });
});

test('build falha em erro de esquema e nao grava o indice', () => {
  withTempProduct('09998.json', { sku: '09998', atualizadoEm: '2026-12-15', campoInventado: true }, () => {
    const result = run();
    assert.equal(result.status, 1, result.stdout);
    assert.match(result.stderr, /erro\(s\) de conteudo/);
    assert.equal(existsSync(generated), false);
  });
});

test('aviso de SKU ausente na view nunca quebra o build (roda sem rede)', () => {
  withTempProduct('09997.json', { sku: '09997', atualizadoEm: '2026-12-15' }, () => {
    const result = run();
    assert.equal(result.status, 0, result.stderr);
    assert.doesNotMatch(result.stdout + result.stderr, /view publica indisponivel|HTTP \d/);
  });
});

test.after(() => {
  rmSync(productsDir, { recursive: true, force: true });
  rmSync(generated, { force: true });
});