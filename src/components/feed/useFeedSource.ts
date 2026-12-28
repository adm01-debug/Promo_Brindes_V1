import { useMemo } from 'react';
import { useCustomerAuth } from '../../context/customerAuth';
import { useQuoteCart } from '../../context/quoteCart';
import { rankCatalogProducts } from '../../lib/catalogRanking';
import { useAllCategories, useCatalog } from '../../lib/hooks';
import { ideaLandings } from '../../lib/ideaLandings';
import { kitTemplateIdForBrief, kitTemplates, type KitTemplate } from '../../lib/kitBuilder';
import { CAMPAIGN_FIRST_QUESTION, type CampaignSelection } from '../../lib/campaignPresets';
import { feedDeadline } from '../../lib/feedDeadline';
import { CURADOS_SKUS, orderByCurados } from '../../lib/feedCurados';
import { ideaFeedItem, kitFeedItem } from '../../lib/feedEditorial';
import { featureFlagEnabled, isRoutePublished } from '../../lib/featureFlags';
import { noveltyFeedItem } from '../../lib/novelties';
import { activeTrends, TREND_CARDS } from '../../lib/trends';
import type { CampaignAudience, CampaignBrief } from '../../types';
import type { FeedItem } from './feedItems';

const FEED_PAGE_SIZE = 24;

/** Z-055/G15: título e resumo do último item; a lista de saídas é fixa aqui. */
const CLOSING_ITEM = {
  title: 'Você chegou ao fim do feed',
  summary: 'A gente não repete brinde para fingir que a lista não acaba. Quer ajuda para fechar? Escolha o próximo passo.',
  links: [
    { label: 'Como funciona a Promo', href: '/sobre' },
    { label: 'Falar com o time', href: '/contato' },
    { label: 'Catálogo inteiro', href: '/catalogo' },
  ] as Array<{ label: string; href: string; icon?: 'selecao' }>,
};
/**
 * Z-058/CA016 + Z-102: a primeira pergunta do feed é a mesma do quiz, com as
 * opções de público compartilhadas em `CAMPAIGN_FIRST_QUESTION`; "pular" segue
 * visível e nenhuma resposta bloqueia o feed.
 */
const FEED_AUDIENCE_LABELS: Partial<Record<CampaignAudience, string>> = {
  colaboradores: 'Time',
  'publico-evento': 'Evento',
};
const QUESTION_ITEM = {
  question: CAMPAIGN_FIRST_QUESTION.title,
  options: CAMPAIGN_FIRST_QUESTION.options.map((option) => ({
    id: option.value,
    label: FEED_AUDIENCE_LABELS[option.value] ?? option.label,
    audience: option.value,
  })),
  skipHref: '/catalogo',
};
/** Z-052: o feed não é só produto — ideia e kit entram no meio da lista. */
const EDITORIAL_IDEA = ideaLandings[0];
const EDITORIAL_KIT = kitTemplates[1] ?? kitTemplates[0];
/**
 * Z-180: o item de kit do feed usa o modelo mais proximo do briefing da
 * campanha ? o mesmo mapa que a tela do kit usa para pre-selecionar o modelo
 * (Z-091). Sem briefing, ou com um briefing que nao aponta modelo, fica o
 * modelo editorial de sempre: o feed nunca fica sem o item.
 */
function feedKitTemplate(campaign?: CampaignBrief): KitTemplate {
  const id = kitTemplateIdForBrief(campaign);
  return kitTemplates.find((template) => template.id === id) ?? EDITORIAL_KIT!;
}
// Z-283: o cartão de tendência ativo alimenta o item `tendencia` do feed — o
// renderizador já existia (Z-052) e não tinha produtor. A página `/tendencias`
// é o destino, porque o cartão não tem rota própria.
const EDITORIAL_TREND = activeTrends(TREND_CARDS)[0];

export interface FeedSource {
  items: FeedItem[];
  loading: boolean;
  error: string | null;
  retry: () => void;
}

/**
 * Z-051/Z-052/Z-066: a fonte do feed. Curadoria primeiro, depois os destaques do
 * catálogo e, se ainda estiver vazio, o catálogo inteiro — o feed nunca fica em
 * branco por falta de conteúdo editorial. A curadoria é buscada por SKU, então
 * o produto escrito à mão aparece mesmo fora dos destaques da página.
 */
