import { FALLBACK_SITE_ORIGIN } from '../../shared/siteOrigin.js';
import { CANONICAL_CATALOG_URL, LEGACY_PRODUCT_RESOURCE, resolveCatalogApiKey, resolveCatalogOrigin, resolveCatalogResource } from '../../shared/catalogAccess.js';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { UUID_PATTERN } from './identifiers.js';
import { fallbackPageShell, renderPageShell, type PublicPageMetadata, type ServerContentSection } from './pageShell.js';
import { productJsonLd, productMetaDescription } from '../../shared/structuredData.js';
import { readProductContent, type ProductContent } from './productContent.js';

// E-169: chave, recurso e origem resolvidos em shared/catalogAccess.ts.
const CATALOG_URL = CANONICAL_CATALOG_URL;
// E-167: mesmo literal do cliente, em um lugar só.
const FALLBACK_SITE_URL = FALLBACK_SITE_ORIGIN;
const PRODUCT_FIELDS = 'id,name,sku,slug,short_description,description,ai_summary,ai_description,primary_image_url,primary_image_fallback_url,set_image_url,og_image_url,images';
const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,198}[a-z0-9])?$/i;
export const NETWORK_TIMEOUT_MS = 8_000;

export interface PublicProductRow {
  id: string;
  name: string;
  sku: string;
  slug: string | null;
  short_description: string | null;
  description: string | null;
  ai_summary: string | null;
  ai_description: string | null;
  primary_image_url: string | null;
  primary_image_fallback_url: string | null;
  set_image_url: string | null;
  og_image_url: string | null;
  images: unknown;
}

export class PublicProductPageError extends Error {
  constructor(readonly status: 400 | 503, message: string) {
    super(message);
  }
}


function imageCandidates(row: PublicProductRow): string[] {
  const fromImages = Array.isArray(row.images) ? row.images.filter((image): image is string => typeof image === 'string' && image.trim().length > 0) : [];
  return [row.og_image_url, row.primary_image_url, row.set_image_url, row.primary_image_fallback_url, ...fromImages]
    .filter((image): image is string => Boolean(image?.trim()));
}

// Mesma ordem de normalizeImages (src/lib/catalog.ts): é a foto que a galeria abre primeiro.
function galleryFirstImage(row: PublicProductRow): string | undefined {
  const fromImages = Array.isArray(row.images) ? row.images.filter((image): image is string => typeof image === 'string' && image.trim().length > 0) : [];
  return [row.primary_image_url, row.primary_image_fallback_url, ...fromImages].find((image): image is string => Boolean(image?.trim()));
}

export function configuredSiteOrigin(): string {
  return resolveCatalogOrigin(process.env as Record<string, string | undefined>, FALLBACK_SITE_URL);
}

function isValidAppShell(html: string): boolean {
  return /<div\s+id=["']root["'][^>]*>/i.test(html)
    && /<script\b[^>]*\bsrc=["']\/assets\//i.test(html)
    && !/Protected Deployment|Log in to Vercel/i.test(html);
}

export function validProductIdentifier(value: string): boolean {
  return UUID_PATTERN.test(value) || SLUG_PATTERN.test(value);
}

export async function fetchPublicProduct(identifier: string): Promise<PublicProductRow | null> {
  if (!validProductIdentifier(identifier)) throw new PublicProductPageError(400, 'Identificador de produto inválido.');
  const apiKey = resolveCatalogApiKey(process.env as Record<string, string | undefined>);
  if (!apiKey) throw new PublicProductPageError(503, 'Catálogo público não configurado.');
  const isUuid = UUID_PATTERN.test(identifier);
  const params = new URLSearchParams({ select: PRODUCT_FIELDS, is_active: 'eq.true', limit: '1' });
  params.set(isUuid ? 'id' : 'slug', `eq.${identifier}`);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), NETWORK_TIMEOUT_MS);
  const get = async (resource: string) => fetch(`${CATALOG_URL}/rest/v1/${resource}?${params.toString()}`, {
    headers: { apikey: apiKey, Authorization: `Bearer ${apiKey}`, Accept: 'application/json' }, signal: controller.signal,
  });
  try {
    let response = await get(resolveCatalogResource(process.env.VITE_PRODUCT_CATALOG_RESOURCE));
    if (response.status === 404 && resolveCatalogResource(process.env.VITE_PRODUCT_CATALOG_RESOURCE) !== 'v_products_public') response = await get(LEGACY_PRODUCT_RESOURCE);
    if (!response.ok) throw new PublicProductPageError(503, 'Catálogo temporariamente indisponível.');
    // O timer só é limpo após JSON; o corpo também faz parte da consulta.
    const products = await response.json().catch(() => null);
    if (!Array.isArray(products) || !products[0] || typeof products[0] !== 'object') return null;
    const row = products[0] as Partial<PublicProductRow>;
    if (typeof row.id !== 'string' || typeof row.name !== 'string' || typeof row.sku !== 'string') return null;
    return row as PublicProductRow;
  } catch {
    throw new PublicProductPageError(503, 'Catálogo temporariamente indisponível.');
  } finally {
    clearTimeout(timeout);
  }
}

