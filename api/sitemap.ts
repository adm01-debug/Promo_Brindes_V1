import { ideaLandingIds } from '../shared/ideaLandingPages.js';
import { currentCampaignYear } from '../shared/campaignYears.js';
import { catalogPreviews, occasionPreviews } from './_lib/curatedPagePreviews.js';
import { configuredSiteOrigin } from './_lib/publicProductPage.js';

const CANONICAL_PROJECT_ID = 'doufsxqlfjyuvxuezpln';
const SUPABASE_URL = `https://${CANONICAL_PROJECT_ID}.supabase.co`;
export const REQUEST_TIMEOUT_MS = 8_000;

interface VercelRequest {
  method?: string;
}

interface VercelResponse {
  setHeader(name: string, value: string): void;
  status(code: number): VercelResponse;
  send(body: string): void;
}

interface ProductSitemapRow {
  id: string;
  slug: string | null;
  /**
   * E-134: data publicada como `lastmod`. A view canônica do site
   * (`v_site_products_public`) expõe só `created_at` — conferido no banco: 36
   * colunas, nenhuma de atualização. A view de reserva (`v_products_public`)
   * expõe `updated_at`. Então `lastmod` sai com a melhor data que a fonte tem,
   * e na view padrão isso é a publicação do produto, não a última edição.
   * Acrescentar `updated_at` à view canônica é decisão do projeto canônico,
   * não deste site (AGENTS.md: sem migrations daqui).
   */
  created_at?: string | null;
  updated_at?: string | null;
}

/** E-134: a data que cada view oferece, sem pedir coluna que ela não tem. */
function productDateColumns(resource: string): string {
  return resource === 'v_products_public' ? 'created_at,updated_at' : 'created_at';
}

/** E-134: melhor data disponível da linha, para o `lastmod` da entrada. */
export function productLastModified(product: ProductSitemapRow): string | null {
  return product.updated_at?.trim() || product.created_at?.trim() || null;
}

const MAX_SITEMAP_URLS = 50_000;
const STATIC_PAGES = [
  { path: '/', changeFrequency: 'weekly', priority: '1.0' },
  { path: '/catalogo', changeFrequency: 'daily', priority: '0.9' },
  { path: '/catalogos', changeFrequency: 'weekly', priority: '0.8' },
  { path: '/montar-kit', changeFrequency: 'weekly', priority: '0.8' },
  { path: '/datas-comemorativas', changeFrequency: 'monthly', priority: '0.8' },
  { path: '/sobre', changeFrequency: 'monthly', priority: '0.6' },
  { path: '/contato', changeFrequency: 'monthly', priority: '0.6' },
  { path: '/privacidade', changeFrequency: 'yearly', priority: '0.2' },
  // E-136: derivado de shared/ideaLandingPages.ts; uma landing nova entra aqui sem edição manual.
  ...ideaLandingIds.map((id) => ({ path: `/ideias/${id}`, changeFrequency: 'monthly', priority: '0.7' }) as const),
] as const;

class CatalogHttpError extends Error {
  constructor(readonly status: number) {
    super(`Catalog request failed (${status})`);
  }
}

function publicApiKey(candidate?: string): string {
  const value = candidate?.trim();
  if (!value || value.startsWith('sb_secret_')) return '';
  const parts = value.split('.');
  if (parts.length === 3) {
    try {
      const tokenPayload = parts[1];
      if (!tokenPayload) return '';
      const encoded = tokenPayload.replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(encoded.padEnd(Math.ceil(encoded.length / 4) * 4, '='))) as { role?: string };
      if (payload.role !== 'anon') return '';
    } catch {
      return '';
    }
  } else if (!value.startsWith('sb_publishable_')) return '';
  return value;
}

function productResource(candidate?: string): 'v_site_products_public' | 'v_products_public' {
  return candidate?.trim() === 'v_products_public' ? 'v_products_public' : 'v_site_products_public';
}

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (character) => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    "'": '&apos;',
    '"': '&quot;',
  })[character] || character);
}

function urlEntry(location: string, changeFrequency: string, priority: string, lastModified?: string | null) {
  return [
    '  <url>',
    `    <loc>${escapeXml(location)}</loc>`,
    lastModified ? `    <lastmod>${escapeXml(lastModified.slice(0, 10))}</lastmod>` : '',
    `    <changefreq>${changeFrequency}</changefreq>`,
    `    <priority>${priority}</priority>`,
    '  </url>',
  ].filter(Boolean).join('\n');
}

