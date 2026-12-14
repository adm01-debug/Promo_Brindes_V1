/**
 * Z-112: o baralho do modo escolha.
 *
 * A fonte é a curadoria de 40 itens (`content/curados.json`). Quando o briefing
 * da campanha existe, a consulta ao catálogo já chega filtrada; se o filtro
 * devolver menos de oito cartas, o baralho completa com curados sem filtro e
 * avisa — melhor uma escolha guiada por menos sinais do que uma pilha de duas
 * cartas (D03).
 */
import type { CatalogProduct } from '../types';

/** Quantas cartas abaixo disso pedem o preenchimento com curados sem filtro. */
export const SWIPE_MIN_CARDS = 8;

/** Teto do baralho: uma escolha longa demais vira rolagem disfarçada. */
export const SWIPE_MAX_CARDS = 24;

export interface SwipeDeck {
  cards: CatalogProduct[];
  /** O filtro do briefing rendeu menos de oito cartas e o baralho foi completado. */
  completed: boolean;
  /** A curadoria inteira acabou antes do mínimo — a tela precisa dizer isso. */
  short: boolean;
}

export function buildSwipeDeck(
  filtered: readonly CatalogProduct[],
  curated: readonly CatalogProduct[],
  minimum = SWIPE_MIN_CARDS,
): SwipeDeck {
  const seen = new Set<string>();
  const cards: CatalogProduct[] = [];
  for (const product of filtered) {
    if (seen.has(product.id)) continue;
    seen.add(product.id);
    cards.push(product);
    if (cards.length >= SWIPE_MAX_CARDS) return { cards, completed: false, short: false };
  }
  const completed = cards.length < minimum;
  if (completed) {
    for (const product of curated) {
      if (cards.length >= minimum || cards.length >= SWIPE_MAX_CARDS) break;
      if (seen.has(product.id)) continue;
      seen.add(product.id);
      cards.push(product);
    }
  }
  return { cards, completed, short: cards.length < minimum };
}

/**
 * Z-113: "por que" da carta, sempre com um sinal publicado no catálogo.
 * Nunca fala de preço, estoque, código ou promessa.
 */
export function cardWhy(product: CatalogProduct, categoryName?: string): string {
  if (product.allowsPersonalization) {
    return product.engravingDescription
      ? `Personalizável: ${product.engravingDescription}`
      : 'Personalizável com a marca da campanha';
  }
  if (product.isKit) return 'Vem como kit, pronto para abrir';
  if (product.isBestseller) return 'Entre os mais pedidos para campanha';
  if (product.isNew) return 'Chegou ao catálogo nos últimos 30 dias';
  const material = product.materials.find((value) => value.trim().length > 0);
  if (material) return `Material ${material.trim()}`;
  if (categoryName) return `Frente ${categoryName}`;
  return 'Escolha do time de curadoria';
}
