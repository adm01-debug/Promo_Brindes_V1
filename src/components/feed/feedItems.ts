import type { ComponentType } from 'react';
import type { CatalogProduct } from '../../types';
import { AccountFeedItem } from './renderers/AccountFeedItem';
import { ProductFeedItem } from './renderers/ProductFeedItem';

/**
 * Z-052: um só feed para produto, ideia, tendência, kit, pergunta e conta.
 * O tipo vive aqui, e não em cada renderizador, porque o registro precisa da
 * união completa para recusar um `kind` desconhecido sem quebrar a lista.
 */
export type FeedItemKind = 'produto' | 'ideia' | 'kit' | 'tendencia' | 'pergunta' | 'conta';

export interface FeedQuestionItem {
  kind: 'pergunta';
  id: string;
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
  products: CatalogProduct[];
}

export interface FeedKitItem {
  kind: 'kit';
  id: string;
  name: string;
  itemCount: number;
  href: string;
}

export interface FeedTrendItem {
  kind: 'tendencia';
  id: string;
  title: string;
  summary: string;
  href: string;
}

/** B21: item de conta aparece só para quem ainda não entrou. */
export interface FeedAccountItem {
  kind: 'conta';
  id: string;
}

export type FeedItem =
  | FeedProductItem
  | FeedIdeaItem
  | FeedKitItem
  | FeedTrendItem
  | FeedQuestionItem
  | FeedAccountItem;

export interface FeedRenderContext {
  index: number;
  count: number;
}

export type FeedRenderer = ComponentType<{ item: FeedItem; context: FeedRenderContext }>;

/**
 * Registro por tipo (Z-052). Tipo sem renderizador fica fora do feed — o
 * `useFeedSource` já não o produz — e tipo que foge da união vira erro de
 * cliente, nunca tela branca no meio da lista.
 */
export const FEED_RENDERERS: Partial<Record<FeedItemKind, FeedRenderer>> = {
  produto: ProductFeedItem,
  conta: AccountFeedItem,
};

/**
 * O mapa de eventos do funil aceita três tipos (`produto`, `tendencia`,
 * `combinacao`); o feed tem seis. A tradução fica num lugar só para o
 * contrato de `feed_item_view`/`feed_item_save` não divergir do analytics.
 */
const ANALYTICS_TYPE: Record<FeedItemKind, 'produto' | 'tendencia' | 'combinacao'> = {
  produto: 'produto',
  tendencia: 'tendencia',
  ideia: 'tendencia',
  pergunta: 'tendencia',
  kit: 'combinacao',
  conta: 'combinacao',
};

export function feedAnalyticsType(kind: FeedItemKind) {
  return ANALYTICS_TYPE[kind];
}

export function isFeedItemKind(value: unknown): value is FeedItemKind {
  return typeof value === 'string' && value in ANALYTICS_TYPE;
}