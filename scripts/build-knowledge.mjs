#!/usr/bin/env node
/**
 * Z-266 · Monta `content/conhecimento/index.json` a partir das fichas.
 *
 * As fichas são a fonte editorial (uma por arquivo, com `fonte` declarada); o
 * índice é derivado e existe para o runtime não varrer o disco. Rode
 * `npm run content:knowledge` depois de acrescentar ou editar uma ficha.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { buildKnowledgeIndex } from '../shared/knowledge.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'content', 'conhecimento');
const OUTPUT = path.join(DIR, 'index.json');

/**
 * @param {string} dir
 * @param {string} [output]
 * @returns {string} conteúdo JSON gravado
 */
export function buildKnowledge(dir = DIR, output = OUTPUT) {
  const entries = readdirSync(dir)
    .filter((name) => name.endsWith('.json') && name !== 'index.json')
    .sort()
    .map((name) => JSON.parse(readFileSync(path.join(dir, name), 'utf8')));
  const serialized = buildKnowledgeIndex(entries);
  writeFileSync(output, serialized, 'utf8');
  return serialized;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const serialized = buildKnowledge();
  const count = JSON.parse(serialized).fichas.length;
  console.log(`conhecimento: ${count} fichas em ${path.relative(ROOT, OUTPUT)}`);
}
