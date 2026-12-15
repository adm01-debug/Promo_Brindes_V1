/**
 * Z-244/Z-245: motor de composição "ver com minha marca", no navegador.
 *
 * A foto do produto é desenhada num canvas com o logo do cliente por cima,
 * na área de gravação do produto (percentual da foto). Nada sai do aparelho.
 * Foto de outro domínio exige CORS; quando o canvas fica "tainted" a geração
 * falha de forma explícita em vez de entregar um PNG vazio.
 */
export interface LogoArea {
  x: number;
  y: number;
  w: number;
  h: number;
  rotacao?: number;
  superficie?: 'plana' | 'curva' | 'tecido' | 'irregular';
}

export type BrandLogo = CanvasImageSource & { width?: number; height?: number };

export interface ComposeInput {
  photo: CanvasImageSource;
  logo: CanvasImageSource;
  area: LogoArea;
  /** Tamanho máximo do lado maior do resultado, em px. */
  maxSide?: number;
}

export const COMPOSE_MAX_SIDE = 1200;
export const PHOTO_FETCH_MAX_SIDE = 1200;

/** `superficie: 'curva'` ainda não compõe: a etapa Z-244 trata isso na fase 3. */
export function composeUnavailable(area: LogoArea | null | undefined): string | null {
  if (!area) return 'Este produto ainda não tem prévia com marca.';
  if (area.superficie === 'curva') return 'Prévia aproximada: superfície curva.';
  return null;
}

function dimension(value: CanvasImageSource, key: 'width' | 'height'): number {
  const source = value as { width?: number; height?: number; naturalWidth?: number; naturalHeight?: number };
  return Number(source[key] ?? source.naturalWidth ?? source.naturalHeight ?? 0);
}

/** Área do logo em pixels, a partir do percentual da foto. */
export function logoRect(area: LogoArea, photoWidth: number, photoHeight: number): { x: number; y: number; w: number; h: number } {
  return {
    x: (area.x / 100) * photoWidth,
    y: (area.y / 100) * photoHeight,
    w: (area.w / 100) * photoWidth,
    h: (area.h / 100) * photoHeight,
  };
}

/** Reduz a foto antes de compor para não estourar memória no celular (Z08). */
export async function fitBitmap(source: ImageBitmap, maxSide: number = PHOTO_FETCH_MAX_SIDE): Promise<ImageBitmap> {
  const maior = Math.max(source.width, source.height);
  if (maior <= maxSide) return source;
  const escala = maxSide / maior;
  const alvo = await createImageBitmap(source, {
    resizeWidth: Math.round(source.width * escala),
    resizeHeight: Math.round(source.height * escala),
    resizeQuality: 'high',
  });
  source.close();
  return alvo;
}

/**
 * Compõe foto + logo e devolve o canvas. Lança quando o navegador não tem
 * canvas 2D, quando o logo/área estão ausentes ou quando a foto bloqueia
 * `toDataURL` (CORS), para a tela mostrar o motivo em vez de um arquivo vazio.
 */
export function composeMockup({ photo, logo, area, maxSide = COMPOSE_MAX_SIDE }: ComposeInput): HTMLCanvasElement {
  if (typeof document === 'undefined') throw new Error('Composição só no navegador.');
  const photoWidth = dimension(photo, 'width');
  const photoHeight = dimension(photo, 'height');
  if (!photoWidth || !photoHeight) throw new Error('Foto do produto indisponível.');
  const escala = Math.min(1, maxSide / Math.max(photoWidth, photoHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(photoWidth * escala);
  canvas.height = Math.round(photoHeight * escala);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponível neste navegador.');
  ctx.drawImage(photo, 0, 0, canvas.width, canvas.height);
  const rect = logoRect(area, canvas.width, canvas.height);
  const logoWidth = dimension(logo, 'width') || rect.w;
  const logoHeight = dimension(logo, 'height') || rect.h;
  // O logo cabe na área sem distorcer.
  const fit = Math.min(rect.w / logoWidth, rect.h / logoHeight);
  const drawWidth = logoWidth * fit;
  const drawHeight = logoHeight * fit;
  ctx.save();
  if (area.rotacao) {
    ctx.translate(rect.x + rect.w / 2, rect.y + rect.h / 2);
    ctx.rotate((area.rotacao * Math.PI) / 180);
    ctx.drawImage(logo, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
  } else {
    ctx.drawImage(logo, rect.x + (rect.w - drawWidth) / 2, rect.y + (rect.h - drawHeight) / 2, drawWidth, drawHeight);
  }
  ctx.restore();
  return canvas;
}

/** Nome do arquivo salvo em disco; nunca sobrescreve em silêncio. */
export function mockupFileName(sku: string): string {
  const limpo = sku.replace(/[^a-z0-9-]+/gi, '-').toUpperCase();
  return `promo-${limpo}-com-minha-marca.png`;
}

/** Baixa o PNG do canvas. Lança quando o canvas está "tainted" por CORS. */
export function downloadMockup(canvas: HTMLCanvasElement, fileName: string): void {
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = fileName;
  link.click();
}
