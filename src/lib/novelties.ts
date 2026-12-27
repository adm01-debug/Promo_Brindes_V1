import type { CatalogProduct } from '../types';
import type { FeedNoveltyItem } from '../components/feed/feedItems';

/** Z-287: a janela do bloco "chegou esta semana" e a da semana, nao a dos 30
 * dias da badge (que segue a janela canonica do Promo Gifts). */
export const WEEK_NOVELTY_DAYS = 7;
/** Z-287: o bloco mostra ate seis pecas; o resto fica no catalogo. */
export const NOVELTY_FEED_LIMIT = 6;
const MS_PER_DAY = 86_400_000;

function timestampOf(product: CatalogProduct): number | null {
  if (!product.createdAt) return null;
  const timestamp = Date.parse(product.createdAt);
  return Number.isNaN(timestamp) ? null : timestamp;
}

/**
 * Z-287: as pecas que entraram no catalogo nos ultimos sete dias, da mais nova
 * para a mais antiga. So entra o que tem foto: item de novidade sem imagem nao
 * vende nada e o feed ja carrega a foto do proprio catalogo.
 */
export function recentNovelties(
  products: CatalogProduct[],
  now = Date.now(),
  limit = NOVELTY_FEED_LIMIT,
): CatalogProduct[] {
  const horizon = now - WEEK_NOVELTY_DAYS * MS_PER_DAY;
  return products
    .map((product, index) => ({ product, index, timestamp: timestampOf(product) }))
    .filter((entry): entry is { product: CatalogProduct; index: number; timestamp: number } => (
      entry.timestamp !== null
      && entry.timestamp >= horizon
      && entry.timestamp <= now
      && Boolean(entry.product.imageUrl)
    ))
    .sort((left, right) => right.timestamp - left.timestamp || left.index - right.index)
    .slice(0, Math.max(0, limit))
    .map((entry) => entry.product);
}

/**
 * Z-287/K07: sem novidade na semana o bloco some; nunca um cartao dizendo que
 * nao ha novidade. O item usa o mesmo contrato do feed (Z-052).
 */
export function noveltyFeedItem(products: CatalogProduct[], now = Date.now()): FeedNoveltyItem | null {
  const fresh = recentNovelties(products, now);
  if (fresh.length === 0) return null;
  return {
    kind: 'novidade',
    id: 'novidade-semana',
    title: 'Chegou esta semana',
    summary: fresh.length === 1
      ? 'Uma peça nova entrou no catálogo nos últimos sete dias.'
      : `${fresh.length} peças novas entraram no catálogo nos últimos sete dias.`,
    products: fresh,
    href: '/catalogo?perfil=novos&origem=novidades',
    catalogHref: '/catalogo',
  };
}
