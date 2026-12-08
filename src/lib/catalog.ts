import type { CatalogProduct, Category, ProductColor } from '../types';
import { accentInsensitivePattern, buildCatalogSearchGroups, normalizeSku } from './search';
import { isCatalogCategoryId, parseCatalogPage, resolveColorValues, resolveMaterialValues } from './catalogFilters';
import { isWithinNoveltyWindow, productBadgeConfig } from './productBadges';
import { anyAbortSignal } from './browserCompat';
import { cleanSupplierText } from '../../shared/supplierText';

const CANONICAL_PROJECT_ID = 'doufsxqlfjyuvxuezpln';
const CANONICAL_URL = `https://${CANONICAL_PROJECT_ID}.supabase.co`;

export function resolveSupabaseUrl(candidate?: string): string {
  const value = candidate?.trim();
  if (!value) return CANONICAL_URL;
  try {
    const url = new URL(value);
    if (url.username || url.password || !['http:', 'https:'].includes(url.protocol)) return CANONICAL_URL;
    if (['localhost', '127.0.0.1'].includes(url.hostname)) return url.origin;
    if (url.protocol === 'https:' && url.hostname === `${CANONICAL_PROJECT_ID}.supabase.co`) return CANONICAL_URL;
  } catch {
    return CANONICAL_URL;
  }
  return CANONICAL_URL;
}

export function resolvePublicApiKey(candidate?: string): string {
  const value = candidate?.trim();
  if (!value || value.startsWith('sb_secret_')) return '';
  const parts = value.split('.');
  if (parts.length === 3) {
    try {
      const tokenPayload = parts[1];
      if (!tokenPayload) return '';
      const encoded = tokenPayload.replaceAll('-', '+').replaceAll('_', '/');
      const payload = JSON.parse(atob(encoded.padEnd(Math.ceil(encoded.length / 4) * 4, '='))) as { role?: string };
      if (payload.role !== 'anon') return '';
    } catch {
      return '';
    }
  } else if (!value.startsWith('sb_publishable_')) {
    return '';
  }
  return value;
}

export function resolveProductResource(candidate?: string): typeof PUBLIC_PRODUCT_RESOURCE | typeof LEGACY_PRODUCT_RESOURCE {
  return candidate?.trim() === LEGACY_PRODUCT_RESOURCE ? LEGACY_PRODUCT_RESOURCE : PUBLIC_PRODUCT_RESOURCE;
}

function resolveUrl(): string {
  return resolveSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
}

