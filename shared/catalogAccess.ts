/**
 * E-169: a chave, o recurso e a origem do catálogo público tinham três ordens
 * de precedência — a validação de orçamento lia `CATALOG_SUPABASE_PUBLISHABLE_KEY`
 * primeiro, o sitemap e a página de produto liam só `VITE_SUPABASE_PUBLISHABLE_KEY`,
 * e o cliente repetia a mesma regra no bundle. Resultado: um ambiente com
 * `CATALOG_SUPABASE_PUBLISHABLE_KEY` preenchida validava orçamento, mas o sitemap
 * e a página de produto caíam para o projeto canônico sem avisar. Aqui a ordem é
 * uma só, nas duas camadas.
 */

export const CANONICAL_PROJECT_ID = 'doufsxqlfjyuvxuezpln';
export const CANONICAL_CATALOG_URL = `https://${CANONICAL_PROJECT_ID}.supabase.co`;

export const LEGACY_PRODUCT_RESOURCE = 'v_products_public';
export const PUBLIC_PRODUCT_RESOURCE = 'v_site_products_public';

export type CatalogEnv = Record<string, string | undefined>;

/**
 * Ordem única: `CATALOG_SUPABASE_PUBLISHABLE_KEY` e depois
 * `VITE_SUPABASE_PUBLISHABLE_KEY`. Chave secreta nunca passa — o catálogo é
 * lido pelo navegador, e `sb_secret_` ali seria vazamento.
 */
export function resolveCatalogApiKey(env: CatalogEnv): string {
  const candidate = env.CATALOG_SUPABASE_PUBLISHABLE_KEY?.trim() || env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  return isPublicCatalogKey(candidate) ? candidate!.trim() : '';
}

/** Só aceita publishable/anon; qualquer outro formato vira string vazia. */
export function isPublicCatalogKey(candidate?: string): boolean {
  const value = candidate?.trim();
  if (!value || value.startsWith('sb_secret_')) return false;
  const parts = value.split('.');
  if (parts.length === 3) {
    try {
      const tokenPayload = parts[1];
      if (!tokenPayload) return false;
      const encoded = tokenPayload.replaceAll('-', '+').replaceAll('_', '/');
      const payload = JSON.parse(atob(encoded.padEnd(Math.ceil(encoded.length / 4) * 4, '='))) as { role?: string };
      return payload.role === 'anon';
    } catch {
      return false;
    }
  }
  return value.startsWith('sb_publishable_');
}

export function resolveCatalogResource(candidate?: string): string {
  return candidate?.trim() === LEGACY_PRODUCT_RESOURCE ? LEGACY_PRODUCT_RESOURCE : PUBLIC_PRODUCT_RESOURCE;
}

/**
 * Ordem única da origem: `VITE_PUBLIC_URL` e depois `SITE_PUBLIC_ORIGIN`.
 * Só `https:` passa; o resto cai no canônico, para que um ambiente mal
 * configurado não gere endereço relativo no sitemap.
 */
export function resolveCatalogOrigin(env: CatalogEnv, fallback: string): string {
  const candidate = env.VITE_PUBLIC_URL?.trim() || env.SITE_PUBLIC_ORIGIN?.trim();
  if (!candidate) return fallback;
  try {
    const url = new URL(candidate);
    return url.protocol === 'https:' ? url.origin : fallback;
  } catch {
    return fallback;
  }
}

/** Host da chamada REST. URL local explícita continua valendo para testes. */
export function resolveCatalogBaseUrl(candidate: string | undefined, fallback = CANONICAL_CATALOG_URL): string {
  const value = candidate?.trim();
  if (!value) return fallback;
  try {
    const url = new URL(value);
    if (url.username || url.password || !['http:', 'https:'].includes(url.protocol)) return fallback;
    if (['localhost', '127.0.0.1'].includes(url.hostname)) return url.origin;
    if (url.protocol === 'https:' && url.hostname === `${CANONICAL_PROJECT_ID}.supabase.co`) return fallback;
  } catch {
    return fallback;
  }
  return fallback;
}
