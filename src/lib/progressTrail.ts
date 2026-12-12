import type { CampaignBrief, Category, QuoteItem } from '../types';

/** Etapas do progresso: ideia → seleção → kit → briefing (Z-108). */
export type TrailStage = 'ideia' | 'selecao' | 'kit' | 'briefing';

export const TRAIL_STEPS: readonly { id: TrailStage; label: string }[] = [
  { id: 'ideia', label: 'ideia' },
  { id: 'selecao', label: 'seleção' },
  { id: 'kit', label: 'kit' },
  { id: 'briefing', label: 'briefing' },
];

/**
 * A partir de três frentes a seleção já é um kit: cobre mais de um momento de uso
 * e cabe num briefing só. Composições explícitas (`kitGroupId`) contam como kit
 * antes disso.
 */
export const KIT_CATEGORY_THRESHOLD = 3;

export function selectionCategoryIds(items: QuoteItem[]): string[] {
  const ids = new Set<string>();
  for (const item of items) {
    if (item.categoryId) ids.add(item.categoryId);
  }
  return [...ids];
}

export function trailStage(items: QuoteItem[], campaign?: CampaignBrief | null): TrailStage {
  if (campaign) return 'briefing';
  if (items.some((item) => Boolean(item.kitGroupId))) return 'kit';
  if (selectionCategoryIds(items).length >= KIT_CATEGORY_THRESHOLD) return 'kit';
  if (items.length > 0) return 'selecao';
  return 'ideia';
}

export interface TrailSentenceInput {
  stage: TrailStage;
  items: QuoteItem[];
  /** Nomes reais das categorias da seleção; sem eles a frase não inventa frente. */
  categories?: Category[];
}

const CATEGORY_NAMES_SHOWN = 3;

function categoryLabel(categoryIds: string[], categories: Category[]): string | null {
  const names: string[] = [];
  for (const id of categoryIds) {
    const name = categories.find((category) => category.id === id)?.name?.trim();
    if (name && !names.includes(name)) names.push(name);
  }
  if (names.length === 0) return null;
  const shown = names.slice(0, CATEGORY_NAMES_SHOWN).map((name) => name.toLocaleLowerCase('pt-BR'));
  if (names.length <= CATEGORY_NAMES_SHOWN) return shown.join(', ');
  return `${shown.join(', ')} e mais ${names.length - CATEGORY_NAMES_SHOWN}`;
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

export function trailSentence({ stage, items, categories = [] }: TrailSentenceInput): string {
  const pieces = items.length;
  const fronts = selectionCategoryIds(items).length;

  if (stage === 'briefing') {
    return pieces === 0
      ? 'Briefing em andamento: quantidade, prazo e gravação seguem no envio.'
      : `Briefing em andamento: ${plural(pieces, 'peça', 'peças')} entram com prazo, gravação e quantidade.`;
  }

  if (stage === 'kit') {
    const label = categoryLabel(selectionCategoryIds(items), categories);
    if (label) return `Seu kit já cobre ${fronts} frentes: ${label}.`;
    return `Seu kit reúne ${plural(pieces, 'peça', 'peças')} — dá para fechar tudo num briefing só.`;
  }

  if (stage === 'selecao') {
    const label = categoryLabel(selectionCategoryIds(items), categories);
    if (label) return `Sua seleção cobre ${fronts} ${fronts === 1 ? 'frente' : 'frentes'} de uso: ${label}.`;
    return `Sua seleção tem ${plural(pieces, 'peça', 'peças')}; junte as frentes e feche o kit.`;
  }

  return 'Comece por uma ideia: escolha um brinde e a gente monta o resto com você.';
}