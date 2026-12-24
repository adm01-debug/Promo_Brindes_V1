import { productJsonLd, productMetaDescription } from '../../shared/structuredData';
import type { ProductContent } from '../../shared/productContentTypes';
import type { CatalogProduct } from '../types';
import { publicSiteOrigin } from './siteOrigin';

/**
 * Descrição e dado estruturado da ficha no cliente (E-131/E-132). Mesmas regras
 * de api/_lib/publicProductPage.ts: a hidratação não pode trocar o dado do
 * servidor por uma versão mais pobre.
 */
export function productSeo(
  product: CatalogProduct,
  // Z-165: a ficha de conteudo (`content/produtos/<SKU>.json`) pode ter titulo e
  // descricao proprios do site. Quando existem, vencem o texto do catalogo — e o
  // mesmo valor que o servidor ja usa no HTML (api/_lib/publicProductPage.ts).
  content?: Pick<ProductContent, 'seo'> | null,
): { title: string | undefined; description: string; jsonLd: Record<string, unknown> } {
  const origin = publicSiteOrigin();
  const tituloProprio = content?.seo?.titulo?.trim() || undefined;
  const descricaoPropria = content?.seo?.descricao?.trim() || undefined;
  const description = descricaoPropria
    ? productMetaDescription([descricaoPropria])
    : productMetaDescription([product.shortDescription, product.description]);
  return {
    title: tituloProprio,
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
