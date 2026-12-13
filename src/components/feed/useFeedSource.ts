import { useMemo } from 'react';
import { useCustomerAuth } from '../../context/customerAuth';
import { useAllCategories, useCatalog } from '../../lib/hooks';
import type { FeedItem } from './feedItems';

const FEED_PAGE_SIZE = 24;

export interface FeedSource {
  items: FeedItem[];
  loading: boolean;
  error: string | null;
  retry: () => void;
}

/**
 * Z-051/Z-052: a fonte do feed. Curadoria primeiro, depois os destaques do
 * catálogo e, se ainda estiver vazio, o catálogo inteiro — o feed nunca fica em
 * branco por falta de conteúdo editorial (`content/curados.json` está vazio).
 */
export function useFeedSource(): FeedSource {
  const auth = useCustomerAuth();
  const categories = useAllCategories();
  // Mesmo catálogo da home: 24 destaques, imagem obrigatória.
  const featured = useCatalog({ profile: 'featured', page: 1, pageSize: FEED_PAGE_SIZE });
  const featuredEmpty = !featured.loading && !featured.error && featured.data.products.length === 0;
  const all = useCatalog({ profile: 'all', page: 1, pageSize: FEED_PAGE_SIZE }, 0, featuredEmpty);

  const catalog = featuredEmpty || featured.error ? all : featured;
  const loading = categories.loading || (catalog.loading && catalog.data.products.length === 0);

  const items = useMemo<FeedItem[]>(() => {
    const categoryById = new Map(categories.data.map((category) => [category.id, category.name]));
    const products = catalog.data.products.filter((product) => Boolean(product.imageUrl));
    const feedItems: FeedItem[] = products.map((product) => ({
      kind: 'produto',
      id: `produto-${product.id}`,
      product,
      categoryName: product.mainCategoryId ? categoryById.get(product.mainCategoryId) : undefined,
    }));
    // B21: quem já entrou não recebe o convite de conta no meio do feed.
    if (!auth.user) feedItems.splice(Math.min(2, feedItems.length), 0, { kind: 'conta', id: 'conta-convite' });
    return feedItems;
  }, [auth.user, catalog.data.products, categories.data]);

  const retry = () => {
    // `useCatalog` não expõe refetch; a Home também recarrega pela remontagem do
    // item, então aqui a nova tentativa recarrega a rota inteira.
    if (typeof window !== 'undefined') window.location.reload();
  };

  return { items, loading, error: catalog.error ?? categories.error, retry };
}