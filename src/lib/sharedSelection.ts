import type { CatalogProduct, QuoteItem } from '../types';
import { clampQuoteQuantity, kitMessageFromReference, kitMessageToReference, normalizePublicLabel, normalizeQuoteItems, normalizeQuoteItemsForTransmission, UUID_PATTERN } from './quoteItems';
import { publicSiteOrigin } from './siteOrigin';
import { CUSTOMER_SESSION_STORAGE_KEY } from './siteSupabaseConfig';
import { SiteRpcError } from './visitorErrors';

const VERSION = 2;
// O moodboard aceita até 50 referências; o link persistente deve representar a
// mesma seleção, sem cortar silenciosamente a parte final.
export const MAX_SHARED_SELECTION_ITEMS = 50;
// Links legados levam as referências na URL. O formato persistente usa token
// opaco e não pode herdar essa limitação de transporte.
const MAX_LEGACY_SHARED_SELECTION_PAYLOAD_LENGTH = 8_000;
const VARIANT_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,99}$/;
const MANAGED_LINK_PREFIX = 'promo-brindes:shared-selection-management:';
const ephemeralManagementTokens = new Map<string, StoredManagementToken>();

export interface SharedSelectionItem {
  id: string;
  q: number;
  v?: string;
  /** Nome da cor legado, usado somente quando o fornecedor não publica variantId. */
  c?: string;
  d?: 'alternative';
  k?: string;
  kn?: string;
  kq?: number;
  ku?: number;
  /** Z-174: recado que vai impresso dentro da tampa; so existe junto com o kit. */
  km?: string;
}

interface SharedSelectionPayload {
  v: typeof VERSION;
  i: SharedSelectionItem[];
}

/**
 * Z-243: marca que viaja com o link, para a revista aberta por quem recebeu
 * nascer com o nome e as cores de quem enviou. Mesmas chaves do kit da conta.
 */
export interface SharedSelectionBranding {
  marca?: string | null;
  paleta?: string[];
  principal?: string | null;
  secundaria?: string | null;
  /** Z-194: identificador do logo do titular; só vai com o consentimento marcado. */
  logo?: string | null;
}

interface StoredManagementToken {
  managementToken: string;
  expiresAt?: string;
}

export interface PersistentSharedSelection {
  token: string;
  expiresAt: string;
  url: string;
}

export interface SharedSelectionHydration {
  items: QuoteItem[];
  /** Produtos que deixaram de estar publicados e, portanto, não podem ser duplicados silenciosamente. */
  unavailableProductReferences: SharedSelectionItem[];
  /** Variantes que a pessoa referenciou, mas que não existem mais no produto publicado. */
  unavailableVariantReferences: SharedSelectionItem[];
  /** Composições que perderiam sua identidade após mudanças no catálogo. */
  invalidKitReferences: SharedSelectionItem[];
}

function normalizeSharedSelectionItems(value: unknown): SharedSelectionItem[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > MAX_SHARED_SELECTION_ITEMS) return [];
  const result = new Map<string, SharedSelectionItem>();
  let invalid = false;
  value.forEach((item) => {
    if (!item || typeof item !== 'object') { invalid = true; return; }
    const candidate = item as Partial<SharedSelectionItem>;
    const id = String(candidate.id || '');
    if (!UUID_PATTERN.test(id) || (candidate.d !== undefined && candidate.d !== 'alternative')) { invalid = true; return; }
    const quantity = Number(candidate.q);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999_999) { invalid = true; return; }
    const variant = typeof candidate.v === 'string' && VARIANT_PATTERN.test(candidate.v) ? candidate.v : undefined;
    if (candidate.v !== undefined && !variant) { invalid = true; return; }
    const legacyColor = candidate.v === undefined ? normalizePublicLabel(candidate.c, 100) || undefined : undefined;
    if (candidate.c !== undefined && !legacyColor) { invalid = true; return; }
    const hasKit = ['k', 'kn', 'kq', 'ku', 'km'].some((field) => (candidate as Record<string, unknown>)[field] !== undefined);
    const kit = hasKit && typeof candidate.k === 'string' && UUID_PATTERN.test(candidate.k)
      && typeof candidate.kn === 'string' && Boolean(normalizePublicLabel(candidate.kn, 100))
      && Number.isInteger(candidate.kq) && Number(candidate.kq) >= 1 && Number(candidate.kq) <= 999_999
      && Number.isInteger(candidate.ku) && Number(candidate.ku) >= 1 && Number(candidate.ku) <= 100
      && quantity === Number(candidate.kq) * Number(candidate.ku)
      ? { k: candidate.k, kn: normalizePublicLabel(candidate.kn, 100)!, kq: Number(candidate.kq), ku: Number(candidate.ku) }
      : undefined;
    if (hasKit && !kit) { invalid = true; return; }
    const kitMessage = kitMessageToReference(kitMessageFromReference(candidate.km));
    if (candidate.km !== undefined && !kitMessage) { invalid = true; return; }
    const key = `${id}:${variant || legacyColor || ''}:${kit?.k || ''}`;
    if (result.has(key)) { invalid = true; return; }
    result.set(key, { id, q: quantity, ...(variant ? { v: variant } : legacyColor ? { c: legacyColor } : {}), ...(candidate.d === 'alternative' ? { d: 'alternative' as const } : {}), ...kit, ...(kitMessage ? { km: kitMessage } : {}) });
  });
  return invalid || result.size !== value.length ? [] : [...result.values()];
}

function referencesFromQuoteItems(items: QuoteItem[]): SharedSelectionItem[] {
  const unique = new Map<string, SharedSelectionItem>();
  const normalizedItems = normalizeQuoteItemsForTransmission(items);
  for (const item of normalizedItems) {
    if (!UUID_PATTERN.test(item.productId)) throw new Error('A seleção contém uma referência de produto inválida.');
    const colorReference = item.variantId || normalizePublicLabel(item.colorName, 100) || '';
    const key = `${item.productId}:${colorReference}:${item.kitGroupId || ''}`;
    unique.set(key, {
      id: item.productId,
      q: clampQuoteQuantity(item.quantity, item.minQuantity),
      ...(item.variantId && VARIANT_PATTERN.test(item.variantId) ? { v: item.variantId } : item.colorName ? { c: normalizePublicLabel(item.colorName, 100) || undefined } : {}),
      ...(item.decisionGroup === 'alternative' ? { d: 'alternative' as const } : {}),
      ...(item.kitGroupId ? { k: item.kitGroupId, kn: item.kitName, kq: item.kitQuantity, ku: item.unitsPerKit } : {}),
      // Z-174: o recado so anda junto com a composicao; km solto invalidaria o link.
      ...(item.kitGroupId && item.kitMessage ? { km: kitMessageToReference(item.kitMessage) } : {}),
    });
    if (unique.size >= MAX_SHARED_SELECTION_ITEMS) break;
  }
  return [...unique.values()];
}

function toBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

function fromBase64Url(value: string): string | null {
  try {
    const normalized = value.replaceAll('-', '+').replaceAll('_', '/');
    return atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='));
  } catch {
    return null;
  }
}

/**
 * O link contém referências, quantidades, variantes, prioridades e composição
 * de kits (inclusive o nome escolhido). Não inclui contato nem o briefing.
 */
export function encodeSharedSelection(items: QuoteItem[]): string | null {
  const references = referencesFromQuoteItems(items);
  if (!references.length) return null;
  return toBase64Url(JSON.stringify({ v: VERSION, i: references } satisfies SharedSelectionPayload));
}

export function decodeSharedSelection(value: string | null): SharedSelectionItem[] {
  if (!value || value.length > MAX_LEGACY_SHARED_SELECTION_PAYLOAD_LENGTH) return [];
  const raw = fromBase64Url(value);
  if (!raw) return [];
  try {
    const version = (JSON.parse(raw) as { v?: number }).v;
    if (version !== 1 && version !== VERSION) return [];
    // v1 usava Latin-1 via btoa; v2 usa UTF-8 para nomes com emoji e acentos.
    const text = version === 1 ? raw : new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(raw, (char) => char.charCodeAt(0)));
    const parsed = JSON.parse(text) as Partial<SharedSelectionPayload>;
    return normalizeSharedSelectionItems(parsed.i);
  } catch {
    return [];
  }
}

// E-167: fora do navegador a reserva é a mesma origem configurada do site.
export function sharedSelectionUrl(items: QuoteItem[], origin = typeof window === 'undefined' ? publicSiteOrigin() : window.location.origin): string | null {
  const payload = encodeSharedSelection(items);
  if (!payload || payload.length > MAX_LEGACY_SHARED_SELECTION_PAYLOAD_LENGTH) return null;
  const url = new URL('/selecoes/compartilhada', origin);
  url.searchParams.set('s', payload);
  return url.href;
}

function toReferences(items: QuoteItem[]): SharedSelectionItem[] {
  return referencesFromQuoteItems(items);
}

function persistentSelectionUrl(token: string, origin = window.location.origin) {
  const url = new URL('/selecoes/compartilhada', origin);
  url.searchParams.set('s', token);
  return url.href;
}

