import { ideaLandingIds, IDEA_INDEX_PATH } from '../shared/ideaLandingPages.js';
import { SITE_MAP_PATH } from '../shared/siteMap.js';
import { currentCampaignYear } from '../shared/campaignYears.js';
import { routePublished } from '../shared/flagRoutes.js';
import { catalogPreviews, occasionPreviews } from './_lib/curatedPagePreviews.js';
import { configuredSiteOrigin } from './_lib/publicProductPage.js';
import { LEGACY_PRODUCT_RESOURCE, resolveCatalogApiKey, resolveCatalogResource } from '../shared/catalogAccess.js';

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
   * D16(b): o sitemap fica **sem** `lastmod` nos produtos até o canônico
   * publicar `updated_at`. `created_at` não é data de modificação, e publicá-la
   * como `lastmod` mentiria para o mecanismo de busca. A view canônica do site
   * (`v_site_products_public`) expõe só `created_at` — conferido no banco: 36
   * colunas, nenhuma de atualização. Só a view de reserva (`v_products_public`)
   * expõe `updated_at`, e é a única fonte com data real de edição.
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

/**
 * D16(b): só a data real de modificação publica `lastmod`. Sem `updated_at` na
 * fonte, a entrada sai sem `lastmod` — nunca com `created_at` no lugar dela.
 */
export function productLastModified(product: ProductSitemapRow): string | null {
  return product.updated_at?.trim() || null;
}

const MAX_SITEMAP_URLS = 50_000;
const STATIC_PAGES = [
  { path: '/', changeFrequency: 'weekly', priority: '1.0' },
  { path: '/catalogo', changeFrequency: 'daily', priority: '0.9' },
  { path: '/catalogos', changeFrequency: 'weekly', priority: '0.8' },
  // N-065: o índice das ideias é o nível acima das quatro landings abaixo.
  { path: IDEA_INDEX_PATH, changeFrequency: 'monthly', priority: '0.7' },
  { path: '/montar-kit', changeFrequency: 'weekly', priority: '0.8' },
  { path: '/datas-comemorativas', changeFrequency: 'monthly', priority: '0.8' },
  { path: '/tendencias', changeFrequency: 'weekly', priority: '0.7' },
  { path: '/quiz', changeFrequency: 'monthly', priority: '0.7' },
  { path: '/escolher', changeFrequency: 'monthly', priority: '0.7' },
  // Z-270: a tela "me da uma ideia" fica no mesmo nivel do quiz e do modo escolha.
  { path: '/ideia', changeFrequency: 'monthly', priority: '0.7' },
  { path: '/sobre', changeFrequency: 'monthly', priority: '0.6' },
  { path: '/contato', changeFrequency: 'monthly', priority: '0.6' },
  { path: '/privacidade', changeFrequency: 'yearly', priority: '0.2' },
  // N-068: o mapa do site lista as mesmas rotas fixas de STATIC_PAGES.
  { path: SITE_MAP_PATH, changeFrequency: 'monthly', priority: '0.3' },
  // E-136: derivado de shared/ideaLandingPages.ts; uma landing nova entra aqui sem edição manual.
  ...ideaLandingIds.map((id) => ({ path: `/ideias/${id}`, changeFrequency: 'monthly', priority: '0.7' }) as const),
] as const;

class CatalogHttpError extends Error {
  constructor(readonly status: number) {
    super(`Catalog request failed (${status})`);
  }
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
  // Página atrás de flag desligada não entra no sitemap (shared/flagRoutes.ts).
  const publishedPages = STATIC_PAGES.filter((page) => routePublished(page.path, process.env));
  const maxProductUrls = MAX_SITEMAP_URLS - publishedPages.length - Object.keys(currentCatalogPreviews).length - Object.keys(occasionPreviews).length;
  // E-169: ordem unica em shared/catalogAccess.ts.
  const apiKey = resolveCatalogApiKey(process.env as Record<string, string | undefined>);
  const preferredResource = resolveCatalogResource(process.env.VITE_PRODUCT_CATALOG_RESOURCE);
  let products: ProductSitemapRow[] = [];
  let catalogAvailable = true;

  try {
    products = await fetchAllProducts(preferredResource, apiKey, maxProductUrls);
  } catch (error) {
    if (preferredResource !== 'v_products_public' && error instanceof CatalogHttpError && error.status === 404) {
      try {
        products = await fetchAllProducts(LEGACY_PRODUCT_RESOURCE, apiKey, maxProductUrls);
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

  const staticEntries = publishedPages.map((page) =>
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