export function useFeedSource(): FeedSource {
  const auth = useCustomerAuth();
  const cart = useQuoteCart();
  const campaign = cart.campaign;
  const categories = useAllCategories();
  // Mesmo catálogo da home: 24 destaques, imagem obrigatória.
  const featured = useCatalog({ profile: 'featured', page: 1, pageSize: FEED_PAGE_SIZE });
  const featuredEmpty = !featured.loading && !featured.error && featured.data.products.length === 0;
  const all = useCatalog({ profile: 'all', page: 1, pageSize: FEED_PAGE_SIZE }, 0, featuredEmpty);
  // Z-066: lista escrita à mão em `content/curados.json`; vazia, a consulta nem sai.
  const curated = useCatalog({ profile: 'all', page: 1, pageSize: 48, skus: CURADOS_SKUS }, 0, CURADOS_SKUS.length > 0);

  const catalog = featuredEmpty || featured.error ? all : featured;
  const loading = categories.loading || (catalog.loading && catalog.data.products.length === 0);

  const items = useMemo<FeedItem[]>(() => {
    const categoryById = new Map(categories.data.map((category) => [category.id, category.name]));
    const withImage = [...curated.data.products, ...catalog.data.products].filter((product) => Boolean(product.imageUrl));
    const seen = new Set<string>();
    const published = withImage.filter((product) => {
      if (seen.has(product.id)) return false;
      seen.add(product.id);
      return true;
    });
    // Z-058: a resposta reordena o feed sem recarregar — o ranking já publicado
    // (catalogRanking) reorganiza, sem inventar dado nem filtrar produto.
    const selection: CampaignSelection | undefined = campaign
      ? { audience: campaign.audience, moment: campaign.moment, scale: campaign.scale, mood: campaign.mood }
      : undefined;
    const ranked = campaign ? rankCatalogProducts(published, { campaign: selection }) : published;
    // Z-066: curados primeiro, na ordem escrita; o resto do feed segue como veio.
    const products = orderByCurados(ranked);
    const feedItems: FeedItem[] = products.map((product) => ({
      kind: 'produto',
      id: `produto-${product.id}`,
      product,
      categoryName: product.mainCategoryId ? categoryById.get(product.mainCategoryId) : undefined,
    }));
    // Z-058: a pergunta só existe enquanto a pessoa não respondeu; responder
    // troca o item pelo feed já reordenado, sem recarregar a rota.
    if (!campaign?.audience) {
      const quizHref = isRoutePublished('/quiz') ? '/quiz' : undefined;
      feedItems.unshift({ kind: 'pergunta', id: 'pergunta-campanha', ...QUESTION_ITEM, quizHref });
    }
    // Z-056/Q03: com a próxima data comemorativa a menos de 60 dias, o prazo
    // entra depois dos primeiros brindes — avisa antes de a pessoa se apegar a
    // um item, sem ocupar o segundo lugar (onde a casca do feed ancora as ações).
    const deadline = feedDeadline();
    if (deadline) {
      feedItems.splice(Math.min(4, feedItems.length), 0, { kind: 'prazo', id: `prazo-${deadline.occasionDay}`, ...deadline });
    }
    // B21: quem já entrou não recebe o convite de conta no meio do feed.
    if (!auth.user) feedItems.splice(Math.min(2, feedItems.length), 0, { kind: 'conta', id: 'conta-convite' });
    // Z-052: ideia e kit quebram a sequência de produtos. Sem produto carregado
    // o feed fica só com o que existe — item editorial sozinho não é tela.
    if (feedItems.length > 6 && EDITORIAL_IDEA) {
      feedItems.splice(6, 0, ideaFeedItem(EDITORIAL_IDEA, products));
    }
    if (feedItems.length > 13) {
      feedItems.splice(13, 0, kitFeedItem(feedKitTemplate(campaign)));
    }
    // Z-287: "chegou esta semana" entra perto do topo, depois do convite de
    // conta e do prazo, com ate seis pecas novas; sem novidade o bloco some.
    const novidade = noveltyFeedItem(products);
    if (novidade) feedItems.splice(Math.min(5, feedItems.length), 0, novidade);
    // Z-283: a tendência entra depois da ideia e do kit, antes do miolo longo.
    if (featureFlagEnabled('trendsFeed') && feedItems.length > 10 && EDITORIAL_TREND) {
      feedItems.splice(10, 0, {
        kind: 'tendencia',
        id: `tendencia-${EDITORIAL_TREND.card.id}`,
        title: EDITORIAL_TREND.card.titulo,
        summary: EDITORIAL_TREND.card.oQueEstaAcontecendo ?? EDITORIAL_TREND.card.porQueImportaParaUmaCampanha ?? '',
        href: '/tendencias',
      });
    }
    // Z-055/G15: o feed termina com uma saída declarada, nunca com repetição.
    // Z-065: no fim do feed a saída inclui a seleção da pessoa quando ela
    // já guardou algo — o fecho ajuda a fechar, não só a navegar.
    const closingLinks = cart.itemCount > 0
      ? [
          { label: `Ver minha seleção (${cart.itemCount})`, href: '/orcamento', icon: 'selecao' as const },
          { label: 'Quero ajuda para fechar', href: '/contato' },
          ...CLOSING_ITEM.links.slice(0, 1),
        ]
      : CLOSING_ITEM.links;
    feedItems.push({ kind: 'fecho', id: 'fecho-feed', ...CLOSING_ITEM, links: closingLinks });
    return feedItems;
  }, [auth.user, campaign, cart.itemCount, catalog.data.products, curated.data.products, categories.data]);

  const retry = () => {
    // `useCatalog` não expõe refetch; a Home também recarrega pela remontagem do
    // item, então aqui a nova tentativa recarrega a rota inteira.
    if (typeof window !== 'undefined') window.location.reload();
  };

  // Z-079: `catalog` cai para `all`, que só carrega quando `featured` vem vazio —
  // entao a falha de `featured` precisa aparecer mesmo com `all` parado.
  return { items, loading, error: featured.error ?? catalog.error ?? categories.error, retry };
}