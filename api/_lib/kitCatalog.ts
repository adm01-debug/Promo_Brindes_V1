/**
 * Z-177 · De onde saem as estruturas, caixas e categorias da sugestão de kit
 *
 * As estruturas e as caixas são as mesmas da tela (`src/lib/kitBuilder.ts`);
 * o servidor não importa o cliente, então a leitura é por JSON já curado em
 * `shared/kitAiCatalog.ts`. As categorias vêm do catálogo público pela view que
 * o site usa — a mesma chave publishable, nunca a secreta.
 *
 * Falha de rede não derruba a sugestão: sem categorias, o filtro devolve
 * `fallback` e a tela oferece as estruturas como hoje (ZD-03).
 */

import {
  CANONICAL_CATALOG_URL,
  resolveCatalogApiKey,
} from '../../shared/catalogAccess.js';
import { kitAiBoxes, kitAiTemplates } from '../../shared/kitAiCatalog.js';
import type { KitAiCatalogEntry } from '../../shared/kitAi.js';

const CATEGORY_RESOURCE = 'categories';
const CATEGORY_LIMIT = 200;
const REQUEST_TIMEOUT_MS = 8_000;

export interface KitCategoryRow { name: string | null; is_active: boolean | null }

/** Estruturas que vão ao prompt: só o que a tela mostra. */
export function kitTemplatesForPrompt(): KitAiCatalogEntry[] {
  return kitAiTemplates.map((template) => ({
    id: template.id,
    name: template.name,
    occasion: template.occasion ?? '',
    slots: template.slots.map((slot) => slot.label),
    suggests: template.suggests ?? {},
  }));
}

export function kitBoxesForPrompt(): { id: string; name: string }[] {
  return kitAiBoxes.map((box) => ({ id: box.id, name: box.name }));
}

export function categoryNamesFromRows(rows: readonly KitCategoryRow[]): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const row of rows) {
    if (row.is_active === false) continue;
    const name = typeof row.name === 'string' ? row.name.trim() : '';
    if (!name || seen.has(name)) continue;
    seen.add(name);
    names.push(name);
  }
  return names;
}

/**
 * Categorias ativas do catálogo público. Devolve `[]` em qualquer falha: a
 * sugestão ainda pode devolver estrutura e caixa sem elas.
 */
export async function loadKitCategoryNames(signal?: AbortSignal): Promise<string[]> {
  const key = resolveCatalogApiKey(process.env);
  if (!key) return [];
  const url = new URL(`${CANONICAL_CATALOG_URL}/rest/v1/${CATEGORY_RESOURCE}`);
  url.searchParams.set('select', 'name,is_active');
  url.searchParams.set('order', 'name.asc');
  url.searchParams.set('limit', String(CATEGORY_LIMIT));
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const combined = signal ? AbortSignal.any([controller.signal, signal]) : controller.signal;
  try {
    const response = await fetch(url, { headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: combined });
    if (!response.ok) return [];
    const rows = await response.json().catch(() => null);
    if (!Array.isArray(rows)) return [];
    return categoryNamesFromRows(rows as KitCategoryRow[]);
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}