const API_URL = `${resolveUrl()}/rest/v1`;
const LEGACY_PRODUCT_RESOURCE = 'v_products_public';
const PUBLIC_PRODUCT_RESOURCE = 'v_site_products_public';
const API_KEY = resolvePublicApiKey(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
const PREFERRED_PRODUCT_RESOURCE = resolveProductResource(import.meta.env.VITE_PRODUCT_CATALOG_RESOURCE);
let activeProductResource = PREFERRED_PRODUCT_RESOURCE;

export const PRODUCT_FIELDS = [
  'id',
  'name',
  'sku',
  'slug',
  'primary_image_url',
  'primary_image_fallback_url',
  'set_image_url',
  'og_image_url',
  'images',
  'category_id',
  'main_category_id',
  'short_description',
  'description',
  'ai_title',
  'ai_summary',
  'ai_description',
  'brand',
  'min_quantity',
  'is_new',
  'is_featured',
  'is_bestseller',
  'is_kit',
  'allows_personalization',
  'has_commercial_packaging',
  // engraving_type, engraving_description, description_packaging_info e lead_time_days
  // NÃO existem em v_site_products_public (só parte delas em v_products_public). Pedi-las
  // derrubou o catálogo inteiro em produção (PostgREST 400) entre 29/11 e 01/12/2026.
  // Antes de acrescentar coluna aqui, ela precisa existir na view do site:
  // EXPECTED_CATALOG_COLUMNS em scripts/check-catalog-public-contract.mjs (trava: tests/catalog-select.test.ts).
  'color_swatches',
  'materials',
  'dimensions',
  'width_cm',
  'height_cm',
  'length_cm',
  'capacity_ml',
  'weight_g',
  'created_at',
].join(',');

// E-110: prévias que só exibem a foto (cartões de categoria, capas) pedem o mínimo
// que mapProductRow exige — sempre um subconjunto de PRODUCT_FIELDS, nunca coluna nova.
export const PREVIEW_PRODUCT_FIELDS = ['id', 'name', 'sku', 'slug', 'primary_image_url', 'primary_image_fallback_url', 'images'].join(',');

export interface ProductRow {
  id: string | null;
  name: string | null;
  sku: string | null;
  slug: string | null;
  primary_image_url: string | null;
  primary_image_fallback_url: string | null;
  set_image_url: string | null;
  og_image_url: string | null;
  images: unknown;
  category_id: string | null;
  main_category_id: string | null;
  short_description: string | null;
  description: string | null;
  ai_title: string | null;
  ai_summary: string | null;
  ai_description: string | null;
  brand: string | null;
  min_quantity: number | null;
  is_new: boolean | null;
  is_featured: boolean | null;
  is_bestseller: boolean | null;
  is_kit: boolean | null;
  allows_personalization: boolean | null;
  engraving_type: string | null;
  engraving_description: string | null;
  description_packaging_info: string | null;
  lead_time_days: number | null;
  has_commercial_packaging: boolean | null;
  color_swatches: unknown;
  materials: unknown;
  dimensions: unknown;
  width_cm: number | null;
  height_cm: number | null;
  length_cm: number | null;
  capacity_ml: number | null;
  weight_g: number | null;
  created_at?: string | null;
}

export interface CatalogQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  exactSku?: string;
  categoryId?: string;
  categoryIds?: string[];
  colors?: string[];
  materials?: string[];
  personalizable?: boolean;
  giftPackaging?: boolean;
  maxMinQuantity?: number;
  profile?: 'all' | 'featured' | 'new' | 'kits';
  sort?: 'curated' | 'newest' | 'name';
  /** Prévia de foto: colunas mínimas e sem contagem exata (E-110/E-115). */
  preview?: boolean;
}

/**
 * Mantém a coleção de novidades alinhada ao badge: sinal editorial explícito
 * ou inclusão nos últimos 30 dias, sem aceitar datas futuras.
 */
export function buildNoveltyProfileFilter(now = Date.now()): string {
  const nowIso = new Date(now).toISOString();
  const cutoffIso = new Date(now - productBadgeConfig.noveltyWindowDays * 86_400_000).toISOString();
  // O parâmetro `or` do PostgREST já abre a expressão lógica: ele espera
  // `or=(condição,condição)`. Incluir `or(...)` criava `or=or(...)` inválido.
  return `(is_new.eq.true,and(created_at.gte.${cutoffIso},created_at.lte.${nowIso}))`;
}

export interface CatalogResult {
  products: CatalogProduct[];
  total: number;
  page: number;
  pageSize: number;
}

function textOrNull(value: unknown): string | null {
  const text = typeof value === "string" ? value.trim() : "";
  return text ? text : null;
}

function safeNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function stringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

function normalizeImages(row: ProductRow): string[] {
  const images = stringArray(row.images);
  const candidates = [row.primary_image_url, row.primary_image_fallback_url, ...images];
  return [...new Set(candidates.filter((url): url is string => Boolean(url?.trim())))];
}

function normalizeColors(value: unknown): ProductColor[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw) => {
    if (!raw || typeof raw !== 'object') return [];
    const item = raw as Record<string, unknown>;
    const name = typeof item.color_name === 'string' ? item.color_name.trim() : '';
    if (!name) return [];
    // O contrato público só publica nome, cor e imagem do swatch: variant_id é coluna
    // proibida (scripts/check-catalog-public-contract.mjs) e nunca é lido daqui.
    return [
      {
        name,
        hex: typeof item.color_hex === 'string' ? item.color_hex : '#d7d7d2',
        imageUrl: typeof item.image_url === 'string' ? item.image_url : undefined,
      },
    ];
  });
}

