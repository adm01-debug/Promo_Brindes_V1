import type { CatalogProduct, ProductColor } from '../types';
import { trackFunnelEvent } from './analytics';

// Z-020: rotina unica de download do pack, usada pelo botao da pagina do
// produto e pelo link compacto dentro da selecao e do link compartilhado. O
// motor (`productPack`) e o junta-dados continuam em chunk separado (import
// dinamico): nenhuma tela paga esse peso antes do clique.

export function colorSlug(color?: ProductColor | null): string {
  if (!color?.name) return 'a-definir';
  return color.name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'a-definir';
}

export async function downloadProductPack(input: { product: CatalogProduct; color?: ProductColor | null }): Promise<void> {
  const { product, color } = input;
  const [{ buildPackPdf, packFileName }, { buildPackData }, { loadPhoto, saveBlob }, { loadProductContent }] = await Promise.all([
    import('./productPack'),
    import('./productPackData'),
    import('./productPackMedia'),
    import('./productContent'),
  ]);
  const content = await loadProductContent(product.sku);
  const photo = await loadPhoto(color?.imageUrl || product.imageUrl);
  const data = buildPackData({ product, color, content });
  const bytes = await buildPackPdf({ ...data, photo });
  const buffer = new Uint8Array(bytes).buffer;
  saveBlob(new Blob([buffer], { type: 'application/pdf' }), packFileName(product.slug, data.colorName));
  trackFunnelEvent('product_pack_download', { product_id: product.id, cor: colorSlug(color) });
}