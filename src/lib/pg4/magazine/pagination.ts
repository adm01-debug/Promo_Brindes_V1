// Portado de Promo_Gifts_V4/src/pages/magazine/pagination.ts @ 4d1c7c6 em 2026-12-14; alterações: paginação automática apenas (sem pageOrder v2), seção por categoria só no modelo de grade e teto de páginas

import type { MagazineItem, MagazinePage } from './types';
import { magazineModelSpec } from './models';

/** Teto do leitor: 50 itens (MAGAZINE_ITEMS_MAX) com 1 por folha ainda cabem com capa e fecho. */
const MAX_ITEM_PAGES = 52;

function groupByCategory(items: MagazineItem[]) {
  const groups = new Map<string, MagazineItem[]>();
  for (const item of items) {
    const key = item.category || 'Outros';
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return groups;
}

/**
 * Ordem de leitura da revista: capa, folhas de itens (com seção por categoria no
 * modelo de grade) e fecho. Lista vazia continua válida: capa e fecho aparecem.
 */
export function paginateMagazine(items: MagazineItem[], modelId: string): MagazinePage[] {
  const spec = magazineModelSpec(modelId);
  const perPage = Math.max(1, spec.perPage);
  const pages: MagazinePage[] = [{ index: 0, kind: 'capa', items: [] }];

  if (spec.id === 'grade' && items.length > 0) {
    for (const [category, list] of groupByCategory(items)) {
      pages.push({ index: pages.length, kind: 'secao', sectionTitle: category, items: [] });
      for (let offset = 0; offset < list.length; offset += perPage) {
        if (pages.length - 1 >= MAX_ITEM_PAGES) break;
        pages.push({ index: pages.length, kind: 'itens', items: list.slice(offset, offset + perPage) });
      }
    }
  } else {
    for (let offset = 0; offset < items.length; offset += perPage) {
      if (pages.length - 1 >= MAX_ITEM_PAGES) break;
      pages.push({ index: pages.length, kind: 'itens', items: items.slice(offset, offset + perPage) });
    }
  }

  pages.push({ index: pages.length, kind: 'fecho', items: [] });
  return pages;
}