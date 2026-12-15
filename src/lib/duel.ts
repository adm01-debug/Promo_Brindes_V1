import type { CatalogProduct } from '../types';

/**
 * Duelo de brindes (Z-127): compara dois produtos com os atributos que o
 * catálogo publica de verdade — sem preço, sem fornecedor e sem o índice de
 * uso da ASI (Z-121, ainda pendente). O veredito é uma recomendação, nunca um
 * número inventado: cada ponto vem de um campo da view pública.
 */

export type DuelCriterionId =
  | 'minimum'
  | 'customization'
  | 'engraving'
  | 'bestseller'
  | 'colors'
  | 'materials'
  | 'novelty';

export interface DuelCriterion {
  id: DuelCriterionId;
  label: string;
  weight: number;
  a: number;
  b: number;
}

export interface DuelResult {
  winner: CatalogProduct | null;
  loser: CatalogProduct | null;
  tie: boolean;
  headline: string;
  reasons: string[];
  scoreA: number;
  scoreB: number;
  criteria: DuelCriterion[];
}

export interface DuelOptions {
  /** Volume da campanha; sem ele o critério de quantidade mínima não pontua. */
  quantity?: number;
}

const MAX_COLOR_POINTS = 4;
const MAX_MATERIAL_POINTS = 3;

function capped(value: number, max: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(max, Math.trunc(value))) : 0;
}

function minimumPoints(product: CatalogProduct, quantity: number | undefined): number {
  if (!quantity || quantity <= 0) return 0;
  if (product.minQuantity <= quantity) return 3;
  // Mínimo até o dobro do pedido ainda é negociável; acima disso, penalidade.
  return product.minQuantity <= quantity * 2 ? -1 : -3;
}

function quantityLabel(value: number): string {
  return `${value.toLocaleString('pt-BR')} un.`;
}

export function duelProducts(a: CatalogProduct, b: CatalogProduct, options: DuelOptions = {}): DuelResult {
  const quantity = options.quantity;
  const criteria: DuelCriterion[] = [
    { id: 'minimum', label: 'Quantidade mínima', weight: 3, a: minimumPoints(a, quantity), b: minimumPoints(b, quantity) },
    { id: 'customization', label: 'Personalização', weight: 3, a: a.allowsPersonalization ? 1 : 0, b: b.allowsPersonalization ? 1 : 0 },
    { id: 'engraving', label: 'Técnica de gravação', weight: 2, a: a.engravingType ? 1 : 0, b: b.engravingType ? 1 : 0 },
    { id: 'bestseller', label: 'Mais pedidos', weight: 2, a: a.isBestseller ? 1 : 0, b: b.isBestseller ? 1 : 0 },
    { id: 'colors', label: 'Cores publicadas', weight: 1, a: capped(a.colors.length, MAX_COLOR_POINTS), b: capped(b.colors.length, MAX_COLOR_POINTS) },
    { id: 'materials', label: 'Materiais publicados', weight: 1, a: capped(a.materials.length, MAX_MATERIAL_POINTS), b: capped(b.materials.length, MAX_MATERIAL_POINTS) },
    { id: 'novelty', label: 'Novidade', weight: 1, a: a.isNew ? 1 : 0, b: b.isNew ? 1 : 0 },
  ];

  const scoreA = criteria.reduce((total, item) => total + item.weight * item.a, 0);
  const scoreB = criteria.reduce((total, item) => total + item.weight * item.b, 0);
  const tie = scoreA === scoreB;
  const winner = tie ? null : scoreA > scoreB ? a : b;
  const loser = tie ? null : scoreA > scoreB ? b : a;

  const reasons: string[] = [];
  const push = (text: string) => {
    if (reasons.length < 3) reasons.push(text);
  };
  for (const criterion of criteria) {
    const diff = winner === a ? criterion.a - criterion.b : criterion.b - criterion.a;
    if (diff <= 0) continue;
    switch (criterion.id) {
      case 'minimum':
        push(quantity ? `aceita ${quantityLabel(quantity)} sem pedir mínimo maior` : `pede mínimo menor (${quantityLabel(winner!.minQuantity)})`);
        break;
      case 'customization':
        push('tem personalização publicada no catálogo');
        break;
      case 'engraving':
        push('tem técnica de gravação publicada');
        break;
      case 'bestseller':
        push('está entre os mais pedidos');
        break;
      case 'colors':
        push(`publica mais cores (${winner!.colors.length} × ${loser!.colors.length})`);
        break;
      case 'materials':
        push(`publica mais materiais (${winner!.materials.length} × ${loser!.materials.length})`);
        break;
      case 'novelty':
        push('é novidade no catálogo');
        break;
    }
  }

  const context = quantity && quantity > 0 ? `para uma campanha de ${quantityLabel(quantity)}` : 'para a sua campanha';
  const headline = tie
    ? `Empate técnico ${context}: os dois atendem do mesmo jeito.`
    : `${winner!.name} leva ${context}.`;

  return { winner, loser, tie, headline, reasons, scoreA, scoreB, criteria };
}