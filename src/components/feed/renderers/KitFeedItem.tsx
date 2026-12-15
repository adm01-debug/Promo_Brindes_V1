import { Boxes } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { FeedItem, FeedRenderContext } from '../feedItems';

/** Z-052/Z-059: modelo de kit — nome, itens que ele pede e as saídas para
 *  montar em cima do modelo ou começar pelo catálogo. */
export function KitFeedItem({ item }: { item: FeedItem; context: FeedRenderContext }) {
  if (item.kind !== 'kit') return null;
  const slots = item.slotLabels ?? [];
  return (
    <section className="feed-card" aria-label={item.name}>
      <div className="feed-card__body">
        <p className="feed-card__eyebrow"><Boxes size={15} aria-hidden="true" /><span>Kit</span></p>
        <h2 className="feed-card__title"><span>{item.name}</span></h2>
        <p className="feed-card__summary">
          <span>{item.description || `${item.itemCount} itens para você escolher no catálogo.`}</span>
        </p>
        {slots.length > 0 && (
          <ul className="feed-card__slots" aria-label="Itens deste kit">
            {slots.map((label) => <li key={label}>{label}</li>)}
          </ul>
        )}
        <ul className="feed-card__options">
          <li><Link className="button button--outline" to={item.href}>Montar este kit</Link></li>
          {item.catalogHref && (
            <li><Link className="button button--tertiary" to={item.catalogHref}>Escolher peças no catálogo</Link></li>
          )}
        </ul>
      </div>
    </section>
  );
}