async function fetchAllProducts(resource: string, apiKey: string, maxProductUrls: number): Promise<ProductSitemapRow[]> {
  const pageSize = 1000;
  const products: ProductSitemapRow[] = [];
  for (let offset = 0; products.length < maxProductUrls; offset += pageSize) {
    const limit = Math.min(pageSize, maxProductUrls - products.length);
    const params = new URLSearchParams({
      select: `id,slug,${productDateColumns(resource)}`,
      is_active: 'eq.true',
      slug: 'not.is.null',
      order: 'created_at.desc.nullslast,id.asc',
      limit: String(limit),
      offset: String(offset),
    });
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let catalogResponse: Response;
    try {
      catalogResponse = await fetch(`${SUPABASE_URL}/rest/v1/${resource}?${params.toString()}`, {
        signal: controller.signal,
        headers: { apikey: apiKey, Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
      });
    } finally {
      clearTimeout(timeout);
    }
    if (!catalogResponse.ok) throw new CatalogHttpError(catalogResponse.status);
    const page = await catalogResponse.json() as ProductSitemapRow[];
    products.push(...page.slice(0, limit));
    if (page.length < limit) break;
  }
  return products;
}

export default async function handler(request: VercelRequest, response: VercelResponse) {
  if (request.method && !['GET', 'HEAD'].includes(request.method)) {
    response.setHeader('Allow', 'GET, HEAD');
    response.status(405).send('Method Not Allowed');
    return;
  }

  if (request.method === 'HEAD') {
    response.setHeader('Content-Type', 'application/xml; charset=utf-8');
    response.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    response.status(200).send('');
    return;
  }

  // E-063: mesma origem validada (https, sem caminho) usada no canonical das páginas.
  const siteUrl = configuredSiteOrigin();
  const currentCatalogPreviews = catalogPreviews();
  const maxProductUrls = MAX_SITEMAP_URLS - STATIC_PAGES.length - Object.keys(currentCatalogPreviews).length - Object.keys(occasionPreviews).length;
  const apiKey = publicApiKey(process.env.VITE_SUPABASE_PUBLISHABLE_KEY);
  const preferredResource = productResource(process.env.VITE_PRODUCT_CATALOG_RESOURCE);
  let products: ProductSitemapRow[] = [];
  let catalogAvailable = true;

  try {
    products = await fetchAllProducts(preferredResource, apiKey, maxProductUrls);
  } catch (error) {
    if (preferredResource !== 'v_products_public' && error instanceof CatalogHttpError && error.status === 404) {
      try {
        products = await fetchAllProducts('v_products_public', apiKey, maxProductUrls);
      } catch {
        catalogAvailable = false;
      }
    } else {
      catalogAvailable = false;
    }
  }

  if (!catalogAvailable) {
    response.setHeader('Content-Type', 'text/plain; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Retry-After', '300');
    response.status(503).send(request.method === 'HEAD' ? '' : 'Sitemap temporariamente indisponível.');
    return;
  }

  const staticEntries = STATIC_PAGES.map((page) =>
    urlEntry(`${siteUrl}${page.path}`, page.changeFrequency, page.priority));
  const currentYear = currentCampaignYear();
  const curatedEntries = [
    ...Object.keys(currentCatalogPreviews).map((id) =>
      urlEntry(`${siteUrl}/catalogos?colecao=${encodeURIComponent(id)}`, 'monthly', '0.7')),
    ...Object.keys(occasionPreviews).map((id) =>
      urlEntry(`${siteUrl}/datas-comemorativas?ano=${currentYear}&data=${encodeURIComponent(id)}`, 'yearly', '0.6')),
  ];
  const seenSlugs = new Set<string>();
  const productEntries = products.flatMap((product) => {
    const slug = product.slug?.trim();
    if (!slug || seenSlugs.has(slug)) return [];
    seenSlugs.add(slug);
    return [urlEntry(`${siteUrl}/produto/${encodeURIComponent(slug)}`, 'weekly', '0.8', productLastModified(product))];
  });
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...staticEntries,
    ...curatedEntries,
    ...productEntries,
    '</urlset>',
  ].join('\n');

  response.setHeader('Content-Type', 'application/xml; charset=utf-8');
  response.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  response.status(200).send(request.method === 'HEAD' ? '' : xml);
}
