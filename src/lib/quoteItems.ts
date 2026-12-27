import type { KitComponent } from './kitBuilder';
import type { CatalogProduct, QuoteItem } from '../types';

export const MAX_QUOTE_ITEMS = 50;
const MAX_QUANTITY = 999_999;
/** UUIDs gerados pelo Postgres, compartilhado com a leitura do portal do cliente. */
export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SLUG_PATTERN = /^[a-z0-9-]{1,200}$/i;
const VARIANT_ID_PATTERN = /^[a-z0-9][a-z0-9._:-]{0,99}$/i;
const KIT_GROUP_PATTERN = UUID_PATTERN;
const UNSAFE_DISPLAY_CODE_POINTS = new Set([0x200b, 0x200e, 0x200f, 0x2060, 0xfeff]);

function hasUnsafeDisplayControls(value: string): boolean {
  return Array.from(value).some((character) => {
    const point = character.codePointAt(0) || 0;
    return point <= 0x1f || (point >= 0x7f && point <= 0x9f)
      || (point >= 0x202a && point <= 0x202e) || (point >= 0x2066 && point <= 0x2069)
      || UNSAFE_DISPLAY_CODE_POINTS.has(point);
  });
}

function requiredText(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().slice(0, maxLength);
  return normalized || null;
}

function optionalText(value: unknown, maxLength: number): string | undefined {
  return requiredText(value, maxLength) || undefined;
}

export function normalizePublicLabel(value: unknown, maxLength = 100): string | null {
  const normalized = requiredText(value, maxLength)?.normalize('NFC') || null;
  return normalized && !hasUnsafeDisplayControls(normalized) ? normalized : null;
}

/** Teto do recado da caixa, o mesmo da API e do banco. */
const KIT_MESSAGE_MAX = 140;

/**
 * Recado que vai dentro da caixa (Z-174). O campo aceita Enter, então a quebra de linha é
 * texto válido; qualquer outro caractere invisível sai sozinho, sem levar o recado junto.
 */
export function normalizeKitMessage(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const lines = value.normalize('NFC').replace(/\r\n?|[\u2028\u2029]/g, '\n').replaceAll('\t', ' ');
  const clean = Array.from(lines).filter((character) => character === '\n' || !hasUnsafeDisplayControls(character)).join('');
  return clean.trim().slice(0, KIT_MESSAGE_MAX).trim() || undefined;
}

/**
 * Na referência do link e da seleção salva (`km`) a quebra de linha viaja como ⏎: o servidor
 * só aceita uma linha ali. `kitMessageFromReference` devolve as linhas na leitura.
 */
const REFERENCE_LINE_BREAK = '\u23ce';

export function kitMessageToReference(message: string | undefined): string | undefined {
  return normalizeKitMessage(message)?.replaceAll('\n', REFERENCE_LINE_BREAK);
}

export function kitMessageFromReference(value: unknown): string | undefined {
  return typeof value === 'string' ? normalizeKitMessage(value.replaceAll(REFERENCE_LINE_BREAK, '\n')) : undefined;
}

function safeImageUrl(value: unknown): string {
  if (typeof value !== 'string') return '/images/product-placeholder.svg';
  const normalized = value.trim();
  return /^(https?:\/\/|\/)/i.test(normalized) ? normalized.slice(0, 2_000) : '/images/product-placeholder.svg';
}

/** Z-073: motivo de um toque ou texto curto; mora só na seleção local. */
export const QUOTE_REASON_MAX = 80;

export const QUOTE_REASON_CHOICES = [
  { id: 'util', label: 'Útil no dia a dia' },
  { id: 'bonito', label: 'Bonito de dar' },
  { id: 'verba', label: 'Cabe na verba' },
] as const;

export function normalizeQuoteReason(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const normalized = value.replace(/\s+/g, ' ').trim().normalize('NFC');
  if (!normalized || hasUnsafeDisplayControls(normalized)) return undefined;
  return normalized.slice(0, QUOTE_REASON_MAX);
}

/** Mesma chave do reducer, para quem acabou de guardar um produto sem cor. */
export function quoteItemKey(productId: string, variantId?: string, colorName?: string): string {
  const colorKey = variantId ? `variante-${variantId}` : colorName?.trim().toLocaleLowerCase('pt-BR') || 'sem-cor';
  return `${productId}::${colorKey}`;
}

export function clampQuoteQuantity(quantity: number, minimum: number): number {
  const safeMinimum = Number.isFinite(minimum) ? Math.min(MAX_QUANTITY, Math.max(1, Math.round(minimum))) : 1;
  const safeQuantity = Number.isFinite(quantity) ? Math.round(quantity) : safeMinimum;
  return Math.min(MAX_QUANTITY, Math.max(safeMinimum, safeQuantity));
}

