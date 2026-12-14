/**
 * Z-242 · Cores do logo sem IA (plano-z bloco I)
 *
 * Extrai até 5 cores dominantes de uma imagem via median cut simplificado.
 * Verifica contraste AA (WCAG 2.1) de cada cor contra branco e preto.
 * Roda inteiramente no navegador — sem modelo de ML, sem dependência externa.
 */

export interface PaletteColor {
  /** CSS hex (#RRGGBB) */
  hex: string;
  r: number;
  g: number;
  b: number;
  /** Rótulo de contraste: 'aa-branco' | 'aa-preto' | 'nenhum' */
  contrast: 'aa-branco' | 'aa-preto' | 'nenhum';
}

export interface PaletteResult {
  colors: PaletteColor[];
}

function toLinear(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function relativeLuminance(r: number, g: number, b: number): number {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(l1: number, l2: number): number {
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function checkContrast(r: number, g: number, b: number): PaletteColor['contrast'] {
  const lum = relativeLuminance(r, g, b);
  const lumWhite = 1;
  const lumBlack = 0;
  const ratioWithWhite = contrastRatio(lum, lumWhite);
  const ratioWithBlack = contrastRatio(lum, lumBlack);
  if (ratioWithWhite >= 4.5) return 'aa-branco';
  if (ratioWithBlack >= 4.5) return 'aa-preto';
  return 'nenhum';
}

function toHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

type Bucket = { r: number; g: number; b: number }[];

function medianCut(pixels: Bucket, depth: number): Bucket[] {
  if (depth === 0 || pixels.length === 0) return [pixels];

  let minR = 255, maxR = 0, minG = 255, maxG = 0, minB = 255, maxB = 0;
  for (const p of pixels) {
    if (p.r < minR) minR = p.r; if (p.r > maxR) maxR = p.r;
    if (p.g < minG) minG = p.g; if (p.g > maxG) maxG = p.g;
    if (p.b < minB) minB = p.b; if (p.b > maxB) maxB = p.b;
  }

  const rangeR = maxR - minR;
  const rangeG = maxG - minG;
  const rangeB = maxB - minB;

  let channel: 'r' | 'g' | 'b' = 'r';
  if (rangeG >= rangeR && rangeG >= rangeB) channel = 'g';
  else if (rangeB >= rangeR && rangeB >= rangeG) channel = 'b';

  pixels.sort((a, b) => a[channel] - b[channel]);
  const mid = Math.floor(pixels.length / 2);
  return [
    ...medianCut(pixels.slice(0, mid), depth - 1),
    ...medianCut(pixels.slice(mid), depth - 1),
  ];
}

function bucketAverage(bucket: Bucket): { r: number; g: number; b: number } | null {
  if (bucket.length === 0) return null;
  let r = 0, g = 0, b = 0;
  for (const p of bucket) { r += p.r; g += p.g; b += p.b; }
  return {
    r: Math.round(r / bucket.length),
    g: Math.round(g / bucket.length),
    b: Math.round(b / bucket.length),
  };
}

/**
 * Z-240: aceita o canvas que já saiu da correção de fundo (Z-241), para a
 * paleta refletir o logo com transparência em vez do original com fundo branco.
 */
export function extractPalette(
  source: HTMLImageElement | HTMLCanvasElement,
  maxColors = 5,
): PaletteResult {
  const width = source instanceof HTMLCanvasElement ? source.width : source.naturalWidth;
  const height = source instanceof HTMLCanvasElement ? source.height : source.naturalHeight;
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 200 / Math.max(width, height));
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) return { colors: [] };

  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);

  const pixels: Bucket = [];
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3]!;
    if (a < 128) continue; // transparente
    const r = data[i]!, g = data[i + 1]!, b = data[i + 2]!;
    if (r >= 240 && g >= 240 && b >= 240) continue; // quase-branco
    pixels.push({ r, g, b });
  }

  if (pixels.length === 0) return { colors: [] };

  const depth = Math.ceil(Math.log2(maxColors));
  const buckets = medianCut(pixels, depth);

  const colors: PaletteColor[] = buckets
    .slice(0, maxColors)
    .map((b) => bucketAverage(b))
    .filter((c): c is NonNullable<typeof c> => c !== null)
    .map(({ r, g, b }) => ({
      hex: toHex(r, g, b),
      r,
      g,
      b,
      contrast: checkContrast(r, g, b),
    }));

  return { colors };
}