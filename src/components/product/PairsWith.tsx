// Z-160: "combina com" é curadoria manual por SKU (`content/produtos/<SKU>.json`).
// SKU que saiu do catálogo some sozinho — o bloco nunca mostra produto que não
// existe. Sobrando menos de dois, o bloco inteiro desaparece: kit de um item só
// não é kit, e a página não ganha uma seção vazia.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { fetchProduct } from '../../lib/catalog';
import { replaceBrokenProductImage } from '../../lib/images';
import type { CatalogProduct } from '../../lib/types';

const MAX_PAIRS = 8;

function usePairProducts(skus: string[]): { products: CatalogProduct[]; loading: boolean } {
  const [state, setState] = useState<{ products: CatalogProduct[]; loading: boolean }>({ products: [], loading: true });
  const key = skus.join(',');
  useEffect(() => {
    const list = key ? key.split(',') : [];
    const controller = new AbortController();
    if (!list.length) {
      setState({ products: [], loading: false });
      return () => controller.abort();
    }
    setState({ products: [], loading: true });
    void Promise.all(list.map((sku) => fetchProduct(sku, controller.signal).catch(() => null)))
      .then((found) => {
        if (controller.signal.aborted) return;
        setState({ products: found.filter((item): item is CatalogProduct => Boolean(item)), loading: false });
      });
    return () => controller.abort();
  }, [key]);
  return state;
}

export function PairsWith({ skus }: { skus: string[] }) {
  const { products, loading } = usePairProducts(skus.slice(0, MAX_PAIRS));
  if (loading || products.length < 2) return null;
  const kitHref = `/montar-kit?itens=${products.map((product) => encodeURIComponent(product.sku)).join(',')}`;
  return (
    <section className="pairs-with section" aria-labelledby="pairs-with-title">
      <div className="section-heading section-heading--split">
        <div><span className="section-kicker">Combina com</span><h2 id="pairs-with-title">Quem recebe costuma ganhar estes juntos.</h2></div>
        <Link className="text-link" to={kitHref}>Montar kit com esses <ArrowRight size={17} aria-hidden="true" /></Link>
      </div>
      <ul className="pairs-with__grid">
        {products.map((product) => (
          <li key={product.id} className="pairs-with__card">
            <Link to={`/produto/${product.slug}`} className="pairs-with__image" aria-label={`Ver ${product.name}`}>
              <img src={product.imageUrl} alt="" width="220" height="220" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={replaceBrokenProductImage} />
            </Link>
            <p className="pairs-with__sku">Cód. {product.sku}</p>
            <Link to={`/produto/${product.slug}`} className="pairs-with__name">{product.name}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