export interface PublicCatalogPreviewRow {
  name: string;
  slug: string | null;
  short_description: string | null;
}

/** Termo do filtro vem de conteúdo versionado; ainda assim só letra, número, espaço e hífen. */
function safePreviewTerm(value: string | undefined): string {
  const term = value?.trim() ?? '';
  return /^[\p{L}\p{N} .-]{2,40}$/u.test(term) ? term : '';
}

/**
 * Z-022: os produtos que a home e a curadoria mostram, lidos do mesmo recurso
 * público que a aplicação usa. Falha de catálogo devolve lista vazia: a rota
 * continua 200 com o texto editorial, nunca vira 503 por causa de uma lista.
 */
export async function fetchCatalogPreview(options: { search?: string; featured?: boolean; limit?: number }): Promise<PublicCatalogPreviewRow[]> {
  const apiKey = resolveCatalogApiKey(process.env as Record<string, string | undefined>);
  if (!apiKey) return [];
  const params = new URLSearchParams({
    select: 'name,slug,short_description',
    is_active: 'eq.true',
    limit: String(Math.min(24, Math.max(1, options.limit ?? 10))),
    // Mesma ordenação curada do cliente (src/lib/catalog.ts).
    order: 'is_featured.desc.nullslast,is_bestseller.desc.nullslast,name.asc,id.asc',
  });
  if (options.featured) params.set('is_featured', 'eq.true');
  const term = safePreviewTerm(options.search);
  if (term) params.set('or', `(name.ilike.*${term}*,short_description.ilike.*${term}*)`);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), NETWORK_TIMEOUT_MS);
  try {
    const response = await fetch(`${CATALOG_URL}/rest/v1/${resolveCatalogResource(process.env.VITE_PRODUCT_CATALOG_RESOURCE)}?${params.toString()}`, {
      headers: { apikey: apiKey, Authorization: `Bearer ${apiKey}`, Accept: 'application/json' }, signal: controller.signal,
    });
    if (!response.ok) return [];
    const rows = await response.json().catch(() => null);
    if (!Array.isArray(rows)) return [];
    return rows.flatMap((row): PublicCatalogPreviewRow[] => {
      const value = row as Partial<PublicCatalogPreviewRow>;
      if (typeof value.name !== 'string' || !value.name.trim()) return [];
      return [{ name: value.name.trim(), slug: typeof value.slug === 'string' ? value.slug : null, short_description: typeof value.short_description === 'string' ? value.short_description : null }];
    });
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export async function loadAppShell(): Promise<string> {
  try {
    // O build copia o HTML final com os hashes de assets para api/_lib; a
    // Vercel inclui essa cópia no pacote de cada função via includeFiles.
    // O caminho alternativo existe somente sob Vitest e aponta para uma
    // fixture versionada; produção sempre usa o artefato gerado pelo build.
    const shellPath = process.env.NODE_ENV === 'test' && process.env.SITE_TEST_APP_SHELL === '1'
      ? join(process.cwd(), 'tests', 'fixtures', 'app-shell.html')
      : join(process.cwd(), 'api', '_lib', 'app-shell.generated.html');
    const shell = await readFile(shellPath, 'utf8');
    if (!isValidAppShell(shell)) throw new Error('invalid app shell');
    return shell;
  } catch {
    throw new PublicProductPageError(503, 'Site temporariamente indisponível.');
  }
}

// Z-168: as camadas da ficha (tecnicas, combina com, na vida real) tambem vao
// no HTML do servidor, para rastreador e IA lerem o que o visitante com JS ve.
export function contentLayers(content: ProductContent | null): ServerContentSection[] {
  if (!content) return [];
  const sections: ServerContentSection[] = [];
  const tecnicas = (content.tecnicas ?? [])
    .filter((tecnica) => Boolean(tecnica?.id))
    .map((tecnica) => tecnica.nomeAmigavel?.trim() || tecnica.id);
  if (tecnicas.length) sections.push({ heading: 'Técnicas de personalização', text: tecnicas.join(', ') });
  const combina = (content.combinaCom ?? []).map((sku) => sku.trim()).filter(Boolean);
  if (combina.length >= 2) sections.push({ heading: 'Combina com', text: combina.join(', ') });
  const vida = (content.naVidaReal ?? [])
    .filter((foto) => Boolean(foto?.autorizacao?.arquivo && foto?.autorizacao?.data && foto.legenda?.trim()))
    .map((foto) => foto.legenda.trim());
  if (vida.length) sections.push({ heading: 'Na vida real', text: vida.join(' ') });
  return sections;
}

export function productMetadata(row: PublicProductRow, contentIndexPath?: string): PublicPageMetadata {
  const siteOrigin = configuredSiteOrigin();
  const slug = row.slug?.trim() || row.id;
  // Z-138/Z-141: SKU fora do catálogo nunca chega aqui (fetchPublicProduct já
  // devolveu null e a rota respondeu 404 antes) — a camada de conteúdo só é
  // lida para um produto que a view pública confirmou que existe agora.
  // `contentIndexPath` só existe para teste; produção sempre usa o padrão.
  const content = contentIndexPath ? readProductContent(row.sku.trim(), contentIndexPath) : readProductContent(row.sku.trim());
  const description = content?.seo?.descricao
    ?? productMetaDescription([row.ai_summary, row.short_description, row.ai_description, row.description]);
  const images = imageCandidates(row);
  const imageUrl = images[0] || `${siteOrigin}/images/product-placeholder.svg`;
  return {
    title: content?.seo?.titulo ? `${content.seo.titulo} | Promo Brindes` : `${row.name.trim()} | Promo Brindes`,
    description,
    canonicalUrl: `${siteOrigin}/produto/${encodeURIComponent(slug)}`,
    imageUrl,
    preloadImageUrl: galleryFirstImage(row),
    jsonLd: productJsonLd({ origin: siteOrigin, slug, name: row.name.trim(), sku: row.sku.trim(), description, images: images.length ? images : [imageUrl] }),
    // Z-021: nome, descrição e código da ficha vão no HTML do servidor, para
    // rastreador sem JavaScript e IA lerem o produto sem executar o app.
    serverContent: {
      heading: row.name.trim(),
      summary: description,
      facts: [{ label: 'Código', value: row.sku.trim() }],
      sections: contentLayers(content),
      links: [
        { label: 'Ver no catálogo', href: `${siteOrigin}/catalogo` },
        { label: 'Pedir preço', href: `${siteOrigin}/orcamento` },
      ],
    },
  };
}

export function unavailableProductShell(shell: string, canonicalUrl: string, title: string, description: string): string {
  return renderPageShell(shell, {
    title,
    description,
    canonicalUrl,
    imageUrl: `${configuredSiteOrigin()}/images/hero-gen-z-v2.webp`,
    noIndex: true,
  });
}

export function emergencyPageShell(canonicalUrl: string, title: string, description: string): string {
  return fallbackPageShell({ title, description, canonicalUrl, imageUrl: `${configuredSiteOrigin()}/images/hero-gen-z-v2.webp`, noIndex: true });
}
