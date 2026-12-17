import type { SharedSelectionItem } from './sharedSelection';
import { siteSupabase } from './siteSupabase';
import { runSiteRpc } from './siteRpc';

/** Limites da tabela site_private.customer_magazines (Z-239/Z-249). */
export const MAX_MAGAZINES = 20;
export const MAGAZINE_NAME_MAX = 100;
export const MAGAZINE_ITEMS_MAX = 50;

/**
 * O link de selecao compartilhada aceita no maximo 8 itens
 * (create_site_shared_selection). A revista guarda ate 50 no snapshot; a partir de 8
 * itens ela continua na conta, mas sem link publico.
 */
export const MAGAZINE_LINK_ITEMS_MAX = 8;

/** Z-189: o link da revista abre o leitor publico, com o modelo na consulta. */
export function magazineLinkUrl(token: string, model = 'editorial', origin = window.location.origin): string {
  return `${origin}/revista/${encodeURIComponent(token)}?modelo=${encodeURIComponent(model)}`;
}

/** Os quatro modelos portados em Z-187; `template` e o numero usado no analytics. */
export const MAGAZINE_MODELS = [
  { id: 'editorial', label: 'Editorial', template: 0 },
  { id: 'grade', label: 'Grade de catalogo', template: 1 },
  { id: 'conjunto', label: 'Conjunto de presentes', template: 2 },
  { id: 'corporativo', label: 'Corporativo', template: 3 },
] as const;

export type MagazineModelId = (typeof MAGAZINE_MODELS)[number]['id'];

export function magazineModel(id: string): { id: string; label: string; template: number } {
  return MAGAZINE_MODELS.find((modelo) => modelo.id === id) ?? { id, label: id, template: 0 };
}

export interface MagazineBranding {
  marca: string | null;
  paleta: string[];
  principal: string | null;
  secundaria: string | null;
}

