import type { CatalogProduct } from '../types';
import { ideaCatalogUrl, type IdeaLanding } from './ideaLandings';
import type { KitTemplate } from './kitBuilder';
import type { FeedIdeaItem, FeedKitItem } from '../components/feed/feedItems';

/** Z-059: quantas peças da curadoria a ideia mostra dentro do feed. */
const IDEA_PRODUCTS = 3;

function fold(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function tokens(value: string): string[] {
  return fold(value).split(/[^a-z0-9]+/).filter((token) => token.length >= 3);
}

function productHits(product: CatalogProduct, wanted: string[]): number {
  if (wanted.length === 0) return 0;
  const name = fold(product.name ?? '');
  const materials = (product.materials ?? []).map(fold).join(' ');
  return wanted.reduce((score, token) => {
    if (!name.includes(token) && !materials.includes(token)) return score;
    return score + (name.includes(token) ? 2 : 1);
  }, 0);
}

/**
 * Z-059: as três peças que ilustram a ideia, tiradas do mesmo catálogo que o
 * feed já carregou. A busca da landing ordena por aderência; quando o termo não
 * acha nada, a lista completa com a curadoria do feed — a ideia nunca aparece
 * sem imagem nem inventa produto fora do catálogo.
 */
export function pickIdeaProducts(
  products: CatalogProduct[],
  landing: IdeaLanding,
  limit = IDEA_PRODUCTS,
): CatalogProduct[] {
  const wanted = tokens(landing.catalogQuery?.search ?? '');
  const withImage = products.filter((product) => Boolean(product.imageUrl));
  const scored = withImage
    .map((product, index) => ({ product, index, score: productHits(product, wanted) }))
    .sort((left, right) => right.score - left.score || left.index - right.index);
  return scored.slice(0, Math.max(0, limit)).map((entry) => entry.product);
}

/** Z-059: item "ideia" do feed, com saída para a página da ideia e para o catálogo. */
export function ideaFeedItem(landing: IdeaLanding, products: CatalogProduct[]): FeedIdeaItem {
  const picked = pickIdeaProducts(products, landing);
  return {
    kind: 'ideia',
    id: `ideia-${landing.id}`,
    title: landing.title,
    summary: landing.description,
    href: `/ideias/${landing.id}`,
    catalogHref: ideaCatalogUrl(landing),
    ...(picked.length > 0 ? { products: picked } : {}),
  };
}

/** Z-059: item "kit" do feed — nome do modelo, os itens que ele pede e "montar". */
export function kitFeedItem(template: KitTemplate): FeedKitItem {
  return {
    kind: 'kit',
    id: `kit-${template.id}`,
    name: template.name,
    description: template.description,
    itemCount: template.slots.length,
    slotLabels: template.slots.map((slot) => (slot.optional ? `${slot.label} (opcional)` : slot.label)),
    href: `/montar-kit?modelo=${encodeURIComponent(template.id)}`,
    catalogHref: '/catalogo',
  };
}