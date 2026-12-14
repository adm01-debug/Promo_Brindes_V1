// Portado de Promo_Gifts_V4/src/pages/magazine/components/templates/TemplateRegistry.ts @ 4d1c7c6 em 2026-12-14; alterações: só os quatro modelos do site, com capacidade por página, tipografia e descrição curta

import type { MagazineModelId } from '../../magazines';

export interface MagazineModelSpec {
  id: MagazineModelId;
  label: string;
  /** Número do modelo no analytics (`template`). */
  template: number;
  /** Itens por folha; a capa e o fecho não contam. */
  perPage: number;
  heading: string;
  description: string;
}

export const MAGAZINE_MODEL_SPECS: Record<MagazineModelId, MagazineModelSpec> = {
  editorial: {
    id: 'editorial',
    label: 'Editorial',
    template: 0,
    perPage: 5,
    heading: 'DM Serif Display',
    description: 'Um brinde em destaque e quatro coadjuvantes por folha.',
  },
  grade: {
    id: 'grade',
    label: 'Grade de catálogo',
    template: 1,
    perPage: 6,
    heading: 'Inter',
    description: 'Seis brindes por folha, agrupados por categoria.',
  },
  conjunto: {
    id: 'conjunto',
    label: 'Conjunto de presentes',
    template: 2,
    perPage: 4,
    heading: 'DM Serif Display',
    description: 'Quatro conjuntos por folha, com o nome do kit em destaque.',
  },
  corporativo: {
    id: 'corporativo',
    label: 'Corporativo',
    template: 3,
    perPage: 2,
    heading: 'Inter',
    description: 'Dois brindes por folha, com espaço para a marca do cliente.',
  },
};

export function magazineModelSpec(id: string | null | undefined): MagazineModelSpec {
  return (id && MAGAZINE_MODEL_SPECS[id as MagazineModelId]) || MAGAZINE_MODEL_SPECS.editorial;
}