import { Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { NOVELTY_FEED_LIMIT } from '../../../lib/novelties';
import { BlurImage } from '../../media/BlurImage';
import type { FeedItem, FeedRenderContext } from '../feedItems';

/** Z-287: as pecas que entraram no catalogo nesta semana, com foto e preco
 *  curto; o bloco inteiro some quando a semana nao trouxe nada. */
export function NoveltyFeedItem({ item }: { item: FeedItem; context: FeedRenderContext }) {
  if (item.kind !== 'novidade') return null;
  const products = item.products.slice(0, NOVELTY_FEED_LIMIT);
  return (
    <section className="feed-card" aria-label={item.title}>
      <div className="feed-card__body">
        <p className="feed-card__eyebrow"><Sparkles size={15} aria-hidden="true" /><span>Novidade</span></p>
        <h2 className="feed-card__title"><span>{item.title}</span></h2>
        <p className="feed-card__summary"><span>{item.summary}</span></p>
        <ul className="feed-card__thumbs" aria-label="Produtos que chegaram esta semana">
          {products.map((product) => (
            <li key={product.id}>
              <Link to={`/produto/${product.slug}`} aria-label={`Ver ${product.name}`}>
                <BlurImage
                  src={product.imageUrl}
                  alt={product.name}
                  width={96}
                  height={96}
                  blurhash={product.blurhash}
                />
              </Link>
            </li>
          ))}
        </ul>
        <ul className="feed-card__options">
          <li><Link className="button button--outline" to={item.href}>Ver as novidades</Link></li>
          {item.catalogHref && (
            <li><Link className="button button--tertiary" to={item.catalogHref}>Ver o catalogo inteiro</Link></li>
          )}
        </ul>
      </div>
    </section>
  );
}
