import { STORAGE_KEYS } from './storageKeys';
import type { CatalogProduct } from '../types';

const STORAGE_KEY = STORAGE_KEYS.catalogComparison.name;
export const MAX_COMPARISON_ITEMS = 3;

interface StoredComparison {
  version: 2;
  productIds: string[];
  snapshots: unknown;
}

function isCatalogProduct(value: unknown): value is CatalogProduct {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const item = value as Partial<CatalogProduct>;
  return typeof item.id === 'string' && typeof item.name === 'string' && typeof item.sku === 'string'
    && typeof item.slug === 'string' && typeof item.imageUrl === 'string'
    && typeof item.minQuantity === 'number' && Array.isArray(item.colors)
    && Array.isArray(item.materials) && Boolean(item.dimensions);
}

export function normalizeComparison(value: unknown): CatalogProduct[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.flatMap((item) => {
    if (!isCatalogProduct(item) || seen.has(item.id) || item.id.length > 100) return [];
    seen.add(item.id);
    return [item];
  }).slice(0, MAX_COMPARISON_ITEMS);
}

// N-166: o retrato dos produtos vive no armazenamento local (aba que o criou);
// só os identificadores circulam pelo armazenamento da sessão, que é o único
// compartilhado entre abas — é ele que dispara o evento `storage`.
function readSnapshots(): unknown {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

/** N-166: liga `?comparar=id1,id2` ao parâmetro, sem nunca escrever na URL. */
export function loadComparisonIds(params: URLSearchParams): CatalogProduct[] {
  if (typeof window === 'undefined') return [];
  const fromUrl = (params.get('comparar') || '').split(',').map((id) => id.trim()).filter(Boolean).slice(0, MAX_COMPARISON_ITEMS);
  if (!fromUrl.length) return loadCatalogComparison();
  const known = normalizeComparison(readSnapshots());
  const picked = fromUrl.flatMap((id) => known.filter((product) => product.id === id));
  if (picked.length) return picked;
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) || '[]') as unknown;
    if (!Array.isArray(stored)) return [];
    const fallback = normalizeComparison(stored);
    return fromUrl.flatMap((id) => fallback.filter((product) => product.id === id));
  } catch {
    return [];
  }
}

export function loadCatalogComparison(): CatalogProduct[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = readSnapshots();
    if (Array.isArray(stored)) return normalizeComparison(stored); // compatibilidade com a seleção anterior
    if (!stored || typeof stored !== 'object') return [];
    const value = stored as Partial<StoredComparison>;
    const ids = Array.isArray(value.productIds) ? value.productIds.filter((id): id is string => typeof id === 'string') : [];
    return normalizeComparison(value.snapshots).filter((product) => ids.includes(product.id));
  } catch {
    return [];
  }
}

export function saveCatalogComparison(products: CatalogProduct[]): void {
  if (typeof window === 'undefined') return;
  try {
    const normalized = normalizeComparison(products);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    if (normalized.length) {
      const stored: StoredComparison = { version: 2, productIds: normalized.map((product) => product.id), snapshots: normalized };
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    }
    else window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Browsing in a restricted storage context must not block comparison.
  }
}
