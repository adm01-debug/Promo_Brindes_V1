import { ArrowUpRight, Check, GitCompareArrows, Layers3, Plus, Sparkles, Repeat2 } from 'lucide-react';
import { memo, useEffect, useState, type RefCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQuoteCart } from '../context/quoteCart';
import { productLinkState } from '../lib/catalogReturn';
import { replaceBrokenProductImage } from '../lib/images';
import { resolveProductBadge } from '../lib/productBadges';
import { loadProductContent, type ProductContent } from '../lib/productContent';
import { usageIndex, type UsageIndex } from '../lib/usageIndex';
import type { CatalogProduct } from '../types';

export interface ProductCardProps {
  product: CatalogProduct;
  categoryName?: string;
  priority?: boolean;
  comparison?: {
    selected: boolean;
    disabled: boolean;
    onToggle: (product: CatalogProduct) => void;
    controlId?: string;
    controlRef?: RefCallback<HTMLButtonElement>;
  };
}

function ProductCardBase({ product, categoryName, priority = false, comparison }: ProductCardProps) {
  const cart = useQuoteCart();
  const location = useLocation();
  // N-001: a ficha recebe a lista de origem (busca, filtros, página) para o retorno.
  const linkState = productLinkState(location.pathname, location.search);
  const selected = cart.items.some((item) => item.productId === product.id);
  // Z-124: o card não carrega os JSON de todos os produtos — só o do próprio
  // SKU, e só quando existir ficha. Sem ficha, a badge de uso simplesmente
  // não aparece, como qualquer outra prova ausente.
  const [uso, setUso] = useState<UsageIndex | null>(null);
  useEffect(() => {
    let active = true;
    setUso(null);
    void loadProductContent(product.sku)
      .then((conteudo: ProductContent | null) => {
        if (!active) return;
        setUso(usageIndex(conteudo));
      })
      .catch(() => { if (active) setUso(null); });
    return () => { active = false; };
  }, [product.sku]);
  const badge = resolveProductBadge(product, categoryName, uso);

  return (
    <article className="product-card">
      <Link className="product-card__image-link" to={`/produto/${product.slug}`} state={linkState} aria-label={`Ver ${product.name}`}>
        <div className="product-card__image-wrap">
          <img
            src={product.imageUrl}
            alt={product.name}
            width="560"
            height="560"
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            decoding="async"
            referrerPolicy="no-referrer"
            className="product-card__image"
            // N-089: a mesma imagem ganha o mesmo nome na ficha, o que permite ao navegador animar a troca.
            style={{ viewTransitionName: 'product-photo' }}
            onError={replaceBrokenProductImage}
          />
          <span className="product-card__view" aria-hidden="true"><ArrowUpRight size={18} /></span>
        </div>
      </Link>
      {badge && (
        <div className="product-card__badges" role="group" aria-label="Característica em destaque">
          {badge === 'personalizable' && <span className="badge badge--green"><Sparkles size={13} aria-hidden="true" /> Sua marca aqui</span>}
          {badge === 'new' && <span className="badge badge--new">Novidade</span>}
          {badge === 'kit' && <span className="badge badge--kit"><Layers3 size={13} aria-hidden="true" /> Kit</span>}
          {/* Z-124/D10: ícone + texto, nunca só cor. Vocabulário da seleção (D09). */}
          {badge === 'usage' && <span className="badge badge--usage"><Repeat2 size={13} aria-hidden="true" /> {uso?.rotulo}</span>}
        </div>
      )}
      <div className="product-card__body">
        <p className="product-card__eyebrow"><span className="product-card__category">{categoryName || 'Brindes corporativos'}</span><span className="product-card__sku"> · Cód. {product.sku}</span></p>
        <Link className="product-card__title" to={`/produto/${product.slug}`} state={linkState}>{product.name}</Link>
        <p className="product-card__description">
          {product.shortDescription || (product.allowsPersonalization ? 'Personalize este produto para sua próxima ação de marca.' : 'Consulte nosso time de especialistas para escolher este produto.')}
        </p>
        <div className="product-card__decision-signals">
          <span>{product.minQuantity > 1 ? `Mín. ${product.minQuantity.toLocaleString('pt-BR')} un.` : 'Quantidade a confirmar'}</span>
          {product.colors.length > 0 && <span>{product.colors.length} {product.colors.length === 1 ? 'cor' : 'cores'}</span>}
        </div>
        <div className="product-card__footer">
          <span className="consult-label">Proposta sob medida</span>
          <div className="product-card__actions">
            {comparison && (
              <button
                className={`product-card__compare ${comparison.selected ? 'is-selected' : ''}${comparison.disabled && !comparison.selected ? ' is-limit' : ''}`}
                type="button"
                id={comparison.controlId}
                ref={comparison.controlRef}
                onClick={() => comparison.onToggle(product)}
                aria-pressed={comparison.selected}
                aria-label={`${comparison.selected ? 'Remover' : 'Comparar'} ${product.name}`}
                aria-describedby={comparison.disabled && !comparison.selected ? `${comparison.controlId}-limit` : undefined}
              >
                <GitCompareArrows size={16} />
              </button>
            )}
            {comparison?.disabled && !comparison.selected && (
              <span id={`${comparison?.controlId}-limit`} className="sr-only">A comparação comporta até três produtos.</span>
            )}
            <button
              className={`button button--compact ${selected ? 'button--selected' : 'button--dark'}`}
              type="button"
              onClick={() => selected ? cart.setDrawerOpen(true, 'card') : cart.addProduct(product)}
              // O nome acessível começa pelo texto visível (WCAG 2.5.3).
              aria-label={selected ? `Na seleção: revisar ${product.name}` : `Adicionar ${product.name} à seleção`}
            >
              {selected ? <Check size={17} /> : <Plus size={17} />}
              {selected ? 'Na seleção' : 'Adicionar'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

// E-125: a busca guarda o texto localmente e nada do cartão muda por isso; sem
// memo, as 24 fichas da página re-renderizavam a cada tecla digitada.
export const ProductCard = memo(ProductCardBase);
