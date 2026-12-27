import type { CampaignBrief, QuoteItem } from '../types';
import type { Json } from '../../shared/site-database.types';
import { normalizeCampaignBrief } from './campaignBrief';
import { fetchProductsByIds } from './catalog';
import { kitMessageFromReference, kitMessageToReference, normalizePublicLabel, normalizeQuoteItemsForTransmission, UUID_PATTERN } from './quoteItems';
import { hydrateSharedSelectionDetails, type SharedSelectionItem } from './sharedSelection';
import { siteSupabase } from './siteSupabase';
import { runSiteRpc } from './siteRpc';
import { SiteRpcError } from './visitorErrors';


export interface SavedSelectionReference extends SharedSelectionItem {
  d?: 'alternative';
  k?: string;
  kn?: string;
  kq?: number;
  ku?: number;
}

export interface SavedSelection {
  id: string;
  title: string;
  references: SavedSelectionReference[];
  campaign?: CampaignBrief;
  version: number;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

export function referencesFromCart(items: QuoteItem[]): SavedSelectionReference[] {
  return normalizeQuoteItemsForTransmission(items).map((item) => ({
    id: item.productId,
    q: item.quantity,
    ...(item.variantId ? { v: item.variantId } : {}),
    ...(!item.variantId && item.colorName ? { c: normalizePublicLabel(item.colorName, 100)! } : {}),
    ...(item.decisionGroup === 'alternative' ? { d: 'alternative' as const } : {}),
    ...(item.kitGroupId ? { k: item.kitGroupId, kn: item.kitName, kq: item.kitQuantity, ku: item.unitsPerKit } : {}),
    // O recado da caixa acompanha a seleção salva; sem isto ele sumia ao retomar o kit.
    ...(item.kitGroupId && item.kitMessage ? { km: kitMessageToReference(item.kitMessage) } : {}),
  }));
}

function parseReferences(value: unknown): SavedSelectionReference[] {
  if (!Array.isArray(value) || value.length > 50) throw new Error('invalid_saved_selection');
  return value.map((candidate) => {
    const item = record(candidate);
    if (!item || typeof item.id !== 'string' || !UUID_PATTERN.test(item.id)
      || !Number.isInteger(item.q) || Number(item.q) < 1 || Number(item.q) > 999_999
      || (item.v !== undefined && typeof item.v !== 'string')
      || (item.c !== undefined && (typeof item.c !== 'string' || !normalizePublicLabel(item.c, 100) || item.v !== undefined))
      || (item.d !== undefined && item.d !== 'alternative')) throw new Error('invalid_saved_selection');
    const hasKit = ['k', 'kn', 'kq', 'ku'].some((field) => item[field] !== undefined);
    if (hasKit && (typeof item.k !== 'string' || !UUID_PATTERN.test(item.k)
      || typeof item.kn !== 'string' || item.kn.length < 1 || item.kn.length > 100
      || !Number.isInteger(item.kq) || Number(item.kq) < 1 || Number(item.kq) > 999_999
      || !Number.isInteger(item.ku) || Number(item.ku) < 1 || Number(item.ku) > 100
      || Number(item.q) !== Number(item.kq) * Number(item.ku))) throw new Error('invalid_saved_selection');
    const kitMessage = kitMessageToReference(kitMessageFromReference(item.km));
    return {
      id: item.id,
      q: Number(item.q),
      ...(typeof item.v === 'string' ? { v: item.v } : {}),
      ...(typeof item.c === 'string' ? { c: normalizePublicLabel(item.c, 100)! } : {}),
      ...(item.d === 'alternative' ? { d: 'alternative' as const } : {}),
      ...(hasKit ? { k: String(item.k), kn: String(item.kn), kq: Number(item.kq), ku: Number(item.ku) } : {}),
      ...(hasKit && kitMessage ? { km: kitMessage } : {}),
    };
  });
}

function parseSelection(value: unknown): SavedSelection {
  const item = record(value);
  if (!item || typeof item.id !== 'string' || !UUID_PATTERN.test(item.id)
    || typeof item.title !== 'string' || item.title.length > 100
    || !Number.isInteger(item.version) || Number(item.version) < 1
    || typeof item.createdAt !== 'string' || typeof item.updatedAt !== 'string'
    || (item.archivedAt !== null && typeof item.archivedAt !== 'string')) throw new Error('invalid_saved_selection');
  return {
    id: item.id,
    title: item.title,
    references: parseReferences(item.references),
    campaign: normalizeCampaignBrief(item.campaign),
    version: Number(item.version),
    archivedAt: item.archivedAt,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

function client() {
  if (!siteSupabase) throw new Error('customer_area_not_configured');
  return siteSupabase;
}

function handleRpcError(error: { message?: string } | null): never {
  const message = error?.message || '';
  if (message.includes('selection_version_conflict')) throw new SiteRpcError('selection_version_conflict');
  if (message.includes('selection_limit_reached')) throw new SiteRpcError('selection_limit_reached');
  throw new Error('saved_selection_unavailable');
}

export async function listMySelections(includeArchived = true): Promise<SavedSelection[]> {
  const { data, error } = await runSiteRpc(client().rpc('list_my_selections', { p_include_archived: includeArchived }));
  if (error) handleRpcError(error);
  const result = record(data);
  if (!result || !Array.isArray(result.items)) throw new Error('saved_selection_unavailable');
  return result.items.map(parseSelection);
}

export async function saveMySelection(
  title: string,
  items: QuoteItem[],
  campaign?: CampaignBrief,
  current?: Pick<SavedSelection, 'id' | 'version'>,
): Promise<void> {
  const references = referencesFromCart(items);
  if (!references.length || title.trim().length < 1 || title.trim().length > 100) throw new Error('invalid_saved_selection');
  const { data, error } = await runSiteRpc(client().rpc('save_my_selection', {
    p_title: title.trim(),
    p_references: references as unknown as Json,
    p_campaign: campaign ? campaign as unknown as Json : undefined,
    p_id: current?.id,
    p_expected_version: current?.version,
  }));
  if (error) handleRpcError(error);
  const result = record(data);
  if (!result || typeof result.id !== 'string' || !UUID_PATTERN.test(result.id) || !Number.isInteger(result.version)) {
    throw new Error('saved_selection_unavailable');
  }
}

export async function setMySelectionArchived(selection: SavedSelection, archived: boolean): Promise<void> {
  const { error } = await runSiteRpc(client().rpc('set_my_selection_archived', {
    p_id: selection.id,
    p_expected_version: selection.version,
    p_archived: archived,
  }));
  if (error) handleRpcError(error);
}

export async function deleteMySelection(selection: SavedSelection): Promise<void> {
  const { error } = await runSiteRpc(client().rpc('delete_my_selection', {
    p_id: selection.id,
    p_expected_version: selection.version,
  }));
  if (error) handleRpcError(error);
}

export async function hydrateMySelection(selection: SavedSelection, signal?: AbortSignal): Promise<QuoteItem[]> {
  const products = await fetchProductsByIds(selection.references.map((item) => item.id), signal, selection.references.length);
  const productsById = new Map(products.map((product) => [product.id, product]));
  if (selection.references.some((reference) => {
    const product = productsById.get(reference.id);
    return product && reference.q < product.minQuantity;
  })) throw new SiteRpcError('selection_catalog_changed');
  const hydration = hydrateSharedSelectionDetails(selection.references, products);
  if (hydration.unavailableProductReferences.length || hydration.unavailableVariantReferences.length || hydration.invalidKitReferences.length) {
    throw new SiteRpcError('selection_catalog_changed');
  }
  const referenceKey = (productId: string, variantOrColor?: string) => `${productId}:${variantOrColor?.toLocaleLowerCase('pt-BR') || ''}`;
  const priorities = new Map(selection.references.map((item) => [referenceKey(item.id, item.v || item.c), item]));
  return hydration.items.map((item) => ({
    ...item,
    ...(priorities.get(referenceKey(item.productId, item.variantId || item.colorName))?.d === 'alternative' ? { decisionGroup: 'alternative' as const } : {}),
    ...(priorities.get(referenceKey(item.productId, item.variantId || item.colorName))?.k ? {
      kitGroupId: priorities.get(referenceKey(item.productId, item.variantId || item.colorName))!.k,
      kitName: priorities.get(referenceKey(item.productId, item.variantId || item.colorName))!.kn,
      kitQuantity: priorities.get(referenceKey(item.productId, item.variantId || item.colorName))!.kq,
      unitsPerKit: priorities.get(referenceKey(item.productId, item.variantId || item.colorName))!.ku,
    } : {}),
  }));
}
