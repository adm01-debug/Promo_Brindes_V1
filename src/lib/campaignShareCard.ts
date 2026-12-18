// Z-094: cartão do resultado do quiz no formato de story (1080x1920) e feed
// (1080x1350), para baixar e postar. Sem preço (D16) e sem foto de produto: o
// card e do resultado (nome, resumo e mecanicas), nao de um item.
import QRCode from 'qrcode/lib/core/qrcode.js';
import { readableMagazineAccent } from './magazineAccent';

export type CampaignCardFormat = 'story' | 'feed';

export const CAMPAIGN_CARD_SIZES: Record<CampaignCardFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  feed: { width: 1080, height: 1350 },
};

/**
 * Z-243: marca de quem gerou o cartão. Só entra no arquivo baixado no
 * aparelho; nome e cor podem viajar no link, o logo nunca.
 */
export interface CampaignCardBrand {
  name?: string | null;
  accent?: string | null;
  /** Data URL ou URL https do logo (só no cartão local). */
  logo?: string | null;
}

export interface CampaignCardData {
  name: string;
  /** Vazios/indefinidos são descartados: o resultado nem sempre tem escala ou data. */
  chips: readonly (string | undefined)[];
  mechanics: string[];
  /** Link da campanha, quando ja existe: vira QR no rodape. */
  url?: string | null;
  siteOrigin: string;
  brand?: CampaignCardBrand | null;
}

const PAPER = '#f5f4ef';
const INK = '#171a18';
const MUTED = '#5d665f';
const ACCENT = '#1f6b45';
const PADDING = 64;
const BRAND_FALLBACK = 'PROMO BRINDES';
const BRAND_NAME_MAX = 28;

function cleanBrandName(value: string | null | undefined): string | null {
  const name = (value ?? '').replace(/\s+/g, ' ').trim().slice(0, BRAND_NAME_MAX).trim();
  return name || null;
}

function logoSource(value: string | null | undefined): string | null {
  const src = (value ?? '').trim();
  if (!src) return null;
  if (src.startsWith('data:image/')) return src;
  if (/^https:\/\/[^\s"']+$/i.test(src)) return src;
  return null;
}

/** Carrega o logo para o canvas sem travar o download: falhou, o cartão sai sem ele. */
function loadLogo(src: string): Promise<CanvasImageSource | null> {
  if (typeof Image === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const image = new Image();
    let done = false;
    const timer = setTimeout(() => finish(null), 1500);
    function finish(value: CanvasImageSource | null) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(value);
    }
    image.crossOrigin = 'anonymous';
    image.onload = () => finish(image);
    image.onerror = () => finish(null);
    image.src = src;
  });
}

function slug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** `promo-brindes-<campanha>-<formato>.png`. */
export function campaignCardFileName(name: string, format: CampaignCardFormat): string {
  return `promo-brindes-${slug(name) || 'campanha'}-${format}.png`;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
      continue;
    }
    if (current) lines.push(current);
    current = word;
    if (lines.length === maxLines - 1) break;
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (lines.length === maxLines && words.length) {
    const consumed = lines.join(' ').split(/\s+/).length;
    if (consumed < words.length) lines[maxLines - 1] = `${lines[maxLines - 1]}…`;
  }
  return lines;
}

function drawQr(ctx: CanvasRenderingContext2D, url: string, x: number, y: number, size: number): void {
  const qr = QRCode.create(url, { errorCorrectionLevel: 'M' });
  const module = size / qr.modules.size;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 12, y - 12, size + 24, size + 24);
  ctx.fillStyle = INK;
  qr.modules.data.forEach((filled, index) => {
    if (!filled) return;
    const column = index % qr.modules.size;
    const row = Math.floor(index / qr.modules.size);
    ctx.fillRect(x + column * module, y + row * module, module + 0.2, module + 0.2);
  });
}

