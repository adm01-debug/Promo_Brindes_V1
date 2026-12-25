import type { CatalogProduct } from '../types';

/** Z-248: o kit guarda só a referência, então a foto do item vem do catálogo. */
const imagens = new Map<string, string>();

export function rememberKitImages(products: readonly CatalogProduct[]): void {
  for (const produto of products) {
    const foto = produto.images?.[0] || produto.imageUrl;
    if (foto) imagens.set(produto.id.toLowerCase(), foto);
  }
}

export function kitImageFor(id: string): string | null {
  return imagens.get(id.toLowerCase()) ?? null;
}
