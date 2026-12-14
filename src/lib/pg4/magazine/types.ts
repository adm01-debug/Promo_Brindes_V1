// Portado de Promo_Gifts_V4/src/types/magazine.ts @ 4d1c7c6 em 2026-12-14; alterações: recorte do site (sem pageOrder estruturado e sem snapshot completo), categoria como texto e item com a chave estável do orçamento

/** Item da revista: o catálogo de hoje cruzado com a escolha que veio do orçamento. */
export interface MagazineItem {
  /** Chave do item no orçamento (`productId::variante`), usada para favoritar e reordenar. */
  key: string;
  productId: string;
  slug: string;
  name: string;
  sku: string;
  /** Nome da categoria para a seção do modelo de grade; `Outros` quando o catálogo não informa. */
  category: string;
  imageUrl: string;
  quantity: number;

  colorName?: string;
  kitName?: string;
  kitQuantity?: number;
  unitsPerKit?: number;
}

export type MagazinePageKind = 'capa' | 'secao' | 'itens' | 'fecho';

export interface MagazinePage {
  index: number;
  kind: MagazinePageKind;
  sectionTitle?: string;
  items: MagazineItem[];
}

/** Revista pronta para leitura: o que a capa conta e as páginas na ordem de leitura. */
export interface MagazineEdition {
  title: string;
  subject: string | null;
  /** Retrato do catálogo: a data em que o link foi criado. */
  createdAt: string;
  model: string;
  items: MagazineItem[];
  /** Validade do link compartilhado; a revista anônima some junto com a seleção. */
  expiresAt?: string | null;
  /** Referências que saíram do catálogo desde o compartilhamento. */
  unavailable: number;
  pages: MagazinePage[];
}