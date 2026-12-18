import { ArrowRight, BookOpen, ClipboardList, Compass, MessageCircleMore } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuoteCart } from '../../../context/quoteCart';
import { readMagazineModel } from '../../../lib/magazineModelPreference';
import { createPersistentSharedSelection, MAX_SHARED_SELECTION_ITEMS } from '../../../lib/sharedSelection';
import { persistentSharedSelectionsEnabled } from '../../../lib/siteFeatureFlags';
import type { FeedItem, FeedRenderContext } from '../feedItems';

/**
 * Z-055/G15: fecho do feed. Depois do último produto a pessoa escolhe uma
 * saída em vez de continuar rolando — e o manifesto/processo/formulário da home
 * continuam a um toque, mesmo no celular, onde a raiz é o feed.
 *
 * Z-195: o fecho é onde a seleção termina no celular, então ele também leva à
 * revista — o mesmo link persistente do Compartilhar, no modelo já escolhido.
 */
export function ClosingFeedItem({ item }: { item: FeedItem; context: FeedRenderContext }) {
  const cart = useQuoteCart();
  const navigate = useNavigate();
  const [openingMagazine, setOpeningMagazine] = useState(false);
  const [magazineStatus, setMagazineStatus] = useState('');

  async function openMagazine() {
    if (openingMagazine) return;
    if (cart.items.length > MAX_SHARED_SELECTION_ITEMS) {
      setMagazineStatus(`A revista aceita até ${MAX_SHARED_SELECTION_ITEMS} itens. Ajuste a seleção para abrir.`);
      return;
    }
    try {
      setOpeningMagazine(true);
      setMagazineStatus('Preparando a revista.');
      const persistent = await createPersistentSharedSelection(cart.items);
      void navigate(`/revista/${persistent.token}?modelo=${encodeURIComponent(readMagazineModel())}`);
    } catch {
      setMagazineStatus('Não foi possível abrir a revista agora. Tente de novo.');
    } finally {
      setOpeningMagazine(false);
    }
  }

  if (item.kind !== 'fecho') return null;
  const magazineAvailable = persistentSharedSelectionsEnabled && cart.itemCount > 0;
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
          {magazineAvailable && (
            <li>
              <button
                type="button"
                className="button button--outline button--compact"
                onClick={() => void openMagazine()}
                disabled={openingMagazine}
              >
                <BookOpen size={16} aria-hidden="true" />
                <span>{openingMagazine ? 'Preparando a revista…' : 'Ver como revista'}</span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </li>
          )}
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
        <span className="sr-only" role="status" aria-live="polite">{magazineStatus}</span>
      </div>
    </section>
  );
}
