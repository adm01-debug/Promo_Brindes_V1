import { Boxes } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { FeedItem, FeedRenderContext } from '../feedItems';

/** Z-052/Z-059: modelo de kit — nome, quantos itens e a saída para montar. */
export function KitFeedItem({ item }: { item: FeedItem; context: FeedRenderContext }) {
  if (item.kind !== 'kit') return null;
  return (
    <section className="feed-card" aria-label={item.name}>
      <div className="feed-card__body">
        <p className="feed-card__eyebrow"><Boxes size={15} aria-hidden="true" /><span>Kit</span></p>
        <h2 className="feed-card__title"><span>{item.name}</span></h2>
        <p className="feed-card__summary">
          <span>{item.description || `${item.itemCount} itens para você escolher no catálogo.`}</span>
        </p>
        <Link className="button button--outline" to={item.href}>Montar este kit</Link>
      </div>
    </section>
  );
}