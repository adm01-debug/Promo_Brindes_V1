import { defaultQuoteQuantity } from './catalog';
import { clampQuoteQuantity, quoteItemKey } from './quoteItems';
import type { CatalogProduct, ProductColor, QuoteItem } from '../types';

/**
 * Z-195: "Ver como revista" onde a seleção termina sem passar pelo carrinho —
 * composição do kit e resultado do quiz. A prévia usa os mesmos campos e a mesma
 * chave do `addProduct` do carrinho, para a revista mostrar exatamente o que a
 * seleção mostraria, sem gravar nada na seleção de quem está olhando.
 */
export function previewItemFromProduct(
  product: CatalogProduct,
  quantity: number = defaultQuoteQuantity(product),
  color?: ProductColor,
): QuoteItem {
  const colorName = color?.name?.trim() || undefined;
  return {
    key: quoteItemKey(product.id, color?.variantId, colorName),
    productId: product.id,
    slug: product.slug,
    name: product.name,
    sku: product.sku,
    imageUrl: color?.imageUrl || product.imageUrl,
    minQuantity: product.minQuantity,
    quantity: clampQuoteQuantity(quantity, product.minQuantity),
    categoryId: product.mainCategoryId || product.categoryId || undefined,
    variantId: color?.variantId,
    colorName,
    colorHex: color?.hex,
  };
}

export function previewItemsFromProducts(
  products: readonly (CatalogProduct | null | undefined)[],
  quantity: (product: CatalogProduct) => number = defaultQuoteQuantity,
): QuoteItem[] {
  const items: QuoteItem[] = [];
  for (const product of products) {
    if (!product) continue;
    const item = previewItemFromProduct(product, quantity(product));
    // Uma linha por produto: o mesmo produto repetido não vira página dobrada.
    if (items.some((existing) => existing.key === item.key)) continue;
    items.push(item);
  }
  return items;
}