function dimensionValue(rowValue: unknown, json: Record<string, unknown>, key: string): number | undefined {
  const value = safeNumber(rowValue, Number.NaN);
  if (Number.isFinite(value) && value > 0) return value;
  const nested = safeNumber(json[key], Number.NaN);
  return Number.isFinite(nested) && nested > 0 ? nested : undefined;
}

export function mapProductRow(row: ProductRow): CatalogProduct | null {
  if (!row.id || !row.name || !row.sku) return null;
  const images = normalizeImages(row);
  const dimensions = row.dimensions && typeof row.dimensions === 'object'
    ? (row.dimensions as Record<string, unknown>)
    : {};
  const shortDescription = cleanSupplierText(row.ai_summary) || cleanSupplierText(row.short_description);

  return {
    id: row.id,
    name: row.name.trim(),
    sku: row.sku.trim(),
    slug: row.slug?.trim() || row.id,
    description:
      cleanSupplierText(row.ai_description) || cleanSupplierText(row.description) || shortDescription ||
      'Um brinde pensado para valorizar a presença da sua marca.',
    shortDescription,
    imageUrl: images[0] || '/images/product-placeholder.svg',
    images: images.length ? images : ['/images/product-placeholder.svg'],
    categoryId: row.category_id,
    mainCategoryId: row.main_category_id,
    brand: row.brand,
    minQuantity: Math.max(1, safeNumber(row.min_quantity, 1)),
    isNew: Boolean(row.is_new) || isWithinNoveltyWindow(row.created_at),
    isFeatured: Boolean(row.is_featured),
    isBestseller: Boolean(row.is_bestseller),
    isKit: Boolean(row.is_kit),
    allowsPersonalization: Boolean(row.allows_personalization),
    hasCommercialPackaging: Boolean(row.has_commercial_packaging),
    engravingType: textOrNull(row.engraving_type),
    engravingDescription: textOrNull(row.engraving_description),
    packagingInfo: textOrNull(row.description_packaging_info),
    leadTimeDays: safeNumber(row.lead_time_days, 0) > 0 ? safeNumber(row.lead_time_days) : null,
    colors: normalizeColors(row.color_swatches),
    materials: stringArray(row.materials),
    dimensions: {
      widthCm: dimensionValue(row.width_cm, dimensions, 'width_cm'),
      heightCm: dimensionValue(row.height_cm, dimensions, 'height_cm'),
      lengthCm: dimensionValue(row.length_cm, dimensions, 'length_cm'),
      capacityMl: dimensionValue(row.capacity_ml, dimensions, 'capacity_ml'),
      weightG: dimensionValue(row.weight_g, dimensions, 'weight_g'),
    },
  };
}

export function sanitizeSearch(input: string): string {
  return input
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

export function parseContentRange(value: string | null, fallback: number): number {
  if (!value) return fallback;
  const total = Number(value.split('/')[1]);
  return Number.isFinite(total) ? total : fallback;
}

const RETRYABLE_HTTP_STATUS = new Set([429, 500, 502, 503, 504]);
export const CATALOG_REQUEST_TIMEOUT_MS = 12_000;

function waitForRetry(signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      globalThis.clearTimeout(timeout);
      reject(signal?.reason ?? new DOMException('Consulta interrompida.', 'AbortError'));
    };
    const timeout = globalThis.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, 180);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function fetchRestResponse(url: string, signal?: AbortSignal): Promise<Response> {
  // E-115: a contagem exata é a parte mais cara da consulta e só a listagem
  // paginada (a única que envia offset) usa o total. Ficha, busca por IDs,
  // categorias e prévias de foto saem sem o cabeçalho.
  const withTotal = new URL(url).searchParams.has('offset');
  const headers: Record<string, string> = {
    apikey: API_KEY,
    Authorization: `Bearer ${API_KEY}`,
    Accept: 'application/json',
  };
  if (withTotal) headers.Prefer = 'count=exact';
  const options: RequestInit = { signal, headers };

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(url, options);
      if (response.ok || !RETRYABLE_HTTP_STATUS.has(response.status) || attempt === 1) return response;
      void response.body?.cancel();
    } catch (error) {
      if (signal?.aborted || attempt === 1) throw error;
    }
    await waitForRetry(signal);
  }
  throw new Error('Não foi possível consultar o catálogo.');
}

