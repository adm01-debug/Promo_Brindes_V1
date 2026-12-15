/**
 * Z-267 · De onde saem os produtos das ideias
 *
 * O catálogo é do projeto Promo Gifts e chega aqui pela mesma view pública que
 * o site usa (`v_site_products_public`, contrato travado em
 * `scripts/check-catalog-public-contract.mjs`). Só entram colunas que a view
 * realmente expõe: pedir `engraving_type` ou `lead_time_days` derrubou o
 * catálogo em produção entre 29/11 e 01/12/2026 (src/lib/catalog.ts:62).
 *
 * O filtro por faixa de quantidade é do código, não do modelo: peça cujo mínimo
 * não cabe no pedido nunca vira candidata.
 */

import {
  CANONICAL_CATALOG_URL,
  PUBLIC_PRODUCT_RESOURCE,
  resolveCatalogApiKey,
} from '../../shared/catalogAccess.js';
import type { IdeaQuantityBand } from '../../shared/ideaBands.js';
import { ApiError } from './apiError.js';
import type { IdeaCandidate } from './ideasPrompt.js';

/** Só colunas do contrato público — conferido em scripts/check-catalog-public-contract.mjs:6. */
export const IDEA_CATALOG_FIELDS = [
  'slug',
  'name',
  'sku',
  'min_quantity',
  'materials',
  'allows_personalization',
  'short_description',
  'ai_summary',
].join(',');

/** Teto de linhas lidas; o prompt recebe no máximo IDEA_PROMPT_CANDIDATES. */
export const IDEA_CATALOG_LIMIT = 400;
export const IDEA_PROMPT_CANDIDATES = 24;
const REQUEST_TIMEOUT_MS = 8_000;

export interface IdeaCatalogRow {
  slug: string | null;
  name: string | null;
  sku: string | null;
  min_quantity: number | null;
  materials: unknown;
  allows_personalization: boolean | null;
  short_description: string | null;
  ai_summary: string | null;
}

/** Faixa pedida → quantidade que o pedido comporta. */
export const IDEA_QUANTITY_RANGE: Record<IdeaQuantityBand, readonly [number, number]> = {
  'ate-50': [1, 50],
  '51-200': [51, 200],
  '201-500': [201, 500],
  '501-2-mil': [501, 2000],
  'acima-2-mil': [2001, Number.MAX_SAFE_INTEGER],
  'a-definir': [1, Number.MAX_SAFE_INTEGER],
};

function materialList(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string' && item.trim() !== '').slice(0, 4);
  if (typeof value === 'string') {
    // A view às vezes devolve lista como texto separado por vírgula.
    return value.split(',').map((item) => item.trim()).filter(Boolean).slice(0, 4);
  }
  return [];
}

/** Transforma as linhas do catálogo nos candidatos que o modelo pode escolher. */
export function ideaCandidatesFromRows(rows: readonly IdeaCatalogRow[], quantidade: IdeaQuantityBand): IdeaCandidate[] {
  const [, max] = IDEA_QUANTITY_RANGE[quantidade] ?? IDEA_QUANTITY_RANGE['a-definir'];
  const seen = new Set<string>();
  const candidates: IdeaCandidate[] = [];
  for (const row of rows) {
    if (typeof row.sku !== 'string' || !row.sku.trim()) continue;
    if (typeof row.name !== 'string' || !row.name.trim()) continue;
    // O mínimo da peça precisa caber no pedido; mínimo desconhecido entra.
    if (typeof row.min_quantity === 'number' && row.min_quantity > max) continue;
    const sku = row.sku.trim();
    if (seen.has(sku)) continue;
    seen.add(sku);
    candidates.push({
      sku,
      nome: row.name.trim(),
      slug: typeof row.slug === 'string' && row.slug.trim() ? row.slug.trim() : null,
      materiais: materialList(row.materials),
      // A view pública não expõe `engraving_type`: a técnica vem da ficha pelo material.
      tecnica: null,
    });
    if (candidates.length === IDEA_PROMPT_CANDIDATES) break;
  }
  return candidates;
}

function catalogEndpoint(): { url: URL; key: string } {
  const key = resolveCatalogApiKey(process.env as Record<string, string | undefined>);
  if (!key) throw new ApiError('O catálogo está indisponível; fale com quem atende.', 503, 'catalog_unavailable');
  const base = process.env.CATALOG_BASE_URL?.trim() || CANONICAL_CATALOG_URL;
  const url = new URL(`${base}/rest/v1/${PUBLIC_PRODUCT_RESOURCE}`);
  url.searchParams.set('select', IDEA_CATALOG_FIELDS);
  url.searchParams.set('is_active', 'is.true');
  url.searchParams.set('order', 'min_quantity.asc');
  url.searchParams.set('limit', String(IDEA_CATALOG_LIMIT));
  return { url, key };
}

/** Lê o catálogo público. Qualquer falha vira 503 honesto — nunca catálogo vazio silencioso. */
export async function loadIdeaCatalogRows(signal?: AbortSignal): Promise<IdeaCatalogRow[]> {
  const { url, key } = catalogEndpoint();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const combined = signal ? AbortSignal.any([controller.signal, signal]) : controller.signal;
  try {
    const response = await fetch(url, { headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: combined });
    if (!response.ok) throw new ApiError('O catálogo não respondeu; tente de novo.', 503, 'catalog_unavailable');
    const rows = await response.json().catch(() => null);
    if (!Array.isArray(rows)) throw new ApiError('O catálogo respondeu em formato inesperado.', 502, 'catalog_invalid');
    return rows as IdeaCatalogRow[];
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError('O catálogo não respondeu; tente de novo.', 503, 'catalog_unavailable');
  } finally {
    clearTimeout(timeout);
  }
}
