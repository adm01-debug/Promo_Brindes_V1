import type { QuoteItem } from '../types';
import type { MagazineEdition, MagazineItem } from './pg4/magazine/types';
import { paginateMagazine } from './pg4/magazine/pagination';
import { readableMagazineAccent } from './magazineAccent';

/**
 * Z-188: a revista nasce da mesma seleção que o orçamento carrega. O que vem do
 * orçamento é a escolha (produto, cor, quantidade, kit); o texto e a foto vêm do
 * catálogo publicado, porque a revista é vitrine e não proposta comercial.
 */
export interface MagazineBuildInput {
  items: QuoteItem[];
  title?: string;
  subject?: string | null;
  model?: string;
  /** Data do retrato do catálogo; sem ela a revista mostra a data do navegador. */
  createdAt?: string;
  /** Nome da categoria por `categoryId`, para a seção do modelo de grade. */
  categories?: ReadonlyMap<string, string>;
  /** Validade do link compartilhado, mostrada na capa. */
  expiresAt?: string | null;
  unavailable?: number;
  /** Z-190: nome do cliente para a capa; sem ele a capa usa o nome da campanha. */
  brand?: string | null;
  /** Prazo pretendido, AAAA-MM-DD. */
  deadline?: string | null;
  /** Contato de quem manda. */
  contact?: string | null;
  /** Z-243: cor de destaque do kit de marca (`#rrggbb`); inválida cai no padrão. */
  accent?: string | null;
}

const OTHER_CATEGORY = 'Outros';

function trimmed(value: string | null | undefined): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function magazineItemsFromQuoteItems(
  items: QuoteItem[],
  categories: ReadonlyMap<string, string> = new Map(),
): MagazineItem[] {
  return (Array.isArray(items) ? items : []).map((item) => {
    const categoryId = trimmed(item.categoryId);
    const category = (categoryId && trimmed(categories.get(categoryId))) || OTHER_CATEGORY;
    const colorName = trimmed(item.colorName);
    const kitName = trimmed(item.kitName);
    return {
      key: trimmed(item.key) || `${item.productId}::sem-cor`,
      productId: item.productId,
      slug: item.slug,
      name: trimmed(item.name) || 'Brinde',
      sku: trimmed(item.sku),
      category,
      imageUrl: trimmed(item.imageUrl),
      quantity: Number.isFinite(item.quantity) ? item.quantity : 0,

      ...(colorName ? { colorName } : {}),
      ...(kitName
        ? {
            kitName,
            kitQuantity: item.kitQuantity ?? 0,
            unitsPerKit: item.unitsPerKit ?? 0,
          }
        : {}),
    };
  });
}

export function magazineFromQuoteItems(input: MagazineBuildInput): MagazineEdition {
  const model = input.model ?? 'editorial';
  const items = magazineItemsFromQuoteItems(input.items, input.categories);
  const subject = trimmed(input.subject ?? null);
  const title = trimmed(input.title) || 'Revista Promo Brindes';
  // Z-190: quem recebe a revista. O link compartilhado nao guarda empresa, entao
  // a capa anuncia a campanha; quem tem marca manda o nome do cliente.
  const brand = trimmed(input.brand ?? null) || subject;
  const deadline = trimmed(input.deadline ?? null);
  const contact = trimmed(input.contact ?? null);
  // Z-243/Z-197: só hex entra no CSS da folha e o acento é escurecido até passar
  // AA contra o papel; qualquer outro valor é ignorado.
  const accent = readableMagazineAccent(trimmed(input.accent ?? null)) ?? '';
  return {
    title,
    subject: subject || null,
    createdAt: input.createdAt ?? new Date().toISOString(),
    model,
    items,
    ...(input.expiresAt ? { expiresAt: input.expiresAt } : {}),
    ...(brand ? { brand } : {}),
    ...(deadline ? { deadline } : {}),
    ...(contact ? { contact } : {}),
    ...(accent ? { accent } : {}),
    unavailable: Math.max(0, input.unavailable ?? 0),
    pages: paginateMagazine(items, model),
  };
}