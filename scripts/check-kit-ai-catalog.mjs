#!/usr/bin/env node
/**
 * Z-177 · O espelho de estruturas e caixas não pode divergir da tela
 *
 * `src/lib/kitBuilder.ts` é a verdade para a pessoa; `shared/kitAiCatalog.ts` é
 * a cópia que o servidor lê (a fronteira de arquitetura proíbe a API importar o
 * cliente). Se alguém somar um modelo ou uma caixa num lado só, o prompt do
 * agente passa a sugerir algo que a tela não tem — ou a tela mostra algo que o
 * agente não conhece. Este check falha a CI nesse caso.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function idsFromSource(file, marker) {
  const text = readFileSync(resolve(root, file), 'utf8');
  const start = text.indexOf(marker);
  if (start < 0) throw new Error(`${file}: não achei ${marker}`);
  const end = text.indexOf('\n];', start);
  const block = text.slice(start, end < 0 ? undefined : end);
  return [...block.matchAll(/\bid:\s*'([^']+)'/g)].map((match) => match[1]).sort();
}

const pairs = [
  ['src/lib/kitBuilder.ts', 'export const kitTemplates', 'shared/kitAiCatalog.ts', 'kitAiTemplates'],
  ['src/lib/kitBuilder.ts', 'export const kitBoxes', 'shared/kitAiCatalog.ts', 'kitAiBoxes'],
];

let failed = false;
for (const [srcFile, srcMarker, mirrorFile, mirrorMarker] of pairs) {
  const source = idsFromSource(srcFile, srcMarker);
  const mirror = idsFromSource(mirrorFile, `export const ${mirrorMarker}`);
  const missing = source.filter((id) => !mirror.includes(id));
  const extra = mirror.filter((id) => !source.includes(id));
  if (missing.length || extra.length) {
    failed = true;
    console.error(`✖ ${mirrorMarker} divergiu de ${srcMarker}`);
    if (missing.length) console.error(`  falta no espelho: ${missing.join(', ')}`);
    if (extra.length) console.error(`  sobra no espelho: ${extra.join(', ')}`);
  }
}

if (failed) {
  console.error('Rode novamente depois de alinhar shared/kitAiCatalog.ts com src/lib/kitBuilder.ts.');
  process.exit(1);
}
console.log('✓ estruturas e caixas do agente de kit alinhadas com a tela');
