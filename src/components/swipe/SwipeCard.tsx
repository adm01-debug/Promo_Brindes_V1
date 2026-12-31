import type { CSSProperties, Ref } from 'react';
import type { CatalogProduct } from '../../types';
import type { SwipeCardHandlers } from '../gesture/useSwipeCard';
import { BlurImage } from '../media/BlurImage';
import { FeedPriceLine } from '../product/FeedPriceLine';

export type SwipeCardLayer = 'top' | 'middle' | 'bottom';

interface SwipeCardProps {
  product: CatalogProduct;
  /** Z-113: o "por que" vem de um sinal publicado no catálogo. */
  why: string;
  categoryName?: string;
  layer: SwipeCardLayer;
  offset?: { x: number; y: number };
  dragging?: boolean;
  reducedMotion?: boolean;
  /** Só a carta do topo recebe ponteiro; as de trás são só imagem de pilha. */
  handlers?: SwipeCardHandlers;
  /** Z-119: o foco volta para a carta atual quando o controle que agiu sumiu. */
  cardRef?: Ref<HTMLElement>;
}

/**
 * Z-113: a carta do modo escolha. Foto grande, nome, frente e por que.
 * Nunca mostra código, preço ou estoque — a decisão aqui é de afeto, não de compra.
 */
export function SwipeCard({ product, why, categoryName, layer, offset, dragging, reducedMotion, handlers, cardRef }: SwipeCardProps) {
  const top = layer === 'top';
  const style = top && offset && !reducedMotion
    ? { transform: `translate3d(${offset.x}px, ${offset.y}px, 0) rotate(${offset.x / 24}deg)` } as CSSProperties
    : undefined;

  return (
    <article
      className={`swipe-card swipe-card--${layer}${dragging ? ' is-dragging' : ''}`}
      style={style}
      aria-hidden={top ? undefined : 'true'}
      {...(top ? { ref: cardRef, tabIndex: -1 } : {})}
      {...(top ? handlers : {})}
    >
      <div className="swipe-card__media">
        <BlurImage
          src={product.imageUrl}
          alt={top ? product.name : ''}
          width={560}
          height={560}
          blurhash={product.blurhash}
          loading={top ? 'eager' : 'lazy'}
          imageClassName="swipe-card__image"
        />
        <div className="swipe-card__badges">
          {product.isKit && <span className="swipe-card__badge">Kit</span>}
          {product.allowsPersonalization && <span className="swipe-card__badge">Sua marca aqui</span>}
          {product.isNew && <span className="swipe-card__badge">Novidade</span>}
        </div>
      </div>
      <div className="swipe-card__body">
        <p className="swipe-card__eyebrow">{categoryName || 'Brindes corporativos'}</p>
        {top
          ? <h2 className="swipe-card__title">{product.name}</h2>
          : <p className="swipe-card__title">{product.name}</p>}
        <p className="swipe-card__why">{why}</p>
        <FeedPriceLine sku={product.sku} className="swipe-card__price" />
      </div>
    </article>
  );
}
