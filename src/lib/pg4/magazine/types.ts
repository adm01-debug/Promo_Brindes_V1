// Portado de Promo_Gifts_V4/src/types/magazine.ts @ 4d1c7c6 em 2026-12-14; alterações: recorte do site (sem pageOrder estruturado e sem snapshot completo), categoria como texto e item com a chave estável do orçamento; Z-190 acrescenta a assinatura opcional da capa (brand, deadline, contact) e a página de aprovação passa a ser montada pela folha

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
  /**
   * Z-190: a quem a revista se destina. O link compartilhado nao guarda empresa,
   * entao hoje e o nome da campanha; a assinatura fica pronta para quem tiver
   * uma marca (Minhas revistas) mandar o nome do cliente explicitamente.
   */
  brand?: string | null;
  /** Prazo pretendido da campanha, em ISO (`AAAA-MM-DD`); vai para a pagina de aprovacao. */
  deadline?: string | null;
  /** Contato de quem manda a revista, como aparece na pagina de aprovacao. */
  contact?: string | null;
  /**
   * Z-243: cor de destaque do kit de marca do titular. Sem ela a folha usa o
   * acento padrao; o link compartilhado ainda nao carrega a marca.
   */
  accent?: string | null;
  pages: MagazinePage[];
}