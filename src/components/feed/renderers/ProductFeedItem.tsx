import { Check, Plus } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useQuoteCart } from '../../../context/quoteCart';
import { trackFunnelEvent } from '../../../lib/analytics';
import { productLinkState } from '../../../lib/catalogReturn';
import { replaceBrokenProductImage } from '../../../lib/images';
import { resolveProductBadge } from '../../../lib/productBadges';
import type { FeedItem, FeedRenderContext } from '../feedItems';

/** Z-052: produto ocupa a tela inteira, um por vez, com a imagem em 560 px. */
export function ProductFeedItem({ item }: { item: FeedItem; context: FeedRenderContext }) {
  const cart = useQuoteCart();
  const location = useLocation();
  if (item.kind !== 'produto') return null;
  const { product, categoryName } = item;
  const linkState = productLinkState(location.pathname, location.search);
  const selected = cart.items.some((entry) => entry.productId === product.id);
  const badge = resolveProductBadge(product, categoryName);

  function save() {
    if (selected) {
      cart.setDrawerOpen(true, 'product');
      return;
    }
    cart.addProduct(product);
    trackFunnelEvent('feed_item_save', { item_tipo: 'produto', origem: 'feed' });
  }

  return (
    <article className="feed-product">
      <Link className="feed-product__media" to={`/produto/${product.slug}`} state={linkState} aria-label={`Ver ${product.name}`}>
        <img
          src={product.imageUrl}
          alt={product.name}
          width="560"
          height="560"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="feed-product__image"
          style={{ viewTransitionName: 'product-photo' }}
          onError={replaceBrokenProductImage}
        />
        {badge === 'new' && <span className="badge badge--new feed-product__badge">Novidade</span>}
        {badge === 'kit' && <span className="badge badge--kit feed-product__badge">Kit</span>}
        {badge === 'personalizable' && <span className="badge badge--green feed-product__badge">Sua marca aqui</span>}
      </Link>
      <div className="feed-product__body">
        <p className="feed-product__eyebrow">
          <span>{categoryName || 'Brindes corporativos'}</span><span> · Cód. </span><span>{product.sku}</span>
        </p>
        <h2 className="feed-product__title">
          <Link to={`/produto/${product.slug}`} state={linkState}><span>{product.name}</span></Link>
        </h2>
        <p className="feed-product__description">
          <span>{product.shortDescription || 'Personalize este produto para sua próxima ação de marca.'}</span>
        </p>
        <button
          type="button"
          className={`button ${selected ? 'button--selected' : 'button--primary'}`}
          onClick={save}
          aria-label={selected ? `Na seleção: revisar ${product.name}` : `Salvar ${product.name} na seleção`}
        >
          {selected ? <Check size={17} /> : <Plus size={17} />}
          <span>{selected ? 'Na seleção' : 'Salvar'}</span>
        </button>
      </div>
    </article>
  );
}