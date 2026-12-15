import { getLocal, removeLocal, setLocal } from './localStore';
import { extractPalette, type PaletteColor } from './image/palette';
import { whiteToAlphaCanvas } from './image/whiteToAlpha';

const STORAGE_KEY = 'brand-kit-draft';

/**
 * Z-240: o rascunho da marca e local ate existir conta. O logo e reduzido antes
 * de guardar porque o armazenamento do navegador e compartilhado com selecoes e
 * rascunhos de orcamento: 2 MB de PNG original ocupariam a cota inteira.
 */
const MAX_STORED_EDGE = 512;

/** O consentimento e o que autoriza guardar o logo; sem ele nada e gravado. */
export const LOGO_MAX_BYTES = 2 * 1024 * 1024;
export const LOGO_ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/svg+xml'] as const;

export interface BrandKitSwatch {
  hex: string;
  /** Rotulo de contraste vindo da paleta (Z-242). */
  contrast: PaletteColor['contrast'];
}

export interface BrandKitDraft {
  name: string;
  logoDataUrl: string;
  logoWidth: number;
  logoHeight: number;
  /** Z-241: fundo branco removido ou o original preservado. */
  backgroundRemoved: boolean;
  /** Z-242: ate 5 cores com o contraste conferido contra branco e preto. */
  palette: PaletteColor[];
  primary: BrandKitSwatch | null;
  secondary: BrandKitSwatch | null;
  /** Declaracao de que a marca pode ser usada (G11). */
  rightsDeclared: boolean;
  savedAt: string;
}

export type LogoRejection = 'tipo' | 'tamanho' | 'consentimento' | 'direitos';

export const logoRejectionMessage: Record<LogoRejection, string> = {
  tipo: 'Use um arquivo PNG, JPG ou SVG.',
  tamanho: 'O arquivo passa de 2 MB. Reduza a imagem e envie de novo.',
  consentimento: 'Marque a autorizacao para guardar o logo antes de continuar.',
  direitos: 'Confirme que voce tem o direito de usar esta marca.',
};

export function readBrandKitDraft(): BrandKitDraft | null {
  const raw = getLocal(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as BrandKitDraft;
    if (typeof parsed?.logoDataUrl !== 'string' || !parsed.logoDataUrl.startsWith('data:image/')) return null;
    return {
      name: typeof parsed.name === 'string' ? parsed.name.slice(0, 60) : '',
      logoDataUrl: parsed.logoDataUrl,
      logoWidth: Number(parsed.logoWidth) || 0,
      logoHeight: Number(parsed.logoHeight) || 0,
      backgroundRemoved: Boolean(parsed.backgroundRemoved),
      palette: Array.isArray(parsed.palette) ? parsed.palette : [],
      primary: parsed.primary?.hex ? parsed.primary : null,
      secondary: parsed.secondary?.hex ? parsed.secondary : null,
      rightsDeclared: Boolean(parsed.rightsDeclared),
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : '',
    };
  } catch {
    return null;
  }
}

export function writeBrandKitDraft(draft: BrandKitDraft | null): boolean {
  if (!draft) {
    removeLocal(STORAGE_KEY);
    return true;
  }
  try {
    setLocal(STORAGE_KEY, JSON.stringify(draft));
    return true;
  } catch {
    // Cota estourada nao pode derrubar a tela: a pessoa segue sem o rascunho.
    return false;
  }
}

export function draftIsComplete(draft: BrandKitDraft | null): boolean {
  return Boolean(draft?.logoDataUrl && draft.primary && draft.rightsDeclared);
}

/** Z-236/Z-240: quem ja tem logo guardado nao recebe o convite de conta de novo. */
export function hasSavedBrandKit(): boolean {
  return Boolean(readBrandKitDraft());
}

export function logoRejection(file: { type: string; size: number }, consent: boolean, rights: boolean): LogoRejection | null {
  if (!(LOGO_ACCEPTED_TYPES as readonly string[]).includes(file.type)) return 'tipo';
  if (file.size > LOGO_MAX_BYTES) return 'tamanho';
  if (!consent) return 'consentimento';
  if (!rights) return 'direitos';
  return null;
}

function shrinkToDataUrl(canvas: HTMLCanvasElement): { dataUrl: string; width: number; height: number } {
  const longEdge = Math.max(canvas.width, canvas.height);
  if (longEdge <= MAX_STORED_EDGE) {
    return { dataUrl: canvas.toDataURL('image/png'), width: canvas.width, height: canvas.height };
  }
  const scale = MAX_STORED_EDGE / longEdge;
  const small = document.createElement('canvas');
  small.width = Math.round(canvas.width * scale);
  small.height = Math.round(canvas.height * scale);
  const ctx = small.getContext('2d');
  if (!ctx) return { dataUrl: canvas.toDataURL('image/png'), width: canvas.width, height: canvas.height };
  ctx.drawImage(canvas, 0, 0, small.width, small.height);
  return { dataUrl: small.toDataURL('image/png'), width: small.width, height: small.height };
}

/** Z-244: fonte maior que isto é reduzida antes de qualquer pixel ser lido. */
const MAX_SOURCE_EDGE = 1200;

interface Drawable {
  image: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

/**
 * SVG nunca é guardado nem renderizado cru (I04): vira bitmap aqui, no canvas.
 * `createImageBitmap` não decodifica SVG em todos os navegadores, então o
 * caminho do SVG carrega por uma tag de imagem com URL temporária, revogada no fim.
 */
async function loadDrawable(file: Blob): Promise<Drawable> {
  if (file.type === 'image/svg+xml') {
    const url = URL.createObjectURL(file);
    try {
      const element = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new globalThis.Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('SVG inválido'));
        image.src = url;
      });
      // SVG sem largura declarada chega com 0: 512 é o tamanho de trabalho.
      return {
        image: element,
        width: element.naturalWidth || 512,
        height: element.naturalHeight || 512,
        release: () => URL.revokeObjectURL(url),
      };
    } catch (error) {
      URL.revokeObjectURL(url);
      throw error;
    }
  }
  const bitmap = await createImageBitmap(file);
  return { image: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close?.() };
}

export interface LogoAnalysis {
  draft: BrandKitDraft;
  /** Pixels que virariam transparentes com o limiar atual (prévia do antes/depois). */
  pixelsRemoved: number;
  totalPixels: number;
}

/**
 * Z-240: qualquer imagem é rasterizada num canvas antes de qualquer
 * armazenamento (SVG cru nunca é guardado nem renderizado, I04).
 * Z-241: o mesmo canvas passa pela remoção de fundo quando há limiar.
 * Z-242: a paleta sai do canvas corrigido.
 */
export async function analyzeLogo(
  file: Blob,
  options: { threshold: number | null; rightsDeclared: boolean },
): Promise<LogoAnalysis> {
  const drawable = await loadDrawable(file);
  try {
    const scale = Math.min(1, MAX_SOURCE_EDGE / Math.max(drawable.width, drawable.height));
    const source = document.createElement('canvas');
    source.width = Math.max(1, Math.round(drawable.width * scale));
    source.height = Math.max(1, Math.round(drawable.height * scale));
    const ctx = source.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D não disponível');
    // Fundo branco primeiro: PNG transparente e JPG opaco chegam ao mesmo ponto.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, source.width, source.height);
    ctx.drawImage(drawable.image, 0, 0, source.width, source.height);

    const useCorrection = options.threshold !== null;
    const corrected = useCorrection ? whiteToAlphaCanvas(source, { threshold: options.threshold ?? 245 }) : null;
    const composed = corrected?.canvas ?? source;
    const { colors } = extractPalette(composed, 5);
    const stored = shrinkToDataUrl(composed);
    const draft: BrandKitDraft = {
      name: '',
      logoDataUrl: stored.dataUrl,
      logoWidth: stored.width,
      logoHeight: stored.height,
      backgroundRemoved: useCorrection,
      palette: colors,
      primary: colors[0] ? { hex: colors[0].hex, contrast: colors[0].contrast } : null,
      secondary: colors[1] ? { hex: colors[1].hex, contrast: colors[1].contrast } : null,
      rightsDeclared: options.rightsDeclared,
      savedAt: new Date().toISOString(),
    };
    return {
      draft,
      pixelsRemoved: corrected?.pixelsRemoved ?? 0,
      totalPixels: corrected?.totalPixels ?? source.width * source.height,
    };
  } finally {
    drawable.release();
  }
}

/**
 * Z-245: de onde o logo da marca sai para compor a previa. Sem conta, usa o
 * rascunho local (data URL, nunca sai do aparelho). Com conta, assina o blob
 * do titular pelo mesmo bucket privado dos anexos.
 */
export async function brandLogoSource(marca: { id: string | null; logoAssetId: string | null; logoDataUrl: string | null } | null | undefined): Promise<string | null> {
  if (!marca) return null;
  if (marca.logoDataUrl) return marca.logoDataUrl;
  if (!marca.id || !marca.logoAssetId) return null;
  const { BRIEFING_ASSET_BUCKET, listMyBriefingAssets } = await import('./briefingAssets');
  const { siteSupabase } = await import('./siteSupabase');
  const supabase = siteSupabase;
  if (!supabase) return null;
  const assets = await listMyBriefingAssets();
  const asset = assets.find((item) => item.id === marca.logoAssetId);
  if (!asset) return null;
  const { data, error } = await supabase.storage.from(BRIEFING_ASSET_BUCKET).createSignedUrl(asset.path, 600);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}
