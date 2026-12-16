import { siteSupabase } from './siteSupabase';
import { runSiteRpc } from './siteRpc';
import type { LogoArea } from './mockup/compose';

/** Limites da tabela site_private.customer_mockups e da RPC save_my_mockup (Z-247). */
export const MOCKUP_LIMIT = 50;
export const MOCKUP_SKU_MAX = 80;

export interface SavedMockup {
  id: string;
  sku: string;
  area: LogoArea;
  logoAssetId: string | null;
  imageAssetId: string;
  /** Caminho no bucket privado; a URL assinada é pedida na hora de mostrar. */
  imagePath: string | null;
  /** `false` quando a imagem já saiu na retenção — o card avisa e some a prévia. */
  imageAvailable: boolean;
  createdAt: string;
}

function client() {
  if (!siteSupabase) throw new Error('Entre na sua conta para guardar mockups.');
  return siteSupabase;
}

function rpcError(message?: string): Error {
  if (message?.includes('mockup_sku_invalid')) return new Error('Não foi possível identificar o produto desta prévia.');
  if (message?.includes('mockup_area_invalid')) return new Error('A área da marca nesta foto não é válida. Gere a prévia de novo.');
  if (message?.includes('mockup_image_not_owned')) return new Error('A imagem desta prévia não está mais na sua conta. Gere de novo.');
  if (message?.includes('mockup_logo_not_owned')) return new Error('O logo desta prévia não está mais na sua conta.');
  if (message?.includes('mockup_limit_reached')) return new Error(`Você chegou a ${MOCKUP_LIMIT} mockups. Apague um para guardar outro.`);
  if (message?.includes('mockup_rate_limited')) return new Error('Aguarde alguns minutos e tente de novo.');
  if (message?.includes('mockup_id_invalid')) return new Error('Este mockup não foi encontrado. Recarregue a página.');
  if (message?.includes('verified_email_required')) return new Error('Confirme seu e-mail para guardar mockups na conta.');
  if (message?.includes('authentication_required')) return new Error('Sua sessão expirou. Entre de novo para continuar.');
  return new Error('Não foi possível concluir agora. Tente de novo em instantes.');
}

function normalizeArea(value: unknown): LogoArea | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const numero = (chave: string) => (typeof raw[chave] === 'number' && Number.isFinite(raw[chave]) ? (raw[chave] as number) : null);
  const x = numero('x');
  const y = numero('y');
  const w = numero('w');
  const h = numero('h');
  if (x === null || y === null || w === null || h === null || w <= 0 || h <= 0) return null;
  const area: LogoArea = { x, y, w, h };
  const rotacao = numero('rotacao');
  if (rotacao !== null) area.rotacao = rotacao;
  const superficie = raw.superficie;
  if (superficie === 'plana' || superficie === 'curva' || superficie === 'tecido' || superficie === 'irregular') {
    area.superficie = superficie;
  }
  return area;
}

function normalizeMockup(value: unknown): SavedMockup | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const item = value as Record<string, unknown>;
  const area = normalizeArea(item.area);
  if (typeof item.id !== 'string' || typeof item.sku !== 'string' || !area) return null;
  return {
    id: item.id,
    sku: item.sku,
    area,
    logoAssetId: typeof item.logoAssetId === 'string' ? item.logoAssetId : null,
    imageAssetId: typeof item.imageAssetId === 'string' ? item.imageAssetId : '',
    imagePath: typeof item.imageUrl === 'string' ? item.imageUrl : null,
    imageAvailable: item.imageAvailable !== false,
    createdAt: String(item.createdAt ?? ''),
  };
}

export async function listMyMockups(): Promise<SavedMockup[]> {
  const { data, error } = await runSiteRpc(client().rpc('list_my_mockups'));
  if (error) throw rpcError(error.message);
  const items = data && typeof data === 'object' && !Array.isArray(data)
    ? (data as { items?: unknown }).items
    : data;
  if (!Array.isArray(items)) return [];
  return items.map(normalizeMockup).filter((mockup): mockup is SavedMockup => mockup !== null);
}

export interface SaveMockupInput {
  sku: string;
  area: LogoArea;
  imageAssetId: string;
  logoAssetId?: string | null;
  /** Preenchido quando a pessoa pede "refazer com o logo novo" (I16). */
  id?: string | null;
}

export async function saveMyMockup({ sku, area, imageAssetId, logoAssetId, id }: SaveMockupInput): Promise<SavedMockup> {
  const codigo = sku.trim();
  if (!codigo || codigo.length > MOCKUP_SKU_MAX) throw new Error('Não foi possível identificar o produto desta prévia.');
  if (!imageAssetId) throw new Error('Gere a prévia de novo para guardar.');
  const { data, error } = await runSiteRpc(client().rpc('save_my_mockup', {
    p_sku: codigo,
    p_area: area as unknown as never,
    p_image_asset_id: imageAssetId,
    p_logo_asset_id: logoAssetId ?? undefined,
    p_id: id ?? undefined,
  }));
  if (error) throw rpcError(error.message);
  const mockup = normalizeMockup(data);
  if (!mockup) throw new Error('O mockup não voltou com um identificador válido.');
  return mockup;
}

export async function deleteMyMockup(id: string): Promise<boolean> {
  const { data, error } = await runSiteRpc(client().rpc('delete_my_mockup', { p_id: id }));
  if (error) throw rpcError(error.message);
  return data === true;
}

/** URL assinada por 10 min para a imagem composta no bucket privado de anexos. */
export async function mockupImageUrl(mockup: Pick<SavedMockup, 'imagePath' | 'imageAvailable'>): Promise<string | null> {
  if (!mockup.imageAvailable || !mockup.imagePath) return null;
  const { BRIEFING_ASSET_BUCKET } = await import('./briefingAssets');
  const { data, error } = await client().storage.from(BRIEFING_ASSET_BUCKET).createSignedUrl(mockup.imagePath, 600);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}
