/**
 * Z-115: revelação de estilo depois das primeiras cartas.
 *
 * O cálculo olha só o que a pessoa salvou e os sinais que o catálogo já publica
 * (material, frente, cor, kit, embalagem). O resultado fala da campanha, nunca
 * da pessoa (D12) e não tem estilo negativo: com zero salvas, a tela convida a
 * contar o que procura em vez de forçar uma cara (D01).
 */
import type { CatalogProduct, Category } from '../types';

export type SwipeStyleKey =
  | 'util' | 'premium' | 'origem' | 'tech' | 'afetivo' | 'divertido' | 'rotina' | 'abertura';

interface SwipeStyleDefinition {
  key: SwipeStyleKey;
  /** Nome que aparece no resultado; sempre sobre a campanha. */
  name: string;
}

/** Os oito estilos nomeados (Z-032). Nenhum deles desqualifica a escolha. */
export const SWIPE_STYLES: readonly SwipeStyleDefinition[] = [
  { key: 'util', name: 'Mesa que trabalha' },
  { key: 'premium', name: 'Acabamento que se nota' },
  { key: 'origem', name: 'Origem que se conta' },
  { key: 'tech', name: 'Tecnologia discreta' },
  { key: 'afetivo', name: 'Lembrança que fica' },
  { key: 'divertido', name: 'Campanha de cor' },
  { key: 'rotina', name: 'Rotina que acompanha' },
  { key: 'abertura', name: 'Kit que se abre junto' },
];

export type SwipeStyleBasis = 'estilo' | 'uso';

export interface SwipeStyleResult {
  /** Rótulo do resultado; em `uso` descreve o padrão de uso, não um estilo. */
  name: string;
  /** Frase pronta para a tela, com a evidência que a sustenta. */
  statement: string;
  basis: SwipeStyleBasis;
}

interface Signal {
  key: SwipeStyleKey;
  weight: number;
  /** Texto curto que aparece como evidência, ex.: "material reciclado". */
  label: string;
}

const MATERIAL_SIGNALS: ReadonlyArray<{ pattern: RegExp; signal: Signal }> = [
  { pattern: /recicl|pet|papelao|papelão|kraft/i, signal: { key: 'origem', weight: 3, label: 'material reciclado' } },
  { pattern: /bambu|madeira|cortica|cortiça|algodao|algodão|juta|linho/i, signal: { key: 'origem', weight: 2, label: 'material natural' } },
  { pattern: /couro|couro sintetico|metal|aço|aco|inox|vidro/i, signal: { key: 'premium', weight: 3, label: 'acabamento nobre' } },
];

const CATEGORY_SIGNALS: ReadonlyArray<{ pattern: RegExp; signal: Signal }> = [
  { pattern: /eletron|eletrôn|tecno|carregador|fone|caixa de som|usb/i, signal: { key: 'tech', weight: 3, label: 'frente de tecnologia' } },
  { pattern: /caneca|copo|garrafa|squeeze/i, signal: { key: 'rotina', weight: 2, label: 'item de rotina' } },
  { pattern: /caderno|agenda|caneta|bloco|lapis|lápis/i, signal: { key: 'util', weight: 2, label: 'item de mesa' } },
  { pattern: /mochila|bolsa|necessaire|estojo/i, signal: { key: 'rotina', weight: 1, label: 'item de uso diário' } },
  { pattern: /pelucia|pelúcia|chaveiro|porta.?retrato|quadro/i, signal: { key: 'afetivo', weight: 2, label: 'item de lembrança' } },
];

function productSignals(product: CatalogProduct, categoryName: string): Signal[] {
  const signals: Signal[] = [];
  for (const material of product.materials) {
    for (const entry of MATERIAL_SIGNALS) {
      if (entry.pattern.test(material)) signals.push(entry.signal);
    }
  }
  for (const entry of CATEGORY_SIGNALS) {
    if (categoryName && entry.pattern.test(categoryName)) signals.push(entry.signal);
  }
  if (product.isKit) signals.push({ key: 'abertura', weight: 3, label: 'item de kit' });
  else signals.push({ key: 'util', weight: 1, label: 'item avulso' });
  if (product.hasCommercialPackaging) signals.push({ key: 'premium', weight: 2, label: 'embalagem comercial' });
  if (product.engravingType) signals.push({ key: 'premium', weight: 1, label: 'gravação disponível' });
  if (product.allowsPersonalization && !product.isKit) {
    signals.push({ key: 'afetivo', weight: 1, label: 'personalização' });
  }
  if (product.colors.length >= 3) signals.push({ key: 'divertido', weight: 2, label: 'várias cores' });
  return signals;
}

function categoryKey(product: CatalogProduct): string {
  return product.categoryId ?? product.mainCategoryId ?? 'sem-frente';
}

/**
 * Devolve `null` quando nada foi salvo: a tela mostra o convite para contar o
 * que procura (D01), sem estilo inventado.
 */
export function swipeStyle(
  saved: readonly CatalogProduct[],
  categories: readonly Category[] = [],
): SwipeStyleResult | null {
  if (!saved.length) return null;

  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const scores = new Map<SwipeStyleKey, number>();
  const evidence = new Map<SwipeStyleKey, string[]>();
  for (const product of saved) {
    const categoryName = categoryNames.get(categoryKey(product)) ?? '';
    for (const signal of productSignals(product, categoryName)) {
      scores.set(signal.key, (scores.get(signal.key) ?? 0) + signal.weight);
      const labels = evidence.get(signal.key) ?? [];
      if (!labels.includes(signal.label)) labels.push(signal.label);
      evidence.set(signal.key, labels);
    }
  }

  const distinctCategories = new Set(saved.map(categoryKey));
  if (distinctCategories.size < 3) {
    const single = distinctCategories.size === 1 ? saved[0] : undefined;
    const frente = single ? categoryNames.get(categoryKey(single)) : undefined;
    return {
      name: 'O que a campanha usa',
      statement: frente
        ? `Sua campanha repete a frente ${frente} — dá para fechar o kit sem sair dela.`
        : 'Sua campanha repete o mesmo tipo de uso; o time pode fechar o kit nessa direção.',
      basis: 'uso',
    };
  }

  let best: SwipeStyleDefinition | null = null;
  let bestScore = 0;
  // A ordem de SWIPE_STYLES é o desempate: mesma entrada, mesmo resultado.
  for (const style of SWIPE_STYLES) {
    const score = scores.get(style.key) ?? 0;
    if (score > bestScore) {
      best = style;
      bestScore = score;
    }
  }
  if (!best) return null;

  const labels = (evidence.get(best.key) ?? []).slice(0, 2);
  const statement = labels.length
    ? `Sua campanha tem cara de ${best.name.toLocaleLowerCase('pt-BR')} — puxada por ${labels.join(' e ')}.`
    : `Sua campanha tem cara de ${best.name.toLocaleLowerCase('pt-BR')}.`;
  return { name: best.name, statement, basis: 'estilo' };
}
