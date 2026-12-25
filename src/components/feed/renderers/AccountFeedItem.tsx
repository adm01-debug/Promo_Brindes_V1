import { UserRound } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { trackFunnelEvent } from '../../../lib/analytics';
import type { FeedItem, FeedRenderContext } from '../feedItems';

/** B21: convite de conta dentro do feed, só para visitante não autenticado. */
export function AccountFeedItem({ item }: { item: FeedItem; context: FeedRenderContext }) {
  // Z-256: mede se o convite aparece e se alguém aceita — sem isso não dá para
  // saber se o item de conta vale o espaço no feed.
  useEffect(() => {
    if (item.kind === 'conta') trackFunnelEvent('account_prompt_shown', { surface: 'feed' });
  }, [item.kind]);
  if (item.kind !== 'conta') return null;
  return (
    <section className="feed-product" aria-label="Sua conta">
      <div className="feed-product__body">
        <p className="feed-product__eyebrow"><span>Conta Promo</span></p>
        <h2 className="feed-product__title"><span>Guarde as ideias que você salvou</span></h2>
        <p className="feed-product__description">
          <span>
            Entre para reencontrar sua seleção em qualquer aparelho e acompanhar as propostas que você pediu.
          </span>
        </p>
        <Link className="button button--primary" to="/entrar" onClick={() => trackFunnelEvent('account_prompt_accepted', { surface: 'feed' })}>
          <UserRound size={17} aria-hidden="true" />
          <span>Entrar na minha conta</span>
        </Link>
      </div>
    </section>
  );
}
