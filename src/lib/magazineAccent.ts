/**
 * Z-197 · contraste do acento da marca na revista.
 *
 * O acento do kit de marca (Z-243) entra na folha como `--magazine-accent` e é
 * usado como texto sobre o papel claro e como fundo de botão com texto branco.
 * Cor de marca muito clara (por exemplo `#fefefe`) desaparecia na página, então
 * o acento é escurecido até passar AA (WCAG 2.1, 4,5:1) contra o papel.
 */

/** Mesmo `--magazine-paper` de `magazine.css`. */
const PAPER_LUMINANCE = relativeLuminance(0xfb, 0xf8, 0xf3);
const AA_CONTRAST = 4.5;
const DARKEN_START = 0.96;
const DARKEN_STEP = 0.04;
const DARKEN_STEPS = 24;
/** `--magazine-ink`: último recurso, sempre legível no papel. */
const INK = '#14110f';

function toLinear(channel: number): number {
  const s = channel / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function relativeLuminance(r: number, g: number, b: number): number {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastAgainstPaper(r: number, g: number, b: number): number {
  const lum = relativeLuminance(r, g, b);
  const lighter = Math.max(lum, PAPER_LUMINANCE);
  const darker = Math.min(lum, PAPER_LUMINANCE);
  return (lighter + 0.05) / (darker + 0.05);
}

function toHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

export function parseMagazineHex(hex: string | null | undefined): [number, number, number] | null {
  if (!hex) return null;
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
  if (!match) return null;
  const [, r, g, b] = match;
  if (!r || !g || !b) return null;
  return [parseInt(r, 16), parseInt(g, 16), parseInt(b, 16)];
}

/** Razão de contraste do acento contra o papel da revista (null se o hex é inválido). */
export function magazineAccentContrast(hex: string | null | undefined): number | null {
  const rgb = parseMagazineHex(hex);
  if (!rgb) return null;
  return contrastAgainstPaper(rgb[0], rgb[1], rgb[2]);
}

/**
 * Acento utilizável na folha: hex válido devolvido em minúsculas quando já passa
 * AA; caso contrário, escurecido (mesma matiz) até passar. Entrada inválida
 * devolve null e a folha fica com o acento padrão do CSS.
 */
export function readableMagazineAccent(hex: string | null | undefined): string | null {
  const rgb = parseMagazineHex(hex);
  if (!rgb) return null;
  if (contrastAgainstPaper(rgb[0], rgb[1], rgb[2]) >= AA_CONTRAST) {
    return toHex(rgb[0], rgb[1], rgb[2]);
  }
  for (let step = 1; step <= DARKEN_STEPS; step += 1) {
    const factor = DARKEN_START - DARKEN_STEP * (step - 1);
    if (factor <= 0) break;
    const r = rgb[0] * factor;
    const g = rgb[1] * factor;
    const b = rgb[2] * factor;
    if (contrastAgainstPaper(r, g, b) >= AA_CONTRAST) return toHex(r, g, b);
  }
  return INK;
}
