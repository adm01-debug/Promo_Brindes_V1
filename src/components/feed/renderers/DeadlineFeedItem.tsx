import { ArrowRight, CalendarClock } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { FeedItem, FeedRenderContext } from '../feedItems';

/**
 * Z-056/Q03: item automático de prazo. Não vende urgência: diz a data, a
 * data-limite editorial e deixa a decisão com quem está montando a ação.
 */
export function DeadlineFeedItem({ item }: { item: FeedItem; context: FeedRenderContext }) {
  if (item.kind !== 'prazo') return null;
  const title = item.late
    ? `Para chegar até ${item.occasionDay}, a janela de planejamento já encurtou`
    : `Para chegar até ${item.occasionDay}, peça até ${item.deadlineDay}`;
  const summary = item.late
    ? `${item.occasionName}: ainda dá para conversar, mas prazo e personalização dependem de confirmação do time.`
    : `${item.occasionName}: a data-limite usa a antecedência editorial de produção e personalização.`;
  return (
    <section className="feed-card feed-deadline" aria-label={title}>
      <div className="feed-card__body">
        <p className="feed-card__eyebrow">
          <CalendarClock size={15} aria-hidden="true" />
          <span>Prazo de produção</span>
        </p>
        <h2 className="feed-card__title"><span>{title}</span></h2>
        <p className="feed-card__summary"><span>{summary}</span></p>
        <Link className="button button--outline button--compact" to={item.href}>
          <span>Planejar essa data</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
