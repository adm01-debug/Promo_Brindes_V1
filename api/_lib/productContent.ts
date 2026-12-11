// Z-138: leitura da camada de conteudo por SKU no servidor (funcoes da
// Vercel). O indice e gerado no build por scripts/stage-content.mjs (Z-139) e
// nao entra no Git. Ausencia de indice ou de SKU e `null`, nunca erro — um
// erro aqui derrubaria a pagina do produto por causa de um arquivo opcional.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ProductContent } from '../../shared/productContentTypes.js';

export type { ProductContent, ProductContentMedia } from '../../shared/productContentTypes.js';

type ContentIndex = Record<string, ProductContent>;

let cachedIndex: ContentIndex | null = null;
let cachedPath: string | null = null;

function defaultIndexPath(): string {
  return join(process.cwd(), 'api', '_lib', 'content.generated.json');
}

function loadIndex(indexPath: string): ContentIndex {
  if (cachedIndex && cachedPath === indexPath) return cachedIndex;
  let index: ContentIndex = {};
  if (existsSync(indexPath)) {
    try {
      index = JSON.parse(readFileSync(indexPath, 'utf8')) as ContentIndex;
    } catch {
      index = {};
    }
  }
  cachedIndex = index;
  cachedPath = indexPath;
  return index;
}

/** Le a camada de conteudo do SKU no indice gerado no build. Ausencia = `null`, nunca erro. */
export function readProductContent(sku: string, indexPath: string = defaultIndexPath()): ProductContent | null {
  if (!sku) return null;
  const index = loadIndex(indexPath);
  return index[sku] ?? null;
}

/** Só para teste: o índice é lido uma vez por processo (mesmo padrão de outros caches do repo). */
export function resetProductContentCacheForTests(): void {
  cachedIndex = null;
  cachedPath = null;
}