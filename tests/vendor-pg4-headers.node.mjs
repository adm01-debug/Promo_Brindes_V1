// Gate do plano Z (Z-005): todo arquivo portado do Promo Gifts V4 carrega o
// cabeçalho de origem. Sem isso, correção feita no V4 não é rastreável aqui e
// vira duas verdades sobre a mesma regra de catálogo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const PORTED_DIR = 'src/lib/pg4';

// // Portado de Promo_Gifts_V4/<caminho relativo> @ <sha> em <AAAA-MM-DD>; alterações: <texto>
export const HEADER_PATTERN =
  /^\/\/ Portado de Promo_Gifts_V4\/([^@\s]+) @ ([0-9a-f]{7,40}) em (\d{4}-\d{2}-\d{2}); alterações: (\S.*)$/;

export function checkHeader(source) {
  const lines = source.split(/\r?\n/);
  const firstContent = lines.find((line) => line.trim() !== '') ?? '';
  const match = HEADER_PATTERN.exec(firstContent);
  if (!match) {
    return {
      ok: false,
      reason: `primeira linha não é cabeçalho de porte: ${firstContent.slice(0, 80)}`,
    };
  }
  const [, origin, sha, date, changes] = match;
  return { ok: true, origin, sha, date, changes: changes.trim() };
}

export function listPortedFiles(directory = PORTED_DIR) {
  const files = [];
  let entries;
  try {
    entries = readdirSync(directory);
  } catch (error) {
    if (error.code === 'ENOENT') return files;
    throw error;
  }
  for (const entry of entries) {
    const full = join(directory, entry);
    if (statSync(full).isDirectory()) {
      files.push(...listPortedFiles(full));
      continue;
    }
    if (/\.(ts|tsx)$/.test(entry)) files.push(full);
  }
  return files.sort();
}

test('a pasta de código portado tem README com a política', () => {
  const readme = readFileSync(join(PORTED_DIR, 'README.md'), 'utf8');
  assert.match(readme, /Cabeçalho obrigatório/);
  assert.match(readme, /alterações:/);
});

test('todo arquivo em src/lib/pg4/ tem cabeçalho válido', () => {
  const files = listPortedFiles();
  for (const file of files) {
    const result = checkHeader(readFileSync(file, 'utf8'));
    assert.equal(result.ok, true, `${file}: ${result.reason}`);
    // Origem precisa ser caminho relativo do V4, nunca absoluto nem com `..`.
    assert.match(result.origin, /^[A-Za-z0-9_.-]+(\/[A-Za-z0-9_.-]+)+$/);
    assert.equal(result.origin.includes('..'), false, `${file}: origem com ..`);
    assert.ok(result.changes.length > 0, `${file}: alterações vazias`);
  }
});

test('o verificador reprova cabeçalho ausente, sha curto e alterações vazias', () => {
  assert.equal(checkHeader('export const a = 1;\n').ok, false);
  assert.equal(
    checkHeader('// Portado de Promo_Gifts_V4/src/lib/a.ts @ abc em 2026-12-09; alterações: x\n').ok,
    false,
  );
  assert.equal(
    checkHeader('// Portado de Promo_Gifts_V4/src/lib/a.ts @ 9f2c1ab em 09/12/2026; alterações: x\n').ok,
    false,
  );
  assert.equal(
    checkHeader('// Portado de Promo_Gifts_V4/src/lib/a.ts @ 9f2c1ab em 2026-12-09; alterações:\n').ok,
    false,
  );
});

test('o verificador aceita cabeçalho válido mesmo com linha em branco acima', () => {
  const source =
    '\n// Portado de Promo_Gifts_V4/src/lib/media.ts @ 9f2c1ab em 2026-12-09; alterações: sem Deno\n\nexport const a = 1;\n';
  const result = checkHeader(source);
  assert.equal(result.ok, true);
  assert.equal(result.origin, 'src/lib/media.ts');
  assert.equal(result.sha, '9f2c1ab');
  assert.equal(result.date, '2026-12-09');
  assert.equal(result.changes, 'sem Deno');
});
