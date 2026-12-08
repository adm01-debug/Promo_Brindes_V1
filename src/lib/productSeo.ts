import { productJsonLd, productMetaDescription } from '../../shared/structuredData';
import type { CatalogProduct } from '../types';
import { publicSiteOrigin } from './siteOrigin';

/**
 * Descrição e dado estruturado da ficha no cliente (E-131/E-132). Mesmas regras
 * de api/_lib/publicProductPage.ts: a hidratação não pode trocar o dado do
 * servidor por uma versão mais pobre.
 */
export function productSeo(product: CatalogProduct): { description: string; jsonLd: Record<string, unknown> } {
  const origin = publicSiteOrigin();
  const description = productMetaDescription([product.shortDescription, product.description]);
  return {
    description,
    jsonLd: productJsonLd({
      origin,
      slug: product.slug,
      name: product.name,
      sku: product.sku,
      description,
      images: product.images.map((image) => image.startsWith('http') ? image : `${origin}${image}`),
    }),
  };
}