/** Monta o PNG do cartao do resultado. `story` 1080x1920, `feed` 1080x1350. */
export async function buildCampaignCard(data: CampaignCardData, format: CampaignCardFormat): Promise<Blob> {
  const { width, height } = CAMPAIGN_CARD_SIZES[format];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas indisponível');

  const brandName = cleanBrandName(data.brand?.name);
  const accent = readableMagazineAccent(data.brand?.accent) ?? ACCENT;
  const logoSrc = logoSource(data.brand?.logo);

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, width, height);
  const contentWidth = width - PADDING * 2;

  ctx.fillStyle = accent;
  ctx.fillRect(PADDING, PADDING, 96, 8);

  ctx.fillStyle = INK;
  ctx.font = '700 34px Inter, system-ui, sans-serif';
  ctx.fillText(brandName ?? BRAND_FALLBACK, PADDING, PADDING + 68);

  if (logoSrc) {
    const image = await loadLogo(logoSrc);
    if (image) {
      const natural = image as HTMLImageElement;
      const iw = natural.naturalWidth || natural.width || 200;
      const ih = natural.naturalHeight || natural.height || 60;
      const scale = Math.min(200 / iw, 64 / ih);
      const lw = iw * scale;
      const lh = ih * scale;
      ctx.drawImage(image, width - PADDING - lw, PADDING + 30, lw, lh);
    }
  }

  ctx.fillStyle = MUTED;
  ctx.font = '600 32px Inter, system-ui, sans-serif';
  ctx.fillText('Resultado da sua campanha', PADDING, PADDING + 128);

  let cursor = PADDING + 208;
  ctx.fillStyle = INK;
  ctx.font = '700 84px Inter, system-ui, sans-serif';
  const nameLines = wrap(ctx, data.name, contentWidth, 2);
  nameLines.forEach((line, index) => {
    ctx.fillText(line, PADDING, cursor + index * 96);
  });
  cursor += nameLines.length * 96 + 52;

  // Resumo das respostas em pilulas de uma linha.
  ctx.font = '600 34px Inter, system-ui, sans-serif';
  let chipX = PADDING;
  const chips = data.chips.filter((chip): chip is string => Boolean(chip && chip.trim()));
  for (const chip of chips.slice(0, format === 'feed' ? 4 : 6)) {
    const largura = ctx.measureText(chip).width + 52;
    if (chipX + largura > width - PADDING) {
      chipX = PADDING;
      cursor += 76;
    }
    ctx.fillStyle = '#e6e4da';
    ctx.fillRect(chipX, cursor - 42, largura, 62);
    ctx.fillStyle = INK;
    ctx.fillText(chip, chipX + 26, cursor);
    chipX += largura + 16;
  }
  cursor += 96;

  ctx.fillStyle = MUTED;
  ctx.font = '600 30px Inter, system-ui, sans-serif';
  ctx.fillText('MECÂNICAS DA EXPERIÊNCIA', PADDING, cursor);
  cursor += 56;

  ctx.font = '500 36px Inter, system-ui, sans-serif';
  for (const mechanic of data.mechanics.slice(0, 3)) {
    ctx.fillStyle = accent;
    ctx.fillText('•', PADDING, cursor);
    ctx.fillStyle = INK;
    const lines = wrap(ctx, mechanic, contentWidth - 40, 2);
    lines.forEach((line, index) => ctx.fillText(line, PADDING + 40, cursor + index * 46));
    cursor += lines.length * 46 + 26;
  }

  // Rodape: QR (quando ha link), site e aviso de preco.
  const footerY = height - PADDING - 150;
  if (data.url) {
    drawQr(ctx, data.url, width - PADDING - 150, footerY, 150);
  }
  ctx.fillStyle = MUTED;
  ctx.font = '500 30px Inter, system-ui, sans-serif';
  ctx.fillText(data.siteOrigin.replace(/^https?:\/\//, ''), PADDING, footerY + 28);
  ctx.fillStyle = INK;
  ctx.font = '600 28px Inter, system-ui, sans-serif';
  ctx.fillText('Sem preço aqui: quem fecha é o time, com você.', PADDING, footerY + 76);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('não foi possível gerar a imagem');
  return blob;
}
