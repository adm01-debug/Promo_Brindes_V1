import { Lightbulb } from 'lucide-react';
import { Link } from 'react-router-dom';
import { replaceBrokenProductImage } from '../../../lib/images';
import type { FeedItem, FeedRenderContext } from '../feedItems';

/** Z-052/Z-059: ideia editorial — título, uma frase, três peças e as saídas
 *  para a ideia inteira e para o catálogo no contexto dela. */
export function IdeaFeedItem({ item }: { item: FeedItem; context: FeedRenderContext }) {
  if (item.kind !== 'ideia') return null;
  const products = (item.products ?? []).slice(0, 3);
  return (
    <section className="feed-card" aria-label={item.title}>
      <div className="feed-card__body">
        <p className="feed-card__eyebrow"><Lightbulb size={15} aria-hidden="true" /><span>Ideia</span></p>
        <h2 className="feed-card__title"><span>{item.title}</span></h2>
        <p className="feed-card__summary"><span>{item.summary}</span></p>
        {products.length > 0 && (
          <ul className="feed-card__thumbs" aria-label="Produtos desta ideia">
            {products.map((product) => (
              <li key={product.id}>
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  width="96"
                  height="96"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={replaceBrokenProductImage}
                />
              </li>
            ))}
          </ul>
        )}
        <ul className="feed-card__options">
          <li><Link className="button button--outline" to={item.href}>Ver a ideia</Link></li>
          {item.catalogHref && (
            <li><Link className="button button--tertiary" to={item.catalogHref}>Ver o catálogo desta ideia</Link></li>
          )}
        </ul>
      </div>
    </section>
  );
}