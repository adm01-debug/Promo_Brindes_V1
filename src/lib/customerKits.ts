import type { SharedSelectionItem } from './sharedSelection';
import { siteSupabase } from './siteSupabase';
import { runSiteRpc } from './siteRpc';

/** Limites da tabela site_private.customer_kits e das RPCs de Z-248. */
export const MAX_KITS = 20;
export const KIT_NAME_MAX = 100;
export const KIT_ITEMS_MAX = 50;
export const KIT_BOX_MAX = 80;
export const KIT_MESSAGE_MAX = 500;

/** O link de selecao compartilhada aceita no maximo 8 itens. */
export const KIT_LINK_ITEMS_MAX = 8;

/** Item do snapshot: a referencia da selecao mais `u` (unidades por kit). */
export interface SavedKitItem extends SharedSelectionItem {
  /** Quantas unidades deste produto entram em cada kit montado (Z-174). */
  u?: number;
}

export interface KitIdentity {
  tag: string | null;
  cor: string | null;
  icone: string | null;
}

export interface SavedKit {
  id: string;
  nome: string;
  itemCount: number;
  items: SavedKitItem[];
  identity: KitIdentity;
  box: string | null;
  mensagem: string | null;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

const HEX = /^#[0-9a-f]{6}$/i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ITEM_KEYS = new Set(['id', 'q', 'u', 'v', 'c', 'd', 'k', 'kn', 'kq', 'ku', 'km']);

function client() {
  if (!siteSupabase) throw new Error('Entre na sua conta para guardar kits.');
  return siteSupabase;
}

function rpcError(message?: string): Error {
  if (message?.includes('kit_name_invalid')) return new Error(`Dê um nome de até ${KIT_NAME_MAX} caracteres para o kit.`);
  if (message?.includes('kit_items_invalid')) return new Error(`O kit precisa de 1 a ${KIT_ITEMS_MAX} produtos válidos.`);
  if (message?.includes('kit_identity_invalid')) return new Error('A identidade do kit não é válida. Revise a tag, a cor e o ícone.');
  if (message?.includes('kit_box_invalid')) return new Error(`O nome da caixa vai até ${KIT_BOX_MAX} caracteres.`);
  if (message?.includes('kit_message_invalid')) return new Error(`A mensagem da caixa vai até ${KIT_MESSAGE_MAX} caracteres.`);
  if (message?.includes('kit_id_invalid')) return new Error('Este kit não foi encontrado. Recarregue a página.');
  if (message?.includes('kit_limit_reached')) return new Error(`Sua conta guarda até ${MAX_KITS} kits ativos. Arquive ou exclua um para criar outro.`);
  if (message?.includes('kit_rate_limited')) return new Error('Muitas gravações seguidas. Aguarde alguns minutos e tente de novo.');
  if (message?.includes('verified_email_required')) return new Error('Confirme seu e-mail para guardar kits na conta.');
  if (message?.includes('authentication_required')) return new Error('Sua sessão expirou. Entre novamente.');
  return new Error('Não foi possível guardar o kit agora. Tente de novo.');
}

export function kitNameError(nome: string): string | null {
  const limpo = nome.trim();
  if (!limpo) return 'Dê um nome para o kit.';
  if (limpo.length > KIT_NAME_MAX) return `O nome do kit vai até ${KIT_NAME_MAX} caracteres.`;
  return null;
}

/** Copia so as chaves que o servidor aceita, sem preco nem estoque. */
export function kitItemsFrom(references: readonly SavedKitItem[]): SavedKitItem[] {
  const vistos = new Set<string>();
  const itens: SavedKitItem[] = [];
  for (const referencia of references) {
    if (itens.length >= KIT_ITEMS_MAX) break;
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
    itens.push(item as unknown as SavedKitItem);
  }
  return itens;
}

function identityFrom(value: unknown): KitIdentity {
  const source = (value && typeof value === 'object' && !Array.isArray(value) ? value : {}) as Record<string, unknown>;
  const texto = (campo: unknown, max: number) =>
    (typeof campo === 'string' && campo.trim() ? campo.trim().slice(0, max) : null);
  return {
    tag: texto(source.tag, 40),
    cor: typeof source.cor === 'string' && HEX.test(source.cor) ? source.cor : null,
    icone: typeof source.icone === 'string' && /^[a-z0-9-]{1,40}$/.test(source.icone) ? source.icone : null,
  };
}

function normalizeKit(value: unknown): SavedKit | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const item = value as Record<string, unknown>;
  if (typeof item.id !== 'string' || typeof item.nome !== 'string') return null;
  const items = Array.isArray(item.items) ? kitItemsFrom(item.items as SavedKitItem[]) : [];
  return {
    id: item.id,
    nome: item.nome,
    itemCount: Number(item.itemCount ?? items.length) || 0,
    items,
    identity: identityFrom(item.identity),
    box: typeof item.box === 'string' && item.box.trim() ? item.box.trim() : null,
    mensagem: typeof item.mensagem === 'string' && item.mensagem.trim() ? item.mensagem.trim() : null,
    archived: item.archived === true,
    createdAt: String(item.createdAt ?? ''),
    updatedAt: String(item.updatedAt ?? ''),
  };
}

export async function listMyKits(includeArchived = false): Promise<SavedKit[]> {
  const { data, error } = await runSiteRpc(client().rpc('list_my_kits', { p_include_archived: includeArchived }));
  if (error) throw rpcError(error.message);
  if (!Array.isArray(data)) return [];
  return data.map(normalizeKit).filter((kit): kit is SavedKit => kit !== null);
}

export interface SaveKitInput {
  nome: string;
  items: SavedKitItem[];
  identity?: KitIdentity;
  box?: string | null;
  mensagem?: string | null;
}

export async function saveMyKit({ nome, items, identity, box, mensagem }: SaveKitInput): Promise<SavedKit> {
  const nomeError = kitNameError(nome);
  if (nomeError) throw new Error(nomeError);
  const itens = kitItemsFrom(items);
  if (!itens.length) throw new Error('Monte o kit com pelo menos 1 produto para guardar na conta.');
  const { data, error } = await runSiteRpc(client().rpc('save_my_kit', {
    p_nome: nome.trim(),
    p_items: itens as unknown as never,
    p_identity: (identity ?? {}) as unknown as never,
    p_box: box?.trim() || undefined,
    p_mensagem: mensagem?.trim() || undefined,
  }));
  if (error) throw rpcError(error.message);
  const kit = normalizeKit(data);
  if (!kit) throw new Error('O kit não voltou com um identificador válido.');
  return kit;
}

export async function duplicateMyKit(id: string): Promise<SavedKit | null> {
  const { data, error } = await runSiteRpc(client().rpc('duplicate_my_kit', { p_id: id }));
  if (error) throw rpcError(error.message);
  return normalizeKit(data);
}

export async function setMyKitArchived(id: string, archived: boolean): Promise<boolean> {
  const { data, error } = await runSiteRpc(client().rpc('set_my_kit_archived', { p_id: id, p_archived: archived }));
  if (error) throw rpcError(error.message);
  return data === true;
}

export async function deleteMyKit(id: string): Promise<boolean> {
  const { data, error } = await runSiteRpc(client().rpc('delete_my_kit', { p_id: id }));
  if (error) throw rpcError(error.message);
  return data === true;
}
