import { productLimits } from '../lib/productLimits';
import type { CatalogProduct } from '../types';

export function ProductLimits({ product }: { product: CatalogProduct }) {
  const limits = productLimits(product);
  if (limits.length === 0) return null;

  return (
    <section className="product-limits" aria-labelledby="product-limits-title">
      <h3 id="product-limits-title">O que este item tem de limite</h3>
      <dl>
        {limits.map((limit) => (
          <div key={limit.label}>
            <dt>{limit.label}</dt>
            <dd>{limit.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