async function rest<T>(resource: string, params: URLSearchParams, signal?: AbortSignal): Promise<{ data: T; total: number }> {
  const controller = new AbortController();
  const requestSignal = signal ? anyAbortSignal([signal, controller.signal]) : controller.signal;
  const timeout = globalThis.setTimeout(() => controller.abort(new DOMException('Catálogo demorou além do esperado.', 'TimeoutError')), CATALOG_REQUEST_TIMEOUT_MS);
  try {
    const response = await fetchRestResponse(`${API_URL}/${resource}?${params.toString()}`, requestSignal);
    if (!response.ok) {
      const detail = await response.json().catch(() => null) as { message?: string } | null;
      if (controller.signal.aborted && !signal?.aborted) throw new Error('O catálogo demorou além do esperado. Tente novamente.');
      // E-185: a mensagem do banco (nome de coluna, sintaxe) não chega à tela; fica só na causa.
      const error = new Error(`Não foi possível carregar o catálogo (${response.status}).`, { cause: detail });
      const rangeTotal = Number(response.headers.get('content-range')?.split('/')[1]);
      Object.assign(error, { status: response.status, total: Number.isFinite(rangeTotal) ? rangeTotal : undefined });
      throw error;
    }
    const data = await response.json() as T;
    return { data, total: parseContentRange(response.headers.get('content-range'), Array.isArray(data) ? data.length : 0) };
  } catch (error) {
    if (controller.signal.aborted && !signal?.aborted) throw new Error('O catálogo demorou além do esperado. Tente novamente.', { cause: error });
    throw error;
  } finally {
    globalThis.clearTimeout(timeout);
  }
}

async function productRest<T>(params: URLSearchParams, signal?: AbortSignal): Promise<{ data: T; total: number }> {
  try {
    return await rest<T>(activeProductResource, params, signal);
  } catch (error) {
    // Compatibilidade temporária: a nova view é preferida automaticamente assim que a
    // migração for aprovada. Até lá, só um 404 permite recuar para o contrato legado.
    if (
      activeProductResource !== LEGACY_PRODUCT_RESOURCE &&
      error instanceof Error &&
      (error as Error & { status?: number }).status === 404
    ) {
      activeProductResource = LEGACY_PRODUCT_RESOURCE;
      return rest<T>(activeProductResource, params, signal);
    }
    throw error;
  }
}

function safeCatalogId(value: string): string {
  return isCatalogCategoryId(value) ? value : '';
}

function jsonContains(column: 'colors' | 'materials', value: string): string {
  const json = JSON.stringify([value]);
  const quoted = json.replaceAll('\\', '\\\\').replaceAll('"', '\\"');
  return `${column}.cs."${quoted}"`;
}

