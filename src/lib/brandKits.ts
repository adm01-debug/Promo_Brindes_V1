import type { Json } from '../../shared/site-database.types';
import type { BrandKitDraft } from './brandKit';
import { uploadMyBriefingAsset } from './briefingAssets';
import { siteSupabase } from './siteSupabase';
import { runSiteRpc } from './siteRpc';

/** Mesmo limite da tabela site_private.customer_brand_kits (Z-239/Z-243). */
export const MAX_BRAND_KITS = 5;
export const BRAND_KIT_NAME_MAX = 80;

export interface BrandKitColors {
  /** Até 5 cores em hex, na ordem em que saíram do logo. */
  paleta: string[];
  principal: string | null;
  secundaria: string | null;
}

export interface SavedBrandKit {
  id: string;
  nome: string;
  cores: BrandKitColors;
  logoAssetId: string | null;
  consentAt: string | null;
  createdAt: string;
  updatedAt: string;
}

const HEX = /^#[0-9a-f]{6}$/i;

function client() {
  if (!siteSupabase) throw new Error('Entre na sua conta para guardar a marca.');
  return siteSupabase;
}

function rpcError(message?: string): Error {
  if (message?.includes('brand_kit_name_invalid')) return new Error('Dê um nome de até 80 caracteres para a marca.');
  if (message?.includes('brand_kit_colors_invalid')) return new Error('As cores não são válidas. Gere a paleta de novo.');
  if (message?.includes('brand_kit_logo_not_owned')) return new Error('Envie o logo de novo: o arquivo salvo não pertence a esta conta.');
  if (message?.includes('brand_kit_id_invalid')) return new Error('Não foi possível identificar a marca para apagar.');
  if (message?.includes('brand_kit_limit_reached')) return new Error(`Sua conta guarda até ${MAX_BRAND_KITS} marcas. Apague uma para salvar outra.`);
  if (message?.includes('brand_kit_rate_limited')) return new Error('Muitas gravações seguidas. Aguarde alguns minutos e tente de novo.');
  if (message?.includes('verified_email_required')) return new Error('Confirme seu e-mail para guardar a marca na conta.');
  if (message?.includes('authentication_required')) return new Error('Sua sessão expirou. Entre novamente.');
  return new Error('Não foi possível guardar a marca agora. Tente de novo.');
}

/** Chaves aceitas pelo servidor; nada além disso chega ao banco. */
function colorsFrom(value: unknown): BrandKitColors {
  const source = (value && typeof value === 'object' && !Array.isArray(value) ? value : {}) as Record<string, unknown>;
  const paleta = Array.isArray(source.paleta)
    ? source.paleta.filter((cor): cor is string => typeof cor === 'string' && HEX.test(cor)).slice(0, 5)
    : [];
  const slot = (cor: unknown) => (typeof cor === 'string' && HEX.test(cor) ? cor : null);
  return { paleta, principal: slot(source.principal), secundaria: slot(source.secundaria) };
}

function normalizeSavedKit(value: unknown): SavedBrandKit | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const item = value as Record<string, unknown>;
  if (typeof item.id !== 'string' || typeof item.nome !== 'string') return null;
  return {
    id: item.id,
    nome: item.nome,
    cores: colorsFrom(item.cores),
    logoAssetId: typeof item.logoAssetId === 'string' ? item.logoAssetId : null,
    consentAt: typeof item.consentAt === 'string' ? item.consentAt : null,
    createdAt: typeof item.createdAt === 'string' ? item.createdAt : '',
    updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : '',
  };
}

/** O RPC tipado recebe `Json`; este objeto tem exatamente as três chaves que a RPC valida. */
function kitColorsJson(cores: BrandKitColors): Json {
  return { paleta: cores.paleta, principal: cores.principal, secundaria: cores.secundaria };
}

/** A paleta do rascunho vai para o banco como cores do kit. */
export function colorsFromDraft(draft: BrandKitDraft | null): BrandKitColors {
  if (!draft) return { paleta: [], principal: null, secundaria: null };
  return {
    paleta: draft.palette.map((cor) => cor.hex).filter((hex) => HEX.test(hex)).slice(0, 5),
    principal: draft.primary && HEX.test(draft.primary.hex) ? draft.primary.hex : null,
    secundaria: draft.secondary && HEX.test(draft.secondary.hex) ? draft.secondary.hex : null,
  };
}

export function brandKitNameError(nome: string): string | null {
  const limpo = nome.trim();
  if (limpo.length < 1) return 'Dê um nome para a marca.';
  if (limpo.length > BRAND_KIT_NAME_MAX) return `Use até ${BRAND_KIT_NAME_MAX} caracteres.`;
  return null;
}

export async function listMyBrandKits(): Promise<SavedBrandKit[]> {
  const { data, error } = await runSiteRpc(client().rpc('list_my_brand_kits'));
  if (error) throw rpcError(error.message);
  const lista = Array.isArray(data) ? data : [];
  return lista.map(normalizeSavedKit).filter((kit): kit is SavedBrandKit => kit !== null);
}

/**
 * O logo do rascunho é PNG (o estúdio rasteriza antes de guardar), então ele
 * entra na biblioteca de anexos do titular como `logo` e o kit aponta para o id.
 */
async function uploadDraftLogo(draft: BrandKitDraft): Promise<string | null> {
  if (!draft.logoDataUrl) return null;
  const blob = await (await fetch(draft.logoDataUrl)).blob();
  const nomeBase = (draft.name || 'marca').trim().replace(/[^\w-]+/g, '-').slice(0, 60) || 'marca';
  const file = new File([blob], `${nomeBase}.png`, { type: 'image/png' });
  const asset = await uploadMyBriefingAsset(file, 'logo');
  return asset.id;
}

export interface SaveBrandKitInput {
  nome: string;
  draft: BrandKitDraft;
  /** Falso quando o logo já está na conta (evita enviar o mesmo PNG de novo). */
  uploadLogo?: boolean;
}

export async function saveMyBrandKit({ nome, draft, uploadLogo = true }: SaveBrandKitInput): Promise<SavedBrandKit> {
  const nomeError = brandKitNameError(nome);
  if (nomeError) throw new Error(nomeError);
  const logoAssetId = uploadLogo ? await uploadDraftLogo(draft) : null;
  const { data, error } = await runSiteRpc(client().rpc('save_my_brand_kit', {
    p_nome: nome.trim(),
    p_cores: kitColorsJson(colorsFromDraft(draft)),
    ...(logoAssetId ? { p_logo_asset_id: logoAssetId } : {}),
  }));
  if (error) throw rpcError(error.message);
  const kit = normalizeSavedKit(data);
  if (!kit) throw new Error('A marca não voltou com um identificador válido.');
  return kit;
}

export async function deleteMyBrandKit(id: string): Promise<boolean> {
  const { data, error } = await runSiteRpc(client().rpc('delete_my_brand_kit', { p_id: id }));
  if (error) throw rpcError(error.message);
  return data === true;
}


export interface BrandKitConsentRevoke {
  /** Quantas marcas guardadas foram apagadas pela retirada. */
  brandKitsDeleted: number;
  /** Quantos mockups feitos com essas marcas foram apagados. */
  mockupsDeleted: number;
  /** Quantos arquivos do Storage entraram na fila de apagamento. */
  storagePathsQueued: number;
}

/**
 * Z-253 (MG6/I21): retirada de consentimento do estúdio. Apaga as marcas e os
 * mockups do titular, enfileira logo e fotos para o Storage e registra o pedido
 * em subject_right_requests.
 */
export async function revokeMyBrandKitConsent(): Promise<BrandKitConsentRevoke> {
  const { data, error } = await runSiteRpc(client().rpc('revoke_my_brand_kit_consent'));
  if (error) throw rpcError(error.message);
  const fonte = (data && typeof data === 'object' && !Array.isArray(data) ? data : {}) as Record<string, unknown>;
  const contar = (valor: unknown) => (typeof valor === 'number' && Number.isFinite(valor) ? valor : 0);
  return {
    brandKitsDeleted: contar(fonte.brandKitsDeleted),
    mockupsDeleted: contar(fonte.mockupsDeleted),
    storagePathsQueued: contar(fonte.storagePathsQueued),
  };
}