/** O codigo da selecao que um link persistente carrega; vazio no link curto antigo. */
export function persistentTokenFromUrl(url: string): string {
  try {
    const token = new URL(url).searchParams.get('s');
    return isPersistentSharedSelectionToken(token) ? token : '';
  } catch {
    return '';
  }
}

function safeLocalStorage(): Storage | null {
  try { return typeof window === 'undefined' ? null : window.localStorage; } catch { return null; }
}

function saveManagementToken(token: string, managementToken: string, expiresAt?: string) {
  const value = { managementToken, expiresAt } satisfies StoredManagementToken;
  ephemeralManagementTokens.set(token, value);
  try { safeLocalStorage()?.setItem(`${MANAGED_LINK_PREFIX}${token}`, JSON.stringify(value)); } catch { /* armazenamento pode estar indisponível; o link continua compartilhável nesta sessão */ }
}

function isManagementTokenActive(value: StoredManagementToken, now: number): boolean {
  return UUID_PATTERN.test(value.managementToken) && (!value.expiresAt || (Number.isFinite(Date.parse(value.expiresAt)) && Date.parse(value.expiresAt) > now));
}

export function managedSharedSelectionToken(token: string, now = Date.now()): string | null {
  if (!UUID_PATTERN.test(token)) return null;
  const inMemory = ephemeralManagementTokens.get(token);
  if (inMemory) {
    if (isManagementTokenActive(inMemory, now)) return inMemory.managementToken;
    ephemeralManagementTokens.delete(token);
  }
  try {
    const value = safeLocalStorage()?.getItem(`${MANAGED_LINK_PREFIX}${token}`) || null;
    if (value && UUID_PATTERN.test(value)) return value; // compatibilidade com links criados antes deste formato.
    const parsed = value ? JSON.parse(value) as StoredManagementToken : null;
    if (parsed && isManagementTokenActive(parsed, now)) return parsed.managementToken;
    if (value) safeLocalStorage()?.removeItem(`${MANAGED_LINK_PREFIX}${token}`);
    return null;
  } catch { return null; }
}

/**
 * Links criados neste navegador continuam revogáveis depois de recarregar.
 * A chave de gestão nunca é apresentada na interface; só vai ao site como prova de posse, para
 * revogar o link ou ligá-lo à pessoa que o criou (linkOwnership).
 */
export function managedSharedSelectionTokens(now = Date.now()): string[] {
  const storage = safeLocalStorage();
  const tokens = new Set<string>();
  for (const [token, value] of ephemeralManagementTokens) {
    if (isManagementTokenActive(value, now)) tokens.add(token);
    else ephemeralManagementTokens.delete(token);
  }
  if (!storage) return [...tokens];
  try {
    // Remover uma entrada dentro de um loop indexado desloca a próxima chave e
    // faz um link válido desaparecer da lista. Percorremos uma fotografia.
    const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index)).filter((key): key is string => Boolean(key));
    for (const key of keys) {
      if (!key?.startsWith(MANAGED_LINK_PREFIX)) continue;
      const token = key.slice(MANAGED_LINK_PREFIX.length);
      if (!UUID_PATTERN.test(token)) { storage.removeItem(key); continue; }
      const raw = storage.getItem(key);
      if (!raw) continue;
      if (UUID_PATTERN.test(raw)) { tokens.add(token); continue; }
      try {
        const value = JSON.parse(raw) as StoredManagementToken;
        if (!isManagementTokenActive(value, now)) { storage.removeItem(key); continue; }
        tokens.add(token);
      } catch {
        storage.removeItem(key);
      }
    }
  } catch {
    // A revogação do link corrente ainda funciona quando o armazenamento falha.
  }
  return [...tokens];
}

export function isPersistentSharedSelectionToken(value: string | null): value is string {
  return Boolean(value && UUID_PATTERN.test(value));
}

/** E-070: sem prazo, uma rede presa deixava "Preparando link…" na tela para sempre. */
export const SHARED_SELECTION_TIMEOUT_MS = 15_000;

async function selectionApi<T>(body: Record<string, unknown>): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SHARED_SELECTION_TIMEOUT_MS);
  try {
    const response = await fetch('/api/shared-selections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => ({})) as T & { error?: string; message?: string };
    // D29: o código do servidor (ex.: shared_selection_not_found) fica em
    // `.code` para quem precisa reagir a ele, em vez de comparar a frase.
    if (!response.ok) throw new SiteRpcError(payload.error || 'shared_selection_unavailable', payload.message || 'Não conseguimos preparar este link agora.');
    return payload;
  } catch (error) {
    if (controller.signal.aborted) throw new Error('O link demorou além do esperado. Tente novamente.', { cause: error });
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function createPersistentSharedSelection(
  items: QuoteItem[],
  branding?: SharedSelectionBranding | null,
  logoConsent = false,
): Promise<PersistentSharedSelection> {
  return createPersistentSharedSelectionFromReferences(toReferences(items), branding, logoConsent);
}

/**
 * Z-249: a revista da conta guarda referencias, nao o carrinho. Mesmo caminho de
 * criacao de link, sem passar por `QuoteItem`.
 */
const BRANDING_HEX = /^#[0-9a-f]{6}$/i;

/**
 * Z-243: so o contrato fechado da marca segue para o link. Nome vazio, cor
 * invalida ou chave desconhecida nao viram payload: a revista usa o padrao.
 */
export function normalizeSharedSelectionBranding(value: unknown): SharedSelectionBranding | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const source = value as Record<string, unknown>;
  const marca = typeof source.marca === 'string' ? source.marca.trim().slice(0, 80) : '';
  const paleta = Array.isArray(source.paleta)
    ? source.paleta
      .filter((cor): cor is string => typeof cor === 'string' && BRANDING_HEX.test(cor))
      .slice(0, 5)
      .map((cor) => cor.toLowerCase())
    : [];
  const principal = typeof source.principal === 'string' && BRANDING_HEX.test(source.principal) ? source.principal.toLowerCase() : '';
  const secundaria = typeof source.secundaria === 'string' && BRANDING_HEX.test(source.secundaria) ? source.secundaria.toLowerCase() : '';
  // Z-194: a chave do logo só existe com o consentimento marcado; sem ela a capa sai sem logotipo.
  const logo = typeof source.logo === 'string' && UUID_PATTERN.test(source.logo) ? source.logo.toLowerCase() : '';
  if (!marca && !paleta.length && !principal && !secundaria && !logo) return null;
  return {
    ...(marca ? { marca } : {}),
    ...(paleta.length ? { paleta } : {}),
    ...(principal ? { principal } : {}),
    ...(secundaria ? { secundaria } : {}),
    ...(logo ? { logo } : {}),
  };
}
export async function createPersistentSharedSelectionFromReferences(
  references: SharedSelectionItem[],
  branding?: SharedSelectionBranding | null,
  logoConsent = false,
): Promise<PersistentSharedSelection> {
  if (!references.length) throw new Error('Não há referências válidas para compartilhar.');
  const marca = normalizeSharedSelectionBranding(branding);
  const payload = await selectionApi<{ token?: string; managementToken?: string; expiresAt?: string; criadoPelaConta?: boolean }>({
    action: 'create',
    items: references,
    ...(marca ? { branding: marca } : {}),
    ...(logoConsent && marca?.logo ? { logoConsent: true } : {}),
  });
  if (!payload.token || !UUID_PATTERN.test(payload.token) || !payload.managementToken || !UUID_PATTERN.test(payload.managementToken) || !payload.expiresAt || Number.isNaN(Date.parse(payload.expiresAt))) {
    throw new Error('O serviço não confirmou um link válido.');
  }
  saveManagementToken(payload.token, payload.managementToken, payload.expiresAt);
  // Com a conta aberta o link já nasce ligado a ela; sem conta, liga no envio do pedido ou na entrada.
  if (payload.criadoPelaConta === true || safeLocalStorage()?.getItem(CUSTOMER_SESSION_STORAGE_KEY)) {
    void import('./linkOwnership').then(({ linkSelectionsToAccount }) => linkSelectionsToAccount()).catch(() => undefined);
  }
  return { token: payload.token, expiresAt: payload.expiresAt, url: persistentSelectionUrl(payload.token) };
}

export async function fetchPersistentSharedSelection(token: string): Promise<{
  items: SharedSelectionItem[];
  expiresAt: string;
  /** Z-176b: quando o instantaneo foi criado; o link nao se atualiza depois. */
  createdAt: string | null;
  /** Z-196: o link nasceu com a conta do cliente aberta (vinculo gravado no banco). */
  criadoPelaConta: boolean;
  branding: SharedSelectionBranding | null;
  /** Z-194: URL assinada e curta do logo autorizado, quando o link tem consentimento. */
  logoUrl?: string | null;
} | null> {
  if (!UUID_PATTERN.test(token)) return null;
  try {
    const payload = await selectionApi<{ items?: unknown; expiresAt?: string; createdAt?: unknown; branding?: unknown; logoUrl?: unknown; criadoPelaConta?: unknown }>({ action: 'read', token });
    const items = normalizeSharedSelectionItems(payload.items);
    if (!items.length) return null;
    // A URL do logo só passa se apontar para o caminho assinado do bucket de anexos do titular.
    const logoUrl = typeof payload.logoUrl === 'string'
      && /^https:\/\/[^\s"\\]+\/storage\/v1\/object\/sign\/customer-briefing-assets\/[^\s"\\]+$/.test(payload.logoUrl)
      ? payload.logoUrl
      : null;
    return {
      items,
      expiresAt: String(payload.expiresAt || ''),
      createdAt: typeof payload.createdAt === 'string' && !Number.isNaN(Date.parse(payload.createdAt)) ? payload.createdAt : null,
      // Z-196: vem do banco, nao do navegador; quem recebeu o link nunca ve isto como proprio.
      criadoPelaConta: payload.criadoPelaConta === true,
      branding: normalizeSharedSelectionBranding(payload.branding),
      ...(logoUrl ? { logoUrl } : {}),
    };
  } catch (error) {
    if (error instanceof SiteRpcError && error.code === 'shared_selection_not_found') return null;
    throw error;
  }
}

export async function revokePersistentSharedSelection(token: string): Promise<boolean> {
  const managementToken = managedSharedSelectionToken(token);
  if (!managementToken) throw new Error('Este dispositivo não possui a chave para revogar o link.');
  const payload = await selectionApi<{ revoked?: boolean }>({ action: 'revoke', token, managementToken });
  if (payload.revoked) {
    ephemeralManagementTokens.delete(token);
    try { safeLocalStorage()?.removeItem(`${MANAGED_LINK_PREFIX}${token}`); } catch { /* noop */ }
  }
  return Boolean(payload.revoked);
}

/**
 * Recompõe referências do catálogo atual sem esconder perdas parciais.
 * Produtos ausentes ficam separados para a interface orientar a revisão;
 * variantes ausentes preservam seu ID e não colapsam em "sem-cor".
 */
export function hydrateSharedSelectionDetails(payload: SharedSelectionItem[], products: CatalogProduct[]): SharedSelectionHydration {
  const productById = new Map(products.map((product) => [product.id, product]));
  const unavailableProductReferences: SharedSelectionItem[] = [];
  const unavailableVariantReferences: SharedSelectionItem[] = [];
  const items = normalizeQuoteItems(payload.flatMap((shared) => {
    const product = productById.get(shared.id);
    if (!product) {
      unavailableProductReferences.push(shared);
      return [];
    }
    const matchingColors = shared.v
      ? product.colors.filter((candidate) => candidate.variantId === shared.v)
      : shared.c
        ? product.colors.filter((candidate) => candidate.name.localeCompare(shared.c!, 'pt-BR', { sensitivity: 'base' }) === 0)
        : [];
    const color = matchingColors.length === 1 ? matchingColors[0] : undefined;
    const variantUnavailable = Boolean((shared.v || shared.c) && !color);
    if (variantUnavailable) unavailableVariantReferences.push(shared);
    return [{
      key: `${product.id}::${shared.v ? `variante-${shared.v}` : shared.c ? shared.c.toLocaleLowerCase('pt-BR') : color?.name?.toLocaleLowerCase('pt-BR') || 'sem-cor'}`,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      sku: product.sku,
      imageUrl: color?.imageUrl || product.imageUrl,
      minQuantity: product.minQuantity,
      quantity: clampQuoteQuantity(shared.q, product.minQuantity),
      ...(shared.v ? { variantId: shared.v } : color?.variantId ? { variantId: color.variantId } : {}),
      ...(color?.name ? { colorName: color.name, colorHex: color.hex } : shared.c ? { colorName: shared.c } : {}),
      ...(variantUnavailable ? { variantUnavailable: true } : {}),
      ...(shared.d === 'alternative' ? { decisionGroup: 'alternative' as const } : {}),
      ...(shared.k ? { kitGroupId: shared.k, kitName: shared.kn, kitQuantity: shared.kq, unitsPerKit: shared.ku } : {}),
      ...(shared.km ? { kitMessage: kitMessageFromReference(shared.km) } : {}),
    }];
  }));
  const invalidKitReferences = payload.filter((reference) => reference.k && !items.some((item) =>
    item.productId === reference.id && (item.variantId || '') === (reference.v || '')
    && (!reference.c || item.colorName?.localeCompare(reference.c, 'pt-BR', { sensitivity: 'base' }) === 0)
    && item.kitGroupId === reference.k && item.kitName === reference.kn
    && item.kitQuantity === reference.kq && item.unitsPerKit === reference.ku && item.quantity === reference.q));
  return { items, unavailableProductReferences, unavailableVariantReferences, invalidKitReferences };
}