export function buildCatalogParams(query: CatalogQuery = {}): URLSearchParams {
  const pageSize = Math.min(48, Math.max(1, query.pageSize ?? 24));
  const page = parseCatalogPage(query.page);
  const params = new URLSearchParams({
    select: query.preview ? PREVIEW_PRODUCT_FIELDS : PRODUCT_FIELDS,
    is_active: 'eq.true',
    limit: String(pageSize),
  });
  // Sem offset a consulta não pede contagem (fetchRestResponse): prévia é sempre a primeira página.
  if (!query.preview) params.set('offset', String((page - 1) * pageSize));
  const andGroups: string[] = [];
  const search = sanitizeSearch(query.search ?? '');
  const exactSku = normalizeSku(query.exactSku ?? '');
  const categoryIds = [...new Set([...(query.categoryIds ?? []), ...(query.categoryId ? [query.categoryId] : [])]
    .map(safeCatalogId)
    .filter(Boolean))]
    .slice(0, 500);
  if (exactSku) {
    // Fallback do NOVO-CA-22: busca por igualdade exata do código de produto.
    // O `ilike.*term*` da busca textual não casa um SKU com prefixo (ex.:
    // "PB-100") ou pontuado ("P@02040"). Aqui o produto aparece mesmo sem o
    // texto corresponder a nome/descrição. Para que o fallback agregue valor
    // sobre o `ilike`, os filtros visíveis (categoria/cor/material) são
    // descartados — o SKU exato deve ser encontrado fora do recorte que
    // causou o estado vazio. Só um grupo é emitido, sem sinonímias.
    andGroups.push(`sku.eq.${exactSku}`);
  } else {
    if (categoryIds.length) {
      const list = categoryIds.join(',');
      // `category_id` é completo no contrato público; `main_category_id` da origem não é.
      andGroups.push(`category_id.in.(${list})`);
    }
    buildCatalogSearchGroups(search).forEach((alternatives) => {
      const fields = alternatives.flatMap((term) => {
        const pattern = accentInsensitivePattern(term);
        return [
          `name.imatch.${pattern}`,
          `sku.ilike.*${term}*`,
          `short_description.imatch.${pattern}`,
          `ai_title.imatch.${pattern}`,
        ];
      });
      andGroups.push(`or(${fields.join(',')})`);
    });
  }

  const colorValues = resolveColorValues(exactSku ? [] : query.colors ?? []);
  if (colorValues.length) {
    andGroups.push(`or(${colorValues.map((value) => jsonContains('colors', value)).join(',')})`);
  }

  const materialValues = resolveMaterialValues(exactSku ? [] : query.materials ?? []);
  if (materialValues.length) {
    andGroups.push(`or(${materialValues.map((value) => jsonContains('materials', value)).join(',')})`);
  }

  const maxMinQuantity = Math.trunc(query.maxMinQuantity ?? 0);
  if (maxMinQuantity > 0 && maxMinQuantity <= 999_999) {
    andGroups.push(`or(min_quantity.lte.${maxMinQuantity},min_quantity.is.null)`);
  }

  if (andGroups.length) params.set('and', `(${andGroups.join(',')})`);
  if (query.personalizable) params.set('allows_personalization', 'eq.true');
  if (query.giftPackaging) params.set('has_commercial_packaging', 'eq.true');
  if (query.profile === 'featured') params.set('is_featured', 'eq.true');
  if (query.profile === 'new') params.set('or', buildNoveltyProfileFilter());
  if (query.profile === 'kits') params.set('is_kit', 'eq.true');

  const sort = query.sort ?? 'curated';
  params.set(
    'order',
    sort === 'newest'
      ? 'created_at.desc.nullslast,name.asc,id.asc'
      : sort === 'name'
        ? 'name.asc,id.asc'
        : 'is_featured.desc.nullslast,is_bestseller.desc.nullslast,name.asc,id.asc',
  );
  return params;
}

export async function fetchCatalog(query: CatalogQuery = {}, signal?: AbortSignal): Promise<CatalogResult> {
  const pageSize = Math.min(48, Math.max(1, query.pageSize ?? 24));
  const page = parseCatalogPage(query.page);
  let result: { data: ProductRow[]; total: number };
  let resolvedPage = page;
  try {
    result = await productRest<ProductRow[]>(buildCatalogParams(query), signal);
  } catch (error) {
    const catalogError = error as Error & { status?: number; total?: number };
    if (catalogError.status !== 416) throw error;
    resolvedPage = Math.max(1, Math.ceil((catalogError.total ?? 0) / pageSize));
    result = await productRest<ProductRow[]>(buildCatalogParams({ ...query, page: resolvedPage }), signal);
  }
  return {
    products: result.data.map(mapProductRow).filter((item): item is CatalogProduct => item !== null),
    total: result.total,
    page: resolvedPage,
    pageSize,
  };
}

