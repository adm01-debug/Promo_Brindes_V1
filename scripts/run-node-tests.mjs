#!/usr/bin/env node
// E-173: o gate `npm run check` roda TODAS as suítes `tests/*.node.mjs` por este
// único alvo, em vez de enumerá-las à mão — suíte nova entra sozinha. Só ficam
// de fora as que dependem de infraestrutura própria e já rodam no workflow dela.
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const EXCLUDED_SUITES = new Map([
  ['queue-concurrency.node.mjs', 'precisa de Postgres; roda em database.yml (npm run test:queue-concurrency)'],
  ['graphify-tools.node.mjs', 'precisa do CLI graphify; roda em graphify.yml (npm run test:graphify)'],
  ['session-start-hook.node.mjs', 'importada por graphify-tools.node.mjs; roda em graphify.yml (npm run test:graphify)'],
]);

export function gateSuites(directory = 'tests') {
  return readdirSync(directory)
    .filter((name) => name.endsWith('.node.mjs') && !EXCLUDED_SUITES.has(name))
    .sort()
    .map((name) => join(directory, name));
}

const isMain = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  const suites = gateSuites();
  console.log(`Suítes node no gate: ${suites.length} (fora: ${[...EXCLUDED_SUITES.keys()].join(', ')})`);
  const result = spawnSync(process.execPath, ['--test', ...suites], { stdio: 'inherit' });
  process.exit(result.status ?? 1);
}
