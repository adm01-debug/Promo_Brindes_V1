import type { CampaignBrief, CatalogProduct, QuoteItem } from '../types';
import { MAX_QUOTE_ITEMS, normalizeKitMessage, normalizeQuoteItems } from './quoteItems';

export interface KitSlotDefinition { id: string; label: string; optional?: boolean; }
export interface KitTemplate {
  id: string;
  name: string;
  description: string;
  slots: KitSlotDefinition[];
  /** Z-171: a ocasiao em que este modelo faz sentido, na linguagem de quem compra. */
  occasion?: string;
  /** Z-171: categorias do catalogo que costumam preencher cada espaco. Nunca SKUs. */
  suggests?: Record<string, string[]>;
}
export interface KitComponent { slotId: string; slotLabel: string; product: CatalogProduct; unitsPerKit: number; }

// Estruturas neutras de briefing: não recomendam SKU, preço, embalagem ou regra
// comercial. A pessoa escolhe cada produto no catálogo público.
export const kitTemplates: KitTemplate[] = [
  {
    id: 'essencial',
    name: 'Dupla essencial',
    description: 'Dois componentes para uma composição direta.',
    occasion: 'Boas-vindas e home office',
    slots: [{ id: 'principal', label: 'Item principal' }, { id: 'apoio', label: 'Item complementar' }],
    suggests: { principal: ['canecas', 'garrafas'], apoio: ['cadernos', 'canetas'] },
  },
  {
    id: 'experiencia',
    name: 'Trio de experiência',
    description: 'Três pontos de contato para ampliar a experiência.',
    occasion: 'Onboarding, evento e comemoração',
    slots: [{ id: 'principal', label: 'Item principal' }, { id: 'rotina', label: 'Item de rotina' }, { id: 'surpresa', label: 'Item surpresa' }],
    suggests: { principal: ['mochilas', 'garrafas'], rotina: ['cadernos', 'canetas'], surpresa: ['doces', 'acessorios'] },
  },
  {
    id: 'completo',
    name: 'Composição flexível',
    description: 'Dois componentes essenciais e até dois extras opcionais.',
    occasion: 'Fim de ano, press kit e kit de cliente',
    slots: [{ id: 'principal', label: 'Item principal' }, { id: 'rotina', label: 'Item de rotina' }, { id: 'apoio', label: 'Item complementar', optional: true }, { id: 'surpresa', label: 'Item surpresa', optional: true }],
    suggests: { principal: ['mochilas', 'garrafas'], rotina: ['cadernos'], apoio: ['acessorios'], surpresa: ['doces', 'eletronicos'] },
  },
];

/** Z-091: quando o quiz ja disse o momento, o kit abre no modelo que combina. */
export function kitTemplateIdForBrief(brief?: CampaignBrief): string | undefined {
  switch (brief?.moment) {
    case 'onboarding':
    case 'evento':
      return 'experiencia';
    case 'reconhecimento':
    case 'sazonal':
      return 'completo';
    case 'relacionamento':
      return 'essencial';
    default:
      return undefined;
  }
}

export function missingRequiredKitSlots(template: KitTemplate, components: KitComponent[]): KitSlotDefinition[] {
  const filledSlots = new Set(components.map((component) => component.slotId));
  return template.slots.filter((slot) => !slot.optional && !filledSlots.has(slot.id));
}

export function minimumKitQuantity(components: KitComponent[]): number {
  return components.reduce((minimum, component) => {
    const units = Math.max(1, Math.min(100, Math.round(component.unitsPerKit)));
    return Math.max(minimum, Math.ceil(component.product.minQuantity / units));
  }, 1);
}

export interface KitPackagingAdvice {
  /** Peças que o cliente precisa comprar de verdade (mínimo x unidades por kit). */
  piecesNeeded: number;
  /** false quando o total pedido não fecha um kit por inteiro. */
  roundsToWholeKits: boolean;
  /** Embalagens individuais que o cliente recebe, sem somar uma por componente. */
  individualPackages: number;
  /** Componentes do kit que têm embalagem própria. */
  packagedComponents: string[];
  /** Componentes sem embalagem informada no catálogo. */
  unpackagedComponents: string[];
}

/**
 * O que a embalagem de um kit significa para quem compra:
 * um kit é uma caixa (não uma por item), então o número de embalagens
 * individuais é o de kits, e não a soma dos componentes.
 */
