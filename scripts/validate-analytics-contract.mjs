#!/usr/bin/env node
// N-198: `FunnelEventMap` é o contrato, mas nada impedia divergir — evento
// declarado sem disparo (ou disparo fora do mapa) só aparecia em produção,
// quando o provedor recusa a propriedade. Este gate compara os dois lados.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export function declaredEvents(source) {
  const start = source.indexOf('export interface FunnelEventMap {');
  if (start < 0) return [];
  const body = source.slice(start + 'export interface FunnelEventMap {'.length).split('\n}')[0];
  return [...body.matchAll(/^\s{2}([a-z_]+):\s*\{/gm)].map((match) => match[1]).sort();
}

/**
 * Disparos do contrato. Vale o nome em literal, em aspa simples ou dupla, e o
 * nome vindo de `constante` declarada no mesmo arquivo: comparar so com o
 * literal dava falso alarme em todo disparo escrito via constante.
 */
export function emittedEvents(source) {
  const names = new Set();
  for (const match of source.matchAll(/trackFunnelEvent\(\s*(?:'([a-z_]+)'|"([a-z_]+)")/g)) {
    names.add(match[1] ?? match[2]);
  }
  for (const match of source.matchAll(/trackFunnelEvent\(\s*([A-Za-z_$][\w$]*)\s*[,)]/g)) {
    const constante = new RegExp(`(?:const|let|var)\\s+${match[1]}\\s*(?::[^=]+)?=\\s*(?:'([a-z_]+)'|"([a-z_]+)")`).exec(source);
    const nome = constante?.[1] ?? constante?.[2];
    if (nome) names.add(nome);
  }
  return [...names].sort();
}

function sourceFiles(root) {
  const files = [];
  const walk = (directory) => {
    for (const entry of readdirSync(directory)) {
      const full = join(directory, entry);
      if (statSync(full).isDirectory()) { walk(full); continue; }
      if (!/\.(ts|tsx)$/.test(entry)) continue;
      if (/\.(test|spec)\.(ts|tsx)$/.test(entry)) continue;
      if (full.endsWith(join('lib', 'analytics.ts'))) continue;
      files.push(full);
    }
  };
  walk(join(root, 'src'));
  return files.sort();
}

export function auditContract({ root = process.cwd(), baseline = [] } = {}) {
  const declared = declaredEvents(readFileSync(join(root, 'src/lib/analytics.ts'), 'utf8'));
  const emitted = new Set();
  for (const file of sourceFiles(root)) {
    for (const name of emittedEvents(readFileSync(file, 'utf8'))) emitted.add(name);
  }
  const missing = declared.filter((name) => !emitted.has(name));
  const unknown = [...emitted].filter((name) => !declared.includes(name)).sort();
  const baselined = new Set(baseline);
  return {
    declared,
    emitted: [...emitted].sort(),
    missing,
    unknown,
    // Só falha o que é novo: a linha de base guarda dívida aceita explicitamente.
    unbaselined: missing.filter((name) => !baselined.has(name)),
    staleBaseline: baseline.filter((name) => !missing.includes(name)).sort(),
  };
}

/**
 * Dívida aceita explicitamente: evento já declarado no mapa cujo disparo chega
 * numa etapa posterior. Cada etapa que instrumenta o evento tira o nome daqui,
 * senão `staleBaseline` acusa a linha de base velha.
 */
export function readAnalyticsBaseline({ root = process.cwd() } = {}) {
  try {
    return JSON.parse(readFileSync(join(root, 'scripts/analytics-contract-baseline.json'), 'utf8')).missing ?? [];
  } catch {
    return [];
  }
}

const isMain = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const result = auditContract({ baseline: readAnalyticsBaseline() });
  console.log(`Contrato de analytics: ${result.declared.length} eventos declarados, ${result.emitted.length} com disparo no código.`);
  if (result.unknown.length) console.error(`Disparo fora do mapa: ${result.unknown.join(', ')}`);
  if (result.unbaselined.length) console.error(`Declarado sem disparo: ${result.unbaselined.join(', ')}`);
  if (result.staleBaseline.length) console.error(`Linha de base desatualizada: ${result.staleBaseline.join(', ')}`);
  const failed = result.unknown.length + result.unbaselined.length + result.staleBaseline.length > 0;
  if (failed) process.exit(1);
  console.log('Contrato de analytics em dia.');
}
