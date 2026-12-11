import { ideaLandingMeta, IDEA_INDEX_PATH } from './ideaLandingPages.js';
import { CATALOGS_INDEX_TITLE } from './catalogMeta.js';
import { SITE_NAME } from './siteName.js';

/**
 * Regras de descrição e de dado estruturado compartilhadas entre o shell
 * pré-renderizado (`api/`) e a página React (`src/`). Cada lado montava a sua
 * versão e a hidratação trocava a do servidor por uma diferente (E-131/E-132).
 */
export const META_DESCRIPTION_MAX_LENGTH = 160;

/** Mesmo texto do fallback exibido na ficha (src/lib/catalog.ts). */
export const PRODUCT_DESCRIPTION_FALLBACK = 'Um brinde pensado para valorizar a presença da sua marca.';

/**
 * Normaliza espaços e corta na última palavra inteira dentro do limite (E-132).
 * Uma palavra única maior que o limite é cortada no limite.
 */
export function metaDescription(text: string, maxLength = META_DESCRIPTION_MAX_LENGTH): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  const prefix = normalized.slice(0, maxLength + 1);
  const lastSpace = prefix.lastIndexOf(' ');
  const cut = lastSpace > 0 ? prefix.slice(0, lastSpace) : normalized.slice(0, maxLength);
  return cut.replace(/[\s,;:–-]+$/, '');
}

/** Primeiro texto não vazio, já normalizado e cortado; sem nenhum, o fallback da ficha. */
export function productMetaDescription(candidates: Array<string | null | undefined>): string {
  const source = candidates.find((candidate) => Boolean(candidate?.trim()));
  return metaDescription(source || PRODUCT_DESCRIPTION_FALLBACK);
}

export interface BreadcrumbItem {
  name: string;
  /** Caminho na raiz do site (ex.: /catalogo). */
  path: string;
}

/** Trilha de navegação como dado estruturado (E-133). */
export function breadcrumbJsonLd(origin: string, items: BreadcrumbItem[]): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${origin}${item.path}`,
    })),
  };
}

/** Trilha das landings `/ideias/*`: o índice da seção é o nível do meio. */
export function ideaLandingBreadcrumbs(id: string, title: string): BreadcrumbItem[] {
  return [
    { name: 'Início', path: '/' },
    { name: ideaLandingMeta.ideias.title, path: IDEA_INDEX_PATH },
    { name: title, path: `/ideias/${id}` },
  ];
}

/** Trilha do índice de ideias (N-065). */
export function ideaIndexBreadcrumbs(): BreadcrumbItem[] {
  return [{ name: 'Início', path: '/' }, { name: ideaLandingMeta.ideias.title, path: IDEA_INDEX_PATH }];
}

/** Trilha de uma coleção compartilhada, igual à navegação Início › Catálogos. */
export function catalogCollectionBreadcrumbs(id: string, title: string): BreadcrumbItem[] {
  return [
    { name: 'Início', path: '/' },
    { name: CATALOGS_INDEX_TITLE, path: '/catalogos' },
    { name: title, path: `/catalogos?colecao=${encodeURIComponent(id)}` },
  ];
}

/** Bloco único com o tipo da página e a trilha, no mesmo script. */
export function jsonLdGraph(...nodes: Array<Record<string, unknown>>): Record<string, unknown> {
  return { '@context': 'https://schema.org', '@graph': nodes };
}

/** Z-022: lista publicada pela rota (home e curadorias) como `ItemList`. */
export function itemListJsonLd(origin: string, name: string, items: Array<{ name: string; path: string }>): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      url: `${origin}${item.path}`,
    })),
  };
}

export function productPagePath(slug: string): string {
  return `/produto/${encodeURIComponent(slug)}`;
}

export interface ProductStructuredDataInput {
  origin: string;
  slug: string;
  name: string;
  sku: string;
  description: string;
  images: string[];
}

/** Produto + trilha Início › Catálogo › produto, iguais no servidor e no cliente. */
export function productJsonLd(input: ProductStructuredDataInput): Record<string, unknown> {
  const path = productPagePath(input.slug);
  return jsonLdGraph(
    {
      '@type': 'Product',
      name: input.name,
      sku: input.sku,
      description: input.description,
      image: input.images,
      url: `${input.origin}${path}`,
      brand: { '@type': 'Brand', name: SITE_NAME },
    },
    breadcrumbJsonLd(input.origin, [
      { name: 'Início', path: '/' },
      { name: 'Catálogo', path: '/catalogo' },
      { name: input.name, path },
    ]),
  );
}
