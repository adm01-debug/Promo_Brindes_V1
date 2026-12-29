// Z-156: a faixa menor vai no card e na carta sempre em cinza e como
// referência de volume — nunca em destaque, nunca sozinha como oferta. Quando a
// view `v_site_price_bands` não cobre o SKU, o componente não renderiza nada.
import { formatarMoeda } from '../../lib/pg4/pricing/priceBands';
import { useMenorPriceBand } from '../../lib/pg4/pricing/usePriceBands';

export interface FeedPriceLineProps {
  sku: string | null | undefined;
  className?: string;
}

export function FeedPriceLine({ sku, className }: FeedPriceLineProps) {
  const faixa = useMenorPriceBand(sku);
  if (!faixa) return null;
  return (
    <p className={className ? `price-hint ${className}` : 'price-hint'}>
      a partir de {formatarMoeda(faixa.aPartirDe, faixa.moeda)}
      <span className="price-hint__base"> ({faixa.quantidade} un.)</span>
    </p>
  );
}