export function kitPackagingAdvice(quantity: number, components: KitComponent[]): KitPackagingAdvice {
  const safeQuantity = Number.isFinite(quantity) ? Math.max(0, Math.floor(quantity)) : 0;
  const totalUnits = kitTotalUnits(safeQuantity, components);
  const perKit = components.reduce((total, component) => total + Math.max(1, Math.round(component.unitsPerKit)), 0);
  return {
    piecesNeeded: components.length ? safeQuantity * perKit : 0,
    roundsToWholeKits: perKit === 0 || totalUnits % perKit === 0,
    individualPackages: safeQuantity,
    packagedComponents: components.filter((c) => c.product.hasCommercialPackaging).map((c) => c.slotLabel),
    unpackagedComponents: components.filter((c) => !c.product.hasCommercialPackaging).map((c) => c.slotLabel),
  };
}

/**
 * Z-172: caixas reais de referência da Promo. O volume util e o produto das
 * medidas internas menos uma folga de 10% para o papel e o acolchoado, entao
 * nenhuma caixa e declarada "cabe" no limite exato. Nao ha foto nem SKU aqui:
 * o time comercial confirma o modelo na proposta.
 */
export interface KitBox { id: string; name: string; inner: { widthCm: number; heightCm: number; lengthCm: number }; usableVolumeLiters: number; }

export const kitBoxes: KitBox[] = [
  { id: 'envelope', name: 'Envelope rígido', inner: { widthCm: 24, heightCm: 4, lengthCm: 32 }, usableVolumeLiters: 2.7 },
  { id: 'compacta', name: 'Caixa compacta', inner: { widthCm: 20, heightCm: 10, lengthCm: 20 }, usableVolumeLiters: 3.6 },
  { id: 'padrao', name: 'Caixa padrão', inner: { widthCm: 25, heightCm: 15, lengthCm: 35 }, usableVolumeLiters: 11.8 },
  { id: 'ampla', name: 'Caixa ampla', inner: { widthCm: 32, heightCm: 20, lengthCm: 42 }, usableVolumeLiters: 24.2 },
  { id: 'kit-corporativo', name: 'Caixa de kit corporativo', inner: { widthCm: 38, heightCm: 24, lengthCm: 50 }, usableVolumeLiters: 41 },
];

export type KitBoxFit = 'cabe' | 'apertado' | 'nao-cabe' | 'sem-medida';

export interface KitBoxEstimate {
  fit: KitBoxFit;
  /** Litros ocupados pelos itens medidos, ja multiplicados por unidades por kit. */
  usedLiters: number;
  /** Espaços sem medida no catálogo: nao contam no volume. */
  unmeasured: string[];
  /** Menor caixa que ainda serve, quando existe. */
  smallest: KitBox | null;
  /** Sobra de volume na menor caixa que serve, em litros. */
  spareLiters: number | null;
}

function itemVolumeLiters(component: KitComponent): number | null {
  // Produto antigo ou mock sem `dimensions` cai em "sem medida", nunca em erro.
  const { widthCm, heightCm, lengthCm } = component.product.dimensions ?? {};
  if (!widthCm || !heightCm || !lengthCm) return null;
  const units = Math.max(1, Math.round(component.unitsPerKit));
  return (widthCm * heightCm * lengthCm * units) / 1000;
}

/** O item entra na caixa em alguma posicao: lados do menor para o maior, um a um. */
function fitsInside({ dimensions }: CatalogProduct, { inner }: KitBox): boolean {
  const { widthCm, heightCm, lengthCm } = dimensions ?? {};
  // Sem medida nao da para negar o encaixe: a tela lista o item a parte.
  if (!widthCm || !heightCm || !lengthCm) return true;
  const item = [widthCm, heightCm, lengthCm].sort((a, b) => a - b);
  const box = [inner.widthCm, inner.heightCm, inner.lengthCm].sort((a, b) => a - b);
  return item.every((side, index) => side <= box[index]!);
}

/**
 * Z-173: "cabe" quando a menor caixa tem pelo menos 15% de sobra, "apertado"
 * entre 0% e 15% e "nao-cabe" quando nenhuma caixa serve. Servir e ter volume e
 * lado: um item de 60 cm nao entra numa caixa de 32 cm. Sem nenhuma medida no
 * catalogo nao da para afirmar nada: o resultado e "sem-medida" e a tela convida
 * o time a montar a embalagem.
 */
