import { ArrowRight, ClipboardList, Compass, MessageCircleMore } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { FeedItem, FeedRenderContext } from '../feedItems';

/**
 * Z-055/G15: fecho do feed. Depois do último produto a pessoa escolhe uma
 * saída em vez de continuar rolando — e o manifesto/processo/formulário da home
 * continuam a um toque, mesmo no celular, onde a raiz é o feed.
 */
export function ClosingFeedItem({ item }: { item: FeedItem; context: FeedRenderContext }) {
  if (item.kind !== 'fecho') return null;
  return (
    <section className="feed-card feed-closing" aria-label={item.title}>
      <div className="feed-card__body">
        <p className="feed-card__eyebrow">
          <Compass size={15} aria-hidden="true" />
          <span>Fim do feed por agora</span>
        </p>
        <h2 className="feed-card__title"><span>{item.title}</span></h2>
        <p className="feed-card__summary"><span>{item.summary}</span></p>
        <ul className="feed-closing__links">
          {item.links.map((link) => (
            <li key={link.href}>
              <Link className="button button--outline button--compact" to={link.href}>
                {link.icon === 'selecao' ? <ClipboardList size={16} aria-hidden="true" /> : <MessageCircleMore size={16} aria-hidden="true" />}
                <span>{link.label}</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
