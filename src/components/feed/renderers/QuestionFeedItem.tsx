import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { FeedItem, FeedRenderContext } from '../feedItems';

/**
 * Z-052/Z-058: pergunta de campanha. Cada resposta é um toque só e já leva ao
 * destino resolvido pela fonte; "pular" fica visível e não bloqueia o feed.
 */
export function QuestionFeedItem({ item }: { item: FeedItem; context: FeedRenderContext }) {
  if (item.kind !== 'pergunta') return null;
  return (
    <section className="feed-card" aria-label={item.question}>
      <div className="feed-card__body">
        <p className="feed-card__eyebrow"><Compass size={15} aria-hidden="true" /><span>Sua campanha</span></p>
        <h2 className="feed-card__title"><span>{item.question}</span></h2>
        <ul className="feed-card__options">
          {item.options.map((option) => (
            <li key={option.id}>
              <Link className="button button--outline button--compact" to={option.href}>{option.label}</Link>
            </li>
          ))}
        </ul>
        <Link className="feed-card__skip" to={item.skipHref}>Pular esta pergunta</Link>
      </div>
    </section>
  );
}