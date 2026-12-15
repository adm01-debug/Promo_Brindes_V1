/**
 * Z-066: a curadoria do feed é uma ordem escrita à mão em `content/curados.json`
 * (os 40 da Z-144). Lista vazia mantém o feed como estava — destaques do
 * catálogo —, então o arquivo pode ser publicado antes da curadoria ficar pronta.
 */
const CURADOS_FILES = import.meta.glob<string>('../../content/curados.json', { query: '?raw', import: 'default', eager: true });

export function parseCurados(raw: string | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as { skus?: unknown };
    if (!Array.isArray(parsed.skus)) return [];
    const seen = new Set<string>();
    const skus: string[] = [];
    for (const value of parsed.skus) {
      if (typeof value !== 'string') continue;
      const sku = value.trim();
      if (!sku || seen.has(sku)) continue;
      seen.add(sku);
      skus.push(sku);
    }
    return skus;
  } catch {
    return [];
  }
}

export const CURADOS_SKUS = parseCurados(CURADOS_FILES['../../content/curados.json']);

/** Curados primeiro, na ordem escrita; o resto do catálogo vem depois, sem perder item. */
export function orderByCurados<T extends { sku: string }>(products: T[], curated: readonly string[] = CURADOS_SKUS): T[] {
  if (!curated.length) return products;
  const rank = new Map(curated.map((sku, index) => [sku, index]));
  const first = products
    .filter((product) => rank.has(product.sku))
    .sort((left, right) => (rank.get(left.sku) ?? 0) - (rank.get(right.sku) ?? 0));
  if (!first.length) return products;
  const rest = products.filter((product) => !rank.has(product.sku));
  return [...first, ...rest];
}