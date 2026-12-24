import type { ComponentType } from 'react';
import type { CampaignAudience, CatalogProduct } from '../../types';
import { AccountFeedItem } from './renderers/AccountFeedItem';
import { ClosingFeedItem } from './renderers/ClosingFeedItem';
import { DeadlineFeedItem } from './renderers/DeadlineFeedItem';
import { BehindTheScenesFeedItem } from './renderers/BehindTheScenesFeedItem';
import { IdeaFeedItem } from './renderers/IdeaFeedItem';
import { KitFeedItem } from './renderers/KitFeedItem';
import { ProductFeedItem } from './renderers/ProductFeedItem';
import { QuestionFeedItem } from './renderers/QuestionFeedItem';
import { NoveltyFeedItem } from './renderers/NoveltyFeedItem';
import { TrendFeedItem } from './renderers/TrendFeedItem';

/**
 * Z-052: um só feed para produto, ideia, tendência, kit, pergunta, bastidores e
 * conta. O tipo vive aqui, e não em cada renderizador, porque o registro precisa
 * da união completa para recusar um `kind` desconhecido sem quebrar a lista.
 */
export type FeedItemKind = 'produto' | 'ideia' | 'kit' | 'tendencia' | 'pergunta' | 'bastidores' | 'conta' | 'fecho' | 'prazo' | 'novidade';

export interface FeedQuestionItem {
  kind: 'pergunta';
  id: string;
  question: string;
  /** Respostas de um toque: gravam o público (Z-058) ou levam a um destino resolvido. */
  options: Array<{ id: string; label: string; audience?: CampaignAudience; href?: string }>;
  skipHref: string;
  /** Z-102: leva ao quiz; com o público já respondido aqui, ele abre na pergunta 2. */
  quizHref?: string;
}

export interface FeedProductItem {
  kind: 'produto';
  id: string;
  product: CatalogProduct;
  categoryName?: string;
}

export interface FeedIdeaItem {
  kind: 'ideia';
  id: string;
  title: string;
  summary: string;
  href: string;
  /** Z-059: três produtos da curadoria; opcional porque a ideia abre antes. */
  products?: CatalogProduct[];
  /** Z-059: saída para o catálogo já no contexto da ideia. */
  catalogHref?: string;
}

export interface FeedKitItem {
  kind: 'kit';
  id: string;
  name: string;
  itemCount: number;
  href: string;
  description?: string;
  /** Z-059: o que o modelo pede, na ordem em que a pessoa vai escolher. */
  slotLabels?: string[];
  /** Z-059: saída para o catálogo sem modelo escolhido. */
  catalogHref?: string;
}

/** Z-287: bloco "chegou esta semana" ? ate seis pecas novas do catalogo; o item
 * nao existe quando a semana nao trouxe nada (nunca "sem novidades"). */
export interface FeedNoveltyItem {
  kind: 'novidade';
  id: string;
  title: string;
  summary: string;
  products: CatalogProduct[];
  href: string;
  catalogHref?: string;
}
export interface FeedTrendItem {
  kind: 'tendencia';
  id: string;
  title: string;
  summary: string;
  href: string;
}

/**
 * G09: bastidores é vídeo de processo com uma linha de "como fazemos". Existe no
 * registro desde o início, mesmo sem conteúdo no lote 1, para o lote 2 entrar sem
 * tocar no contrato do feed.
 */
export interface FeedBehindTheScenesItem {
  kind: 'bastidores';
  id: string;
  title: string;
  line: string;
  videoUrl?: string;
  posterUrl?: string;
  href?: string;
}

/** B21: item de conta aparece só para quem ainda não entrou. */
export interface FeedAccountItem {
  kind: 'conta';
  id: string;
}

/**
 * Z-056/Q03: item automático de prazo — "para chegar até <data>, peça até
 * <data limite>". Só existe enquanto a próxima data comemorativa está a menos
 * de 60 dias; some sozinho depois que a data passa.
 */
export interface FeedDeadlineItem {
  kind: 'prazo';
  id: string;
  occasionName: string;
  /** dia/mês da data comemorativa */
  occasionDay: string;
  /** dia/mês da data-limite sugerida */
  deadlineDay: string;
  /** a janela editorial já encurtou: o texto pede decisão agora */
  late: boolean;
  href: string;
}

/**
 * Z-055/G15: o feed termina e diz isso. Três saídas fixas — como a gente
 * trabalha (`/sobre`), falar com o time (`/contato`) e o catálogo inteiro —
 * para quem entrou pelo celular não perder o conteúdo institucional que a home
 * clássica oferecia. Nada de repetir itens para simular feed infinito.
 */
export interface FeedClosingItem {
  kind: 'fecho';
  id: string;
  title: string;
  summary: string;
  /** Z-065: `selecao` marca a saida que abre a selecao ja montada. */
  links: Array<{ label: string; href: string; icon?: 'selecao' }>;
}

export type FeedItem =
  | FeedProductItem
  | FeedIdeaItem
  | FeedKitItem
  | FeedTrendItem
  | FeedQuestionItem
  | FeedBehindTheScenesItem
  | FeedAccountItem
  | FeedClosingItem
  | FeedDeadlineItem
  | FeedNoveltyItem;

export interface FeedRenderContext {
  index: number;
  count: number;
  /** Z-058: a resposta da pergunta grava o público; ausente fora do item pergunta. */
  onAnswer?: (audience: CampaignAudience) => void;
}

export type FeedRenderer = ComponentType<{ item: FeedItem; context: FeedRenderContext }>;

/**
 * Registro por tipo (Z-052). Tipo sem renderizador fica fora do feed — o
 * `useFeedSource` já não o produz — e tipo que foge da união vira erro de
 * cliente, nunca tela branca no meio da lista.
 */
export const FEED_RENDERERS: Record<FeedItemKind, FeedRenderer> = {
  produto: ProductFeedItem,
  ideia: IdeaFeedItem,
  kit: KitFeedItem,
  tendencia: TrendFeedItem,
  pergunta: QuestionFeedItem,
  bastidores: BehindTheScenesFeedItem,
  conta: AccountFeedItem,
  fecho: ClosingFeedItem,
  prazo: DeadlineFeedItem,
  novidade: NoveltyFeedItem,
};

/**
 * O mapa de eventos do funil aceita três tipos (`produto`, `tendencia`,
 * `combinacao`); o feed tem dez. A tradução fica num lugar só para o
 * contrato de `feed_item_view`/`feed_item_save` não divergir do analytics.
 */
const ANALYTICS_TYPE: Record<FeedItemKind, 'produto' | 'tendencia' | 'combinacao'> = {
  produto: 'produto',
  tendencia: 'tendencia',
  ideia: 'tendencia',
  pergunta: 'tendencia',
  bastidores: 'tendencia',
  kit: 'combinacao',
  conta: 'combinacao',
  fecho: 'combinacao',
  prazo: 'tendencia',
  novidade: 'produto',
};

export function feedAnalyticsType(kind: FeedItemKind) {
  return ANALYTICS_TYPE[kind];
}

export function isFeedItemKind(value: unknown): value is FeedItemKind {
  return typeof value === 'string' && value in ANALYTICS_TYPE;
}

/**
 * Busca tolerante ao tipo: um `kind` que foge da união devolve `undefined` em vez
 * de tela branca — quem chama reporta o erro de cliente e segue para o próximo.
 */
export function feedRendererFor(kind: string): FeedRenderer | undefined {
  return isFeedItemKind(kind) ? FEED_RENDERERS[kind] : undefined;
}