export function normalizeQuoteItems(values: unknown): QuoteItem[] {
  if (!Array.isArray(values)) return [];
  const normalized = new Map<string, QuoteItem>();

  for (const value of values) {
    if (!value || typeof value !== 'object') continue;
    const raw = value as Partial<QuoteItem>;
    const productId = requiredText(raw.productId, 80);
    const slug = requiredText(raw.slug, 200);
    const name = requiredText(raw.name, 240);
    const sku = requiredText(raw.sku, 100);
    if (!productId || !UUID_PATTERN.test(productId) || !slug || !SLUG_PATTERN.test(slug) || !name || !sku) continue;

    const minQuantity = clampQuoteQuantity(Number(raw.minQuantity), 1);
    const quantity = clampQuoteQuantity(Number(raw.quantity), minQuantity);
    const variantIdCandidate = optionalText(raw.variantId, 100);
    const variantId = variantIdCandidate && VARIANT_ID_PATTERN.test(variantIdCandidate) ? variantIdCandidate : undefined;
    const colorName = normalizePublicLabel(raw.colorName, 100) || undefined;
    const colorHexCandidate = optionalText(raw.colorHex, 32);
    const colorHex = colorHexCandidate && /^(#[0-9a-f]{3,8}|[a-z]{3,20})$/i.test(colorHexCandidate)
      ? colorHexCandidate
      : undefined;
    const decisionGroup = raw.decisionGroup === 'alternative' ? 'alternative' : 'primary';
    // Z-109: a categoria raiz acompanha o item para a barra de progresso (Z-108)
    // contar frentes mesmo depois de a seleção ser relida do armazenamento.
    const categoryIdCandidate = optionalText(raw.categoryId, 36);
    const categoryId = categoryIdCandidate && UUID_PATTERN.test(categoryIdCandidate) ? categoryIdCandidate : undefined;
    const kitGroupId = optionalText(raw.kitGroupId, 36);
    const kitName = normalizePublicLabel(raw.kitName, 100) || undefined;
    const kitQuantity = Number(raw.kitQuantity);
    const unitsPerKit = Number(raw.unitsPerKit);
    const motivo = normalizeQuoteReason(raw.motivo);
    const kitBoxName = normalizePublicLabel(raw.kitBoxName, 60) || undefined;
    const kitMessage = normalizeKitMessage(raw.kitMessage);
    const kitCustomPackaging = raw.kitCustomPackaging === true;
    const hasValidKit = Boolean(
      kitGroupId && KIT_GROUP_PATTERN.test(kitGroupId) && kitName
      && Number.isInteger(kitQuantity) && kitQuantity >= 1 && kitQuantity <= MAX_QUANTITY
      && Number.isInteger(unitsPerKit) && unitsPerKit >= 1 && unitsPerKit <= 100
      && quantity === kitQuantity * unitsPerKit,
    );
    // Duas variantes podem ter o mesmo nome comercial de cor. Quando a origem
    // publicar um identificador, ele é a chave estável; registros antigos seguem
    // compatíveis com a chave por cor.
    const colorKey = variantId ? `variante-${variantId}` : colorName?.toLocaleLowerCase('pt-BR') || 'sem-cor';
    const key = `${productId}::${colorKey}`;
    const item: QuoteItem = {
      key,
      productId,
      slug,
      name,
      sku,
      imageUrl: safeImageUrl(raw.imageUrl),
      minQuantity,
      quantity,
      ...(variantId ? { variantId } : {}),
      ...(colorName ? { colorName } : {}),
      ...(colorHex ? { colorHex } : {}),
      ...(raw.variantUnavailable && variantId ? { variantUnavailable: true } : {}),
      ...(raw.productUnavailable ? { productUnavailable: true } : {}),
      ...(decisionGroup === 'alternative' ? { decisionGroup } : {}),
      ...(categoryId ? { categoryId } : {}),
      ...(hasValidKit ? {
        kitGroupId, kitName, kitQuantity, unitsPerKit,
        ...(kitBoxName ? { kitBoxName } : {}),
        ...(kitMessage ? { kitMessage } : {}),
        ...(kitCustomPackaging ? { kitCustomPackaging } : {}),
      } : {}),
      ...(motivo ? { motivo } : {}),
    };
    const existing = normalized.get(key);
    normalized.set(key, existing ? { ...item, quantity: Math.max(existing.quantity, item.quantity) } : item);
    if (normalized.size >= MAX_QUOTE_ITEMS) break;
  }

  const items = [...normalized.values()];
  const kitGroups = new Map<string, QuoteItem[]>();
  for (const item of items) {
    if (!item.kitGroupId) continue;
    kitGroups.set(item.kitGroupId, [...(kitGroups.get(item.kitGroupId) || []), item]);
  }
  const invalidGroups = new Set([...kitGroups.entries()]
    .filter(([, group]) => group.length < 2 || group.some((item) => item.kitName !== group[0]?.kitName || item.kitQuantity !== group[0]?.kitQuantity))
    .map(([groupId]) => groupId));
  return items.map((item) => {
    if (!item.kitGroupId || !invalidGroups.has(item.kitGroupId)) return item;
    const { kitGroupId: _group, kitName: _name, kitQuantity: _quantity, unitsPerKit: _units, kitBoxName: _box, 
kitMessage: _message, kitCustomPackaging: _custom, ...standalone } = item;
    return standalone;
  });
}

/**
 * Fronteira fail-closed para envio e compartilhamento. A restauração local pode
 * recuperar referências avulsas de dados antigos, mas uma transmissão nunca deve
 * apagar silenciosamente a identidade de um kit ou algum item inválido.
 */
export function normalizeQuoteItemsForTransmission(values: QuoteItem[]): QuoteItem[] {
  // Z-073: o motivo ? local; o pedido e o link compartilhado seguem sem ele.
  const normalized = normalizeQuoteItems(values).map(({ motivo: _motivo, ...item }) => item);
  const inputKitCount = values.filter((item) => Boolean(item.kitGroupId || item.kitName || item.kitQuantity || item.unitsPerKit)).length;
  const normalizedKitCount = normalized.filter((item) => Boolean(item.kitGroupId)).length;
  const changedCriticalField = normalized.some((item, index) => {
    const input = values[index];
    return !input || input.productId !== item.productId || input.quantity !== item.quantity
      || input.variantId !== item.variantId
      || (input.colorName ? normalizePublicLabel(input.colorName, 100) || undefined : undefined) !== item.colorName
      || (input.decisionGroup === 'alternative' ? 'alternative' : undefined) !== item.decisionGroup
      || input.kitGroupId !== item.kitGroupId || input.kitName?.trim().normalize('NFC') !== item.kitName
      || input.kitQuantity !== item.kitQuantity || input.unitsPerKit !== item.unitsPerKit;
  });
  if (normalized.length !== values.length || inputKitCount !== normalizedKitCount || changedCriticalField) {
    throw new Error('A seleção contém itens inválidos, repetidos ou uma composição inválida. Revise antes de continuar.');
  }
  return normalized;
}

/**
 * Revalida uma seleção histórica sem apagar silenciosamente o que mudou.
 * Referências indisponíveis permanecem visíveis e bloqueiam o novo envio até revisão.
 */
/**
 * PF-43: ao repetir um orçamento, quantidades abaixo do mínimo atual são
 * elevadas silenciosamente pelo catálogo. Esta função lista o que mudou para a
 * pessoa ver antes de reenviar, em vez de descobrir na proposta.
 */
export function describeRepeatQuantityChanges(before: QuoteItem[], after: QuoteItem[]): Array<{ name: string; from: number; to: number }> {
  const afterByKey = new Map(after.map((item) => [item.key, item]));
  const changes: Array<{ name: string; from: number; to: number }> = [];
  for (const item of before) {
    const updated = afterByKey.get(item.key) || after.find((candidate) => candidate.productId === item.productId);
    if (!updated || updated.quantity === item.quantity) continue;
    changes.push({ name: updated.name || item.name, from: item.quantity, to: updated.quantity });
  }
  return changes;
}

export function reconcileHistoricalQuoteItems(items: QuoteItem[], products: CatalogProduct[]): QuoteItem[] {
  const productsById = new Map(products.map((product) => [product.id, product]));
  return normalizeQuoteItems(items.map((item) => {
    const product = productsById.get(item.productId);
    if (!product) return { ...item, productUnavailable: true };
    const variant = item.variantId
      ? product.colors.find((color) => color.variantId === item.variantId)
      : item.colorName
        ? product.colors.find((color) => color.name.localeCompare(item.colorName!, 'pt-BR', { sensitivity: 'base' }) === 0)
        : undefined;
    const variantUnavailable = Boolean(item.variantId && !variant);
    const colorKey = variant?.variantId
      ? `variante-${variant.variantId}`
      : variant?.name.toLocaleLowerCase('pt-BR') || item.colorName?.toLocaleLowerCase('pt-BR') || 'sem-cor';
    return {
      ...item,
      key: `${product.id}::${colorKey}`,
      slug: product.slug,
      name: product.name,
      sku: product.sku,
      imageUrl: variant?.imageUrl || product.imageUrl,
      minQuantity: product.minQuantity,
      quantity: clampQuoteQuantity(item.quantity, product.minQuantity),
      ...(variant?.variantId ? { variantId: variant.variantId } : {}),
      ...(variant?.name ? { colorName: variant.name, colorHex: variant.hex } : {}),
      variantUnavailable: variantUnavailable || undefined,
      productUnavailable: false,
    };
  }));
}

// N-157: as três causas do erro são distintas — produto repetido na composição,
// produto que já está avulso na seleção e limite de itens da seleção.
export function componentesRepetidos(lista: KitComponent[]): string {
  const vistos = new Set<string>();
  for (const item of lista) {
    if (vistos.has(item.product.id)) return item.product.name;
    vistos.add(item.product.id);
  }
  return '';
}

export function componentesEmConflito(selecao: QuoteItem[], lista: QuoteItem[]): string {
  const chaves = new Set(selecao.filter((item) => item.kitGroupId !== lista[0]?.kitGroupId).map((item) => item.key));
  return lista.find((item) => chaves.has(item.key))?.name || '';
}
