import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { EXCLUDED_SUITES, gateSuites } from '../scripts/run-node-tests.mjs';

const scripts = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).scripts;
const allSuites = readdirSync('tests').filter((name) => name.endsWith('.node.mjs'));

test('E-173: toda suíte tests/*.node.mjs entra no gate ou tem exclusão justificada', () => {
  const inGate = new Set(gateSuites().map((file) => file.split(/[\\/]/).pop()));
  for (const name of allSuites) {
    assert.ok(inGate.has(name) || EXCLUDED_SUITES.has(name), `${name} fora do gate sem justificativa`);
  }
  assert.ok(inGate.has('run-node-tests.node.mjs'));
  assert.equal(inGate.size + EXCLUDED_SUITES.size, allSuites.length);
});

test('E-173: cada exclusão aponta um script npm existente que roda a suíte em outro workflow', () => {
  for (const [name, reason] of EXCLUDED_SUITES) {
    assert.ok(allSuites.includes(name), `${name} não existe mais em tests/`);
    const script = /npm run ([\w:-]+)/.exec(reason)?.[1];
    assert.ok(script && scripts[script], `${name}: motivo sem script npm válido`);
  }
});

test('E-173: o gate check usa o alvo único e não reenumera suítes node', () => {
  assert.match(scripts.check, /npm run test:node(?: |$)/);
  const nodeSuiteScripts = Object.entries(scripts)
    .filter(([, command]) => /^node --test tests\/[\w.-]+\.node\.mjs$/.test(command))
    .map(([name]) => name);
  for (const name of nodeSuiteScripts) {
    assert.doesNotMatch(scripts.check, new RegExp(`npm run ${name}(?: |$)`), `${name} roda duas vezes no check`);
  }
});
