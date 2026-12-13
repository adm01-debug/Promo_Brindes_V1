import { useMemo } from 'react';
import { useCustomerAuth } from '../../context/customerAuth';
import { useAllCategories, useCatalog } from '../../lib/hooks';
import { ideaLandings } from '../../lib/ideaLandings';
import { kitTemplates } from '../../lib/kitBuilder';
import type { FeedItem } from './feedItems';

const FEED_PAGE_SIZE = 24;
/** Z-055/G15: título e resumo do último item; a lista de saídas é fixa aqui. */
const CLOSING_ITEM = {
  title: 'Você chegou ao fim do feed',
  summary: 'A gente não repete brinde para fingir que a lista não acaba. Escolha o próximo passo: ver como trabalhamos, falar com nosso time ou abrir o catálogo inteiro.',
  links: [
    { label: 'Como funciona a Promo', href: '/sobre' },
    { label: 'Falar com o time', href: '/contato' },
    { label: 'Catálogo inteiro', href: '/catalogo' },
  ],
};
/** Z-052: o feed não é só produto — ideia e kit entram no meio da lista. */
const EDITORIAL_IDEA = ideaLandings[0];
const EDITORIAL_KIT = kitTemplates[1] ?? kitTemplates[0];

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
    // Z-052: ideia e kit quebram a sequência de produtos. Sem produto carregado
    // o feed fica só com o que existe — item editorial sozinho não é tela.
    if (feedItems.length > 6 && EDITORIAL_IDEA) {
      feedItems.splice(6, 0, {
        kind: 'ideia',
        id: `ideia-${EDITORIAL_IDEA.id}`,
        title: EDITORIAL_IDEA.title,
        summary: EDITORIAL_IDEA.description,
        href: `/ideias/${EDITORIAL_IDEA.id}`,
      });
    }
    if (feedItems.length > 13 && EDITORIAL_KIT) {
      feedItems.splice(13, 0, {
        kind: 'kit',
        id: `kit-${EDITORIAL_KIT.id}`,
        name: EDITORIAL_KIT.name,
        description: EDITORIAL_KIT.description,
        itemCount: EDITORIAL_KIT.slots.length,
        href: '/montar-kit',
      });
    }
    // Z-055/G15: o feed termina com uma saída declarada, nunca com repetição.
    feedItems.push({ kind: 'fecho', id: 'fecho-feed', ...CLOSING_ITEM });
    return feedItems;
  }, [auth.user, catalog.data.products, categories.data]);

  const retry = () => {
    // `useCatalog` não expõe refetch; a Home também recarrega pela remontagem do
    // item, então aqui a nova tentativa recarrega a rota inteira.
    if (typeof window !== 'undefined') window.location.reload();
  };

  return { items, loading, error: catalog.error ?? categories.error, retry };
}