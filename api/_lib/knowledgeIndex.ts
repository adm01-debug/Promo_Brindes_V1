/**
 * Z-266 · Leitura do índice de conhecimento no servidor
 *
 * Mesmo padrão de `api/_lib/productContent.ts`: o índice é um arquivo do repositório
 * (`content/conhecimento/index.json`, gerado por `scripts/build-knowledge.mjs` e
 * conferido no `content:check`), lido uma vez e guardado em memória. Vai junto da
 * função na Vercel por `includeFiles` em `vercel.json`.
 *
 * Índice ausente não é catálogo vazio: quem precisa de técnica/número de ficha
 * responde 503, porque sem a ficha o guard não tem como autorizar número nenhum.
 */

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseKnowledgeIndex, type KnowledgeEntry } from '../../shared/knowledge.js';

export const KNOWLEDGE_INDEX_RELATIVE = join('content', 'conhecimento', 'index.json');

let cached: readonly KnowledgeEntry[] | null = null;
let cachedPath: string | null = null;

function defaultPath(): string {
  return join(process.cwd(), KNOWLEDGE_INDEX_RELATIVE);
}

/** Fichas do conhecimento. Vazio significa índice ausente ou inválido. */
export function readKnowledgeIndex(filePath: string = defaultPath()): readonly KnowledgeEntry[] {
  if (cached && cachedPath === filePath) return cached;
  let entries: readonly KnowledgeEntry[] = [];
  if (existsSync(filePath)) {
    try {
      entries = parseKnowledgeIndex(JSON.parse(readFileSync(filePath, 'utf8')));
    } catch {
      entries = [];
    }
  }
  cached = entries;
  cachedPath = filePath;
  return entries;
}