export interface SavedMagazine {
  id: string;
  nome: string;
  modelo: string;
  openCount: number;
  /** Z-249: instante da abertura mais recente do link; nulo enquanto ninguém abriu. */
  lastOpenAt: string | null;
  /** Z-203: aberturas do link por dia (`YYYY-MM-DD`, America/Sao_Paulo). */
  openDays: Record<string, number>;
  itemCount: number;
  hasLink: boolean;
  linkToken: string | null;
  branding: MagazineBranding;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

const HEX = /^#[0-9a-f]{6}$/i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ITEM_KEYS = new Set(['id', 'q', 'v', 'c', 'd', 'k', 'kn', 'kq', 'ku']);

function client() {
  if (!siteSupabase) throw new Error('Entre na sua conta para guardar a revista.');
  return siteSupabase;
}

function rpcError(message?: string): Error {
  if (message?.includes('magazine_name_invalid')) return new Error(`D? um nome de at? ${MAGAZINE_NAME_MAX} caracteres para a revista.`);
  if (message?.includes('magazine_model_invalid')) return new Error('Escolha um dos modelos de revista dispon?veis.');
  if (message?.includes('magazine_items_invalid')) return new Error(`A revista precisa de 1 a ${MAGAZINE_ITEMS_MAX} produtos v?lidos.`);
  if (message?.includes('magazine_branding_invalid')) return new Error('A marca aplicada ? revista n?o ? v?lida. Gere a paleta de novo no est?dio.');
  if (message?.includes('magazine_token_invalid')) return new Error('O link desta revista n?o ? v?lido.');
  if (message?.includes('magazine_limit_reached')) return new Error(`Sua conta guarda at? ${MAX_MAGAZINES} revistas ativas. Arquive ou exclua uma para criar outra.`);
  if (message?.includes('magazine_rate_limited')) return new Error('Muitas grava??es seguidas. Aguarde alguns minutos e tente de novo.');
  if (message?.includes('verified_email_required')) return new Error('Confirme seu e-mail para guardar a revista na conta.');
  if (message?.includes('authentication_required')) return new Error('Sua sess?o expirou. Entre novamente.');
  return new Error('N?o foi poss?vel guardar a revista agora. Tente de novo.');
}

export function magazineNameError(nome: string): string | null {
  const limpo = nome.trim();
  if (!limpo) return 'D? um nome para a revista.';
  if (limpo.length > MAGAZINE_NAME_MAX) return `O nome da revista vai at? ${MAGAZINE_NAME_MAX} caracteres.`;
  return null;
}

/** Copia so as chaves que o servidor aceita, sem preco nem estoque. */
export function magazineItemsFrom(references: readonly SharedSelectionItem[]): SharedSelectionItem[] {
  const vistos = new Set<string>();
  const itens: SharedSelectionItem[] = [];
  for (const referencia of references) {
    if (itens.length >= MAGAZINE_ITEMS_MAX) break;
    if (!referencia || typeof referencia.id !== 'string' || !UUID.test(referencia.id)) continue;
    const quantidade = Number(referencia.q);
    if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > 999999) continue;
    const chave = `${referencia.id.toLowerCase()}:${referencia.v ?? ''}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    const item: Record<string, unknown> = { id: referencia.id.toLowerCase(), q: quantidade };
    for (const [chaveCampo, valor] of Object.entries(referencia as unknown as Record<string, unknown>)) {
      if (!ITEM_KEYS.has(chaveCampo) || chaveCampo === 'id' || chaveCampo === 'q') continue;
      if (valor != null) item[chaveCampo] = valor;
    }
    itens.push(item as unknown as SharedSelectionItem);
  }
  return itens;
}

function brandingFrom(value: unknown): MagazineBranding {
  const source = (value && typeof value === 'object' && !Array.isArray(value) ? value : {}) as Record<string, unknown>;
  const slot = (cor: unknown) => (typeof cor === 'string' && HEX.test(cor) ? cor : null);
  return {
    marca: typeof source.marca === 'string' && source.marca.trim() ? source.marca.trim().slice(0, 80) : null,
    paleta: Array.isArray(source.paleta)
      ? source.paleta.filter((cor): cor is string => typeof cor === 'string' && HEX.test(cor)).slice(0, 5)
      : [],
    principal: slot(source.principal),
    secundaria: slot(source.secundaria),
  };
}

/** Z-203: só dias válidos e contagem inteira positiva; o resto é descartado. */
function normalizeOpenDays(value: unknown): Record<string, number> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const dias: Record<string, number> = {};
  for (const [dia, total] of Object.entries(value as Record<string, unknown>)) {
    const quantidade = Number(total);
    if (/^\d{4}-\d{2}-\d{2}$/.test(dia) && Number.isFinite(quantidade) && quantidade > 0) dias[dia] = Math.trunc(quantidade);
  }
  return dias;
}

function normalizeMagazine(value: unknown): SavedMagazine | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const item = value as Record<string, unknown>;
  if (typeof item.id !== 'string' || typeof item.nome !== 'string' || typeof item.modelo !== 'string') return null;
  return {
    id: item.id,
    nome: item.nome,
    modelo: item.modelo,
    openCount: Number(item.openCount ?? 0) || 0,
    lastOpenAt: typeof item.lastOpenAt === 'string' && item.lastOpenAt ? item.lastOpenAt : null,
    openDays: normalizeOpenDays(item.openDays),
    itemCount: Number(item.itemCount ?? 0) || 0,
    hasLink: item.hasLink === true,
    linkToken: typeof item.linkToken === 'string' && UUID.test(item.linkToken) ? item.linkToken : null,
    branding: brandingFrom(item.branding),
    archived: item.archived === true,
    createdAt: String(item.createdAt ?? ''),
    updatedAt: String(item.updatedAt ?? ''),
  };
}

export async function listMyMagazines(includeArchived = false): Promise<SavedMagazine[]> {
  const { data, error } = await runSiteRpc(client().rpc('list_my_magazines', { p_include_archived: includeArchived }));
  if (error) throw rpcError(error.message);
  if (!Array.isArray(data)) return [];
  return data.map(normalizeMagazine).filter((revista): revista is SavedMagazine => revista !== null);
}

export interface SaveMagazineInput {
  nome: string;
  modelo: MagazineModelId;
  items: SharedSelectionItem[];
  branding: MagazineBranding;
  selectionToken?: string | null;
}

export async function saveMyMagazine({ nome, modelo, items, branding, selectionToken }: SaveMagazineInput): Promise<SavedMagazine> {
  const nomeError = magazineNameError(nome);
  if (nomeError) throw new Error(nomeError);
  const itens = magazineItemsFrom(items);
  if (!itens.length) throw new Error('Escolha uma sele??o com produtos para montar a revista.');
  const { data, error } = await runSiteRpc(client().rpc('save_my_magazine', {
    p_nome: nome.trim(),
    p_modelo: modelo,
    p_items: itens as unknown as never,
    p_branding: branding as unknown as never,
    ...(selectionToken ? { p_selection_token: selectionToken } : {}),
  }));
  if (error) throw rpcError(error.message);
  const revista = normalizeMagazine(data);
  if (!revista) throw new Error('A revista n?o voltou com um identificador v?lido.');
  return revista;
}

export async function duplicateMyMagazine(id: string): Promise<SavedMagazine | null> {
  const { data, error } = await runSiteRpc(client().rpc('duplicate_my_magazine', { p_id: id }));
  if (error) throw rpcError(error.message);
  return normalizeMagazine(data);
}

export async function setMyMagazineArchived(id: string, archived: boolean): Promise<boolean> {
  const { data, error } = await runSiteRpc(client().rpc('set_my_magazine_archived', { p_id: id, p_archived: archived }));
  if (error) throw rpcError(error.message);
  return data === true;
}

export async function deleteMyMagazine(id: string): Promise<boolean> {
  const { data, error } = await runSiteRpc(client().rpc('delete_my_magazine', { p_id: id }));
  if (error) throw rpcError(error.message);
  return data === true;
}
