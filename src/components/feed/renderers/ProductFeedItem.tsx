import { Check, Plus, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useBrandKit } from '../../../context/brandKit';
import { useQuoteCart } from '../../../context/quoteCart';
import { trackFunnelEvent } from '../../../lib/analytics';
import { productLinkState } from '../../../lib/catalogReturn';
import { productMockup } from '../../../lib/mockupFeed';
import { resolveProductBadge } from '../../../lib/productBadges';
import { BlurImage } from '../../media/BlurImage';
import { FeedPriceLine } from '../../product/FeedPriceLine';
import type { FeedItem, FeedRenderContext } from '../feedItems';

/** Z-052: produto ocupa a tela inteira, um por vez, com a imagem em 560 px. */
export function ProductFeedItem({ item }: { item: FeedItem; context: FeedRenderContext }) {
  const cart = useQuoteCart();
  const location = useLocation();
  const produto = item.kind === 'produto' ? item : null;
  const product = produto?.product;
  const categoryName = produto?.categoryName;
  const { active } = useBrandKit();
  // Z-246: o interruptor só aparece para quem já tem marca; a composição roda
  // sob demanda e fica em memória por SKU (Z-077 refeito: nada por padrão).
  const [comMinhaMarca, setComMinhaMarca] = useState(false);
  const [composicao, setComposicao] = useState<string | null>(null);
  const [compondo, setCompondo] = useState(false);
  const foto = product?.imageUrl ?? null;
  const logoAtivo = active?.logoDataUrl || active?.logoAssetId ? active : null;
  const linkState = productLinkState(location.pathname, location.search);
  const selected = product ? cart.items.some((entry) => entry.productId === product.id) : false;
  const badge = product ? resolveProductBadge(product, categoryName) : null;
  const temMarca = Boolean(logoAtivo);

  // Z-246: `active` é o objeto do contexto; a comparação é pela versão da marca,
  // não pelo objeto, para o efeito não rodar a cada render do feed.
  const marcaChave = `${logoAtivo?.id ?? ''}|${logoAtivo?.logoAssetId ?? ''}|${logoAtivo?.logoDataUrl ?? ''}`;
  useEffect(() => {
    if (!comMinhaMarca || !foto) return;
    let vivo = true;
    setCompondo(true);
    void productMockup(foto, active?.logoDataUrl || active?.logoAssetId ? active : null)
      .then((url) => { if (vivo) setComposicao(url); })
      .finally(() => { if (vivo) setCompondo(false); });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a marca entra pela chave acima
  }, [comMinhaMarca, foto, marcaChave]);

  if (!product) return null;

  function save() {
    if (!product) return;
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
        <BlurImage
          src={(comMinhaMarca && composicao) || product.imageUrl}
          alt={product.name}
          width={560}
          height={560}
          blurhash={product.blurhash}
          imageClassName="feed-product__image"
          style={{ viewTransitionName: 'product-photo' }}
        />
        {badge === 'new' && <span className="badge badge--new feed-product__badge">Novidade</span>}
        {badge === 'kit' && <span className="badge badge--kit feed-product__badge">Kit</span>}
        {badge === 'personalizable' && <span className="badge badge--green feed-product__badge">Sua marca aqui</span>}
      </Link>
      <div className="feed-product__body">
        <p className="feed-product__eyebrow">
          <span>{categoryName || 'Brindes corporativos'}</span>
        </p>
        <h2 className="feed-product__title">
          <Link to={`/produto/${product.slug}`} state={linkState}><span>{product.name}</span></Link>
        </h2>
        <p className="feed-product__description">
          <span>{product.shortDescription || (product.allowsPersonalization ? 'Personalize este produto para sua próxima ação de marca.' : 'Consulte nosso time de especialistas para escolher este produto.')}</span>
        </p>
        <FeedPriceLine sku={product.sku} className="feed-product__price" />
        {temMarca && (
          <button
            type="button"
            className="feed-product__brand-toggle"
            aria-pressed={comMinhaMarca}
            disabled={compondo}
            onClick={() => {
              const ligando = !comMinhaMarca;
              setComMinhaMarca(ligando);
              if (ligando) trackFunnelEvent('mockup_create', { superficie: 'feed' });
            }}
          >
            <Sparkles size={15} aria-hidden="true" />
            <span>{compondo ? 'Montando com a sua marca…' : comMinhaMarca ? 'Vendo com a sua marca' : 'Ver com a minha marca'}</span>
          </button>
        )}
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