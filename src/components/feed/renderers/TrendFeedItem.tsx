import { TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { FeedItem, FeedRenderContext } from '../feedItems';

/** Z-052: tendência — o que está sendo pedido agora, com uma frase de contexto. */
export function TrendFeedItem({ item }: { item: FeedItem; context: FeedRenderContext }) {
  if (item.kind !== 'tendencia') return null;
  return (
    <section className="feed-card" aria-label={item.title}>
      <div className="feed-card__body">
        <p className="feed-card__eyebrow"><TrendingUp size={15} aria-hidden="true" /><span>Tendência</span></p>
        <h2 className="feed-card__title"><span>{item.title}</span></h2>
        <p className="feed-card__summary"><span>{item.summary}</span></p>
        <Link className="button button--outline" to={item.href}>Ver a tendência</Link>
      </div>
    </section>
  );
}