export async function fetchProduct(identifier: string, signal?: AbortSignal): Promise<CatalogProduct | null> {
  const value = identifier.trim();
  const params = new URLSearchParams({ select: PRODUCT_FIELDS, is_active: 'eq.true', limit: '1' });
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
  const isSlug = /^[a-z0-9](?:[a-z0-9-]{0,198}[a-z0-9])?$/i.test(value);
  if (!isUuid && !isSlug) return null;
  params.set(isUuid ? 'id' : 'slug', `eq.${value}`);
  const result = await productRest<ProductRow[]>(params, signal);
  return result.data[0] ? mapProductRow(result.data[0]) : null;
}

/** Revalida uma pequena lista de referências salvas localmente sem consultar estoque. */
export async function fetchProductsByIds(ids: string[], signal?: AbortSignal, maxItems = 3): Promise<CatalogProduct[]> {
  // A comparação é enxuta, mas uma seleção compartilhada autorizada pode ter
  // cinquenta referências. Nunca corte itens silenciosamente neste helper.
  const safeLimit = Math.max(1, Math.min(50, Math.trunc(maxItems) || 3));
  const safeIds = [...new Set(ids.filter((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)))].slice(0, safeLimit);
  if (!safeIds.length) return [];
  const params = new URLSearchParams({ select: PRODUCT_FIELDS, is_active: 'eq.true', id: `in.(${safeIds.join(',')})`, limit: String(safeIds.length) });
  const result = await productRest<ProductRow[]>(params, signal);
  return result.data.map(mapProductRow).filter((item): item is CatalogProduct => item !== null);
}

type CategoryRow = { id: string; name: string; parent_id: string | null };

function mapCategories(rows: CategoryRow[]): Category[] {
  return rows
    .filter((category) => category.name !== 'Outros' && !category.name.startsWith('Brindes |'))
    .map((category) => ({ id: category.id, name: category.name, parentId: category.parent_id }));
}

// E-114: cabeçalho, home, catálogo e ficha pediam a mesma tabela a cada montagem.
// A promessa fica no módulo (uma consulta de cada tipo por sessão) e a lista de
// pais sai da lista completa quando ela já foi pedida. A lista completa (~54 KB)
// não substitui a de pais (~3 KB) nas rotas que só precisam dos pais.
let allCategoriesRequest: Promise<Category[]> | null = null;
let rootCategoriesRequest: Promise<Category[]> | null = null;

function cachedCategories(params: URLSearchParams, forget: () => void): Promise<Category[]> {
  // Sem o signal de quem chamou: a consulta é compartilhada e não pode ser
  // cancelada por um componente que desmontou. Falha não fica guardada.
  return rest<CategoryRow[]>('categories', params).then((result) => mapCategories(result.data), (error: unknown) => {
    forget();
    throw error;
  });
}

function abortable<T>(request: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return request;
  if (signal.aborted) return Promise.reject(signal.reason);
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(signal.reason);
    signal.addEventListener('abort', onAbort, { once: true });
    request.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort));
  });
}

export async function fetchCategories(signal?: AbortSignal): Promise<Category[]> {
  if (allCategoriesRequest) {
    const all = await abortable(allCategoriesRequest, signal);
    return all.filter((category) => category.parentId === null);
  }
  rootCategoriesRequest ??= cachedCategories(new URLSearchParams({
    select: 'id,name,parent_id',
    is_active: 'eq.true',
    parent_id: 'is.null',
    order: 'name.asc',
    limit: '100',
  }), () => { rootCategoriesRequest = null; });
  return abortable(rootCategoriesRequest, signal);
}

export async function fetchAllCategories(signal?: AbortSignal): Promise<Category[]> {
  allCategoriesRequest ??= cachedCategories(new URLSearchParams({
    select: 'id,name,parent_id',
    is_active: 'eq.true',
    order: 'name.asc',
    limit: '1000',
  }), () => { allCategoriesRequest = null; });
  return abortable(allCategoriesRequest, signal);
}

/** Só para testes: esquece as categorias guardadas no módulo. */
export function resetCategoryCache(): void {
  allCategoriesRequest = null;
  rootCategoriesRequest = null;
}

export function defaultQuoteQuantity(product: Pick<CatalogProduct, 'minQuantity'>): number {
  return Math.max(product.minQuantity, 100);
}