export function kitBoxEstimate(components: KitComponent[], boxes: KitBox[] = kitBoxes): KitBoxEstimate {
  const measured = components.map((component) => ({ component, liters: itemVolumeLiters(component) }));
  const unmeasured = measured.filter((entry) => entry.liters === null).map((entry) => entry.component.slotLabel);
  const usedLiters = Number(measured.reduce((total, entry) => total + (entry.liters ?? 0), 0).toFixed(2));
  if (usedLiters <= 0) return { fit: 'sem-medida', usedLiters: 0, unmeasured, smallest: null, spareLiters: null };
  const ordered = [...boxes].sort((a, b) => a.usableVolumeLiters - b.usableVolumeLiters);
  const smallest = ordered.find((box) => box.usableVolumeLiters >= usedLiters
    && components.every((component) => fitsInside(component.product, box))) ?? null;
  if (!smallest) return { fit: 'nao-cabe', usedLiters, unmeasured, smallest: null, spareLiters: null };
  const spareLiters = Number((smallest.usableVolumeLiters - usedLiters).toFixed(2));
  const fit: KitBoxFit = spareLiters >= smallest.usableVolumeLiters * 0.15 ? 'cabe' : 'apertado';
  return { fit, usedLiters, unmeasured, smallest, spareLiters };
}

export function kitTotalUnits(quantity: number, components: KitComponent[]): number {
  return components.reduce((total, component) => total + quantity * component.unitsPerKit, 0);
}

export function buildKitQuoteItems(options: {
  id: string;
  name: string;
  quantity: number;
  components: KitComponent[];
  /** Z-174: caixa escolhida e recado que acompanha o kit no briefing. */
  boxName?: string;
  message?: string;
  customPackaging?: boolean;
}): QuoteItem[] {
  const name = options.name.trim().slice(0, 100);
  const boxName = options.boxName?.trim().slice(0, 60) || undefined;
  const message = normalizeKitMessage(options.message);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(options.id)
    || !name || !Number.isInteger(options.quantity) || options.quantity < minimumKitQuantity(options.components)
    || options.quantity > 999_999 || options.components.length < 2 || options.components.length > 8) return [];

  const uniqueProducts = new Set<string>();
  const items = options.components.flatMap((component) => {
    if (uniqueProducts.has(component.product.id) || !Number.isInteger(component.unitsPerKit)
      || component.unitsPerKit < 1 || component.unitsPerKit > 100) return [];
    uniqueProducts.add(component.product.id);
    return [{
      key: `${component.product.id}::sem-cor`,
      productId: component.product.id,
      slug: component.product.slug,
      name: component.product.name,
      sku: component.product.sku,
      imageUrl: component.product.imageUrl,
      minQuantity: component.product.minQuantity,
      quantity: options.quantity * component.unitsPerKit,
      kitGroupId: options.id,
      kitName: name,
      kitQuantity: options.quantity,
      unitsPerKit: component.unitsPerKit,
      ...(boxName ? { kitBoxName: boxName } : {}),
      ...(message ? { kitMessage: message } : {}),
      ...(options.customPackaging ? { kitCustomPackaging: true } : {}),
    } satisfies QuoteItem];
  });
  if (items.length !== options.components.length) return [];
  const normalized = normalizeQuoteItems(items);
  // A normalização pode limitar quantidades ou remover metadados inválidos.
  // Nunca transformar uma composição inválida em itens avulsos silenciosamente.
  return normalized.length === items.length && normalized.every((item) => item.kitGroupId === options.id)
    ? normalized : [];
}

export function mergeKitIntoSelection(current: QuoteItem[], kitItems: QuoteItem[]): QuoteItem[] | null {
  const kitGroupId = kitItems[0]?.kitGroupId;
  if (!kitGroupId || kitItems.some((item) => item.kitGroupId !== kitGroupId)) return null;
  const withoutSameGroup = normalizeQuoteItems(current).filter((item) => item.kitGroupId !== kitGroupId);
  const occupiedKeys = new Set(withoutSameGroup.map((item) => item.key));
  // Um mesmo produto/variante não pode representar simultaneamente um item
  // avulso e um componente de kit. Mesclar os dois perderia a semântica da
  // composição e produziria uma quantidade ambígua no orçamento.
  if (kitItems.some((item) => occupiedKeys.has(item.key))) return null;
  if (withoutSameGroup.length + kitItems.length > MAX_QUOTE_ITEMS) return null;
  return normalizeQuoteItems([...withoutSameGroup, ...kitItems]);
}
