import { resolveCatalogApiKey } from '../../shared/catalogAccess.js';
import { RequestValidationError, type NormalizedQuotePayload } from './contracts.js';

const CANONICAL_CATALOG_URL = 'https://doufsxqlfjyuvxuezpln.supabase.co';
export const REQUEST_TIMEOUT_MS = 5_000;

interface CatalogRow {
  id?: string;
  slug?: string;
  name: string;
  sku?: string;
  min_quantity?: number | null;
  color_swatches?: unknown;
  primary_image_url?: string | null;
  primary_image_fallback_url?: string | null;
  set_image_url?: string | null;
  og_image_url?: string | null;
}

interface CatalogVariant {
  name: string;
  hex?: string;
  imageUrl?: string;
}

function catalogMinimum(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
    ? Math.min(value, 999_999)
    : 1;
}

function catalogVariants(value: unknown): CatalogVariant[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw) => {
    if (!raw || typeof raw !== 'object') return [];
    const variant = raw as Record<string, unknown>;
    // O contrato público só publica nome, cor e imagem do swatch; variant_id é coluna
    // proibida (scripts/check-catalog-public-contract.mjs) e nunca é lido daqui.
    const name = typeof variant.color_name === 'string' && variant.color_name.trim()
      ? variant.color_name.trim()
      : undefined;
    // Sem nome não há como conciliar o swatch.
    if (!name) return [];
    return [{
      name,
      ...(typeof variant.color_hex === 'string' && variant.color_hex.trim() ? { hex: variant.color_hex.trim() } : {}),
      ...(typeof variant.image_url === 'string' && variant.image_url.trim() ? { imageUrl: variant.image_url.trim() } : {}),
    }];
  });
}

function normalizedColorName(value: string): string {
  return value.trim().normalize('NFC').toLocaleLowerCase('pt-BR');
}

function canonicalImage(row: CatalogRow): string {
  return [row.primary_image_url, row.primary_image_fallback_url, row.set_image_url, row.og_image_url]
    .find((candidate): candidate is string => typeof candidate === 'string' && (candidate.startsWith('/') || /^https:\/\//i.test(candidate))) || '';
}

function catalogKey(): string {
  // E-169: ordem unica em shared/catalogAccess.ts — a mesma das outras camadas.
  const key = resolveCatalogApiKey(process.env as Record<string, string | undefined>);
  if (!key || key.startsWith('sb_secret_')) {
    throw new RequestValidationError('A validação do catálogo está indisponível. Tente novamente em alguns instantes.', 503, 'catalog_validation_unavailable');
  }
  return key;
}

export async function reconcileQuoteItems(payload: NormalizedQuotePayload, externalSignal?: AbortSignal): Promise<NormalizedQuotePayload> {
  const ids = Array.from(new Set(payload.items.map((item) => item.productId)));
  const key = catalogKey();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const signal = externalSignal ? AbortSignal.any([controller.signal, externalSignal]) : controller.signal;
  try {
    const url = new URL(`${CANONICAL_CATALOG_URL}/rest/v1/v_site_products_public`);
    url.searchParams.set('select', 'id,slug,name,sku,min_quantity,primary_image_url,primary_image_fallback_url,set_image_url,og_image_url,color_swatches');
    url.searchParams.set('id', `in.(${ids.join(',')})`);
    const response = await fetch(url, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal,
    });
    if (!response.ok) {
      throw new RequestValidationError('Não foi possível validar os produtos agora. Tente novamente em alguns instantes.', 503, 'catalog_validation_unavailable');
    }
    const rows = await response.json().catch(() => null) as CatalogRow[] | null;
    if (!Array.isArray(rows)) {
      throw new RequestValidationError('Não foi possível validar os produtos agora. Tente novamente em alguns instantes.', 503, 'catalog_validation_unavailable');
    }
    const products = new Map(rows.filter((row) => (
      typeof row.id === 'string' && typeof row.slug === 'string' && typeof row.name === 'string'
        && typeof row.sku === 'string'
    )).map((row) => [row.id!, row]));

    return {
      ...payload,
      items: payload.items.map((item, index) => {
        const product = products.get(item.productId);
        if (!product) {
          throw new RequestValidationError(`O produto ${index + 1} não está mais disponível para briefing. Atualize sua seleção.`, 422, 'catalog_item_unavailable');
        }
        const minimum = catalogMinimum(product.min_quantity);
        if (item.quantity < minimum) {
          throw new RequestValidationError(`A quantidade do produto ${index + 1} está abaixo do mínimo atual.`, 422, 'catalog_minimum_not_met');
        }
        const variants = catalogVariants(product.color_swatches);
        const matchingNames = item.colorName
          ? variants.filter((candidate) => candidate.name && normalizedColorName(candidate.name) === normalizedColorName(item.colorName!))
          : [];
        // O catálogo público não tem ID de variante: um variantId vindo do navegador não
        // tem com o que ser conferido e é recusado. Sem ele, só há reconciliação se o
        // nome for inequívoco; não se escolhe uma variante interna por suposição.
        const variant = item.variantId
          ? undefined
          : matchingNames.length === 1 ? matchingNames[0] : undefined;
        if ((item.variantId || item.colorName) && !variant) {
          throw new RequestValidationError(`A variante do produto ${index + 1} não está mais disponível. Revise a cor escolhida.`, 422, 'catalog_variant_unavailable');
        }
        const variantImage = variant?.imageUrl && (variant.imageUrl.startsWith('/') || /^https:\/\//i.test(variant.imageUrl))
          ? variant.imageUrl
          : undefined;
        return {
          ...item,
          key: variant?.name ? `${product.id!}::cor-${normalizedColorName(variant.name)}` : item.key,
          slug: product.slug!,
          name: product.name!,
          sku: product.sku!,
          minQuantity: minimum,
          imageUrl: variantImage || canonicalImage(product),
          ...(variant?.name ? { colorName: variant.name } : {}),
          ...(variant?.hex ? { colorHex: variant.hex } : {}),
        };
      }),
    };
  } catch (error) {
    if (signal.aborted) {
      throw new RequestValidationError('Não foi possível validar os produtos agora. Tente novamente em alguns instantes.', 503, 'catalog_validation_unavailable');
    }
    // Erros de disponibilidade e de integridade da própria seleção são
    // mensagens de negócio: não os esconda atrás de uma falha genérica.
    if (error instanceof RequestValidationError) throw error;
    throw new RequestValidationError('Não foi possível validar os produtos agora. Tente novamente em alguns instantes.', 503, 'catalog_validation_unavailable');
  } finally {
    clearTimeout(timeout);
  }
}
