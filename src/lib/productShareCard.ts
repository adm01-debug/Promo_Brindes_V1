// Z-027: cartão do produto para mandar no Instagram/WhatsApp. Sai do mesmo dado
// do pack (Z-020), mas em imagem: feed 1080x1350 e story 1080x1920, sem preço
// (D16) e com o QR da página canonica.
import QRCode from 'qrcode/lib/core/qrcode.js';

export type ShareFormat = 'feed' | 'story';

export interface ShareField {
  label: string;
  value: string;
}

export interface ShareCardData {
  name: string;
  sku: string;
  colorName?: string | null;
  photo?: { bytes: Uint8Array; mime: 'image/png' | 'image/jpeg' } | null;
  photoNote?: string;
  fields: ShareField[];
  techniques: Array<{ name: string; note?: string }>;
  leadTime?: string | null;
  minQuantity?: string | null;
  url: string;
  siteOrigin: string;
  contact: { phoneDisplay: string; hours: string };
  noPriceNote: string;
}

export const SHARE_SIZES: Record<ShareFormat, { width: number; height: number }> = {
  feed: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
};

const PAPER = '#f5f4ef';
const INK = '#171a18';
const MUTED = '#5d665f';
const LINE = '#dcdad2';
const PADDING = 64;

function slug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Nome do arquivo: `promo-brindes-<slug>-<cor>-<formato>.png`. */
export function shareFileName(productSlug: string, colorName: string | null | undefined, format: ShareFormat): string {
  return `promo-brindes-${slug(productSlug)}-${colorName ? slug(colorName) : 'a-definir'}-${format}.png`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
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
    if (lines.length === maxLines) break;
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (lines.length === maxLines) {
    const consumed = lines.join(' ');
    const lastIndex = maxLines - 1;
    const lastLine = lines[lastIndex];
    if (consumed.length < text.length && lastLine !== undefined) lines[lastIndex] = `${lastLine.replace(/[.,;:]$/, '')}…`;
  }
  return lines;
}

async function drawPhoto(
  ctx: CanvasRenderingContext2D,
  box: { x: number; y: number; w: number; h: number },
  data: ShareCardData,
): Promise<void> {
  ctx.save();
  roundRect(ctx, box.x, box.y, box.w, box.h, 28);
  ctx.clip();
  ctx.fillStyle = '#e9e7df';
  ctx.fillRect(box.x, box.y, box.w, box.h);
  let bitmap: ImageBitmap | null = null;
  if (data.photo) {
    try {
      bitmap = await createImageBitmap(new Blob([data.photo.bytes as unknown as BlobPart], { type: data.photo.mime }));
    } catch {
      bitmap = null;
    }
  }
  if (bitmap) {
    const scale = Math.max(box.w / bitmap.width, box.h / bitmap.height);
    const w = bitmap.width * scale;
    const h = bitmap.height * scale;
    ctx.drawImage(bitmap, box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, h);
    bitmap.close();
  } else {
    ctx.fillStyle = MUTED;
    ctx.font = '500 30px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    const note = data.photoNote ?? 'A foto desta cor está na página do produto';
    const lines = wrap(ctx, note, box.w - 120, 2);
    lines.forEach((line, index) => {
      ctx.fillText(line, box.x + box.w / 2, box.y + box.h / 2 + index * 40 - (lines.length - 1) * 20);
    });
    ctx.textAlign = 'left';
  }
  ctx.restore();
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

/** Monta o PNG do cartão. `format` decide 1080x1350 (feed) ou 1080x1920 (story). */
export async function buildShareCard(data: ShareCardData, format: ShareFormat): Promise<Blob> {
  const { width, height } = SHARE_SIZES[format];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas indisponível');

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, width, height);

  const contentWidth = width - PADDING * 2;

  // Cabeçalho
  ctx.fillStyle = INK;
  ctx.font = '700 32px Inter, system-ui, sans-serif';
  ctx.fillText('PROMO BRINDES', PADDING, PADDING + 18);
  ctx.fillStyle = MUTED;
  ctx.font = '500 30px Inter, system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('brinde do catálogo', width - PADDING, PADDING + 18);
  ctx.textAlign = 'left';

  const photoTop = PADDING + 56;
  // Feed e mais baixo: 1080x1350 tem menos altura para foto + ficha + rodape.
  const photoHeight = format === 'feed' ? 440 : 760;
  await drawPhoto(ctx, { x: PADDING, y: photoTop, w: contentWidth, h: photoHeight }, data);
  let cursor = photoTop + photoHeight + 56;

  ctx.fillStyle = INK;
  ctx.font = '700 56px Inter, system-ui, sans-serif';
  const nameLines = wrap(ctx, data.name, contentWidth, 2);
  nameLines.forEach((line, index) => {
    ctx.fillText(line, PADDING, cursor + index * 66);
  });
  cursor += nameLines.length * 66 + 8;

  const sub = [data.sku, data.colorName].filter(Boolean).join(' · ');
  if (sub) {
    ctx.fillStyle = MUTED;
    ctx.font = '500 32px Inter, system-ui, sans-serif';
    ctx.fillText(sub, PADDING, cursor);
    cursor += 44;
  }

  ctx.font = '500 32px Inter, system-ui, sans-serif';
  const facts: string[] = [];
  data.fields.slice(0, 3).forEach((field) => facts.push(`${field.label}: ${field.value}`));
  if (data.techniques.length) facts.push(`Gravação: ${data.techniques.map((item) => item.name).join(', ')}`);
  if (data.leadTime) facts.push(`Prazo: ${data.leadTime}`);
  if (data.minQuantity) facts.push(`Mínimo: ${data.minQuantity}`);
  const factLines = facts.slice(0, format === 'feed' ? 4 : 6);
  factLines.forEach((fact) => {
    ctx.fillStyle = INK;
    wrap(ctx, fact, contentWidth, 1).forEach((line) => {
      ctx.fillText(line, PADDING, cursor);
    });
    cursor += 46;
  });

  // Rodapé: QR + endereço + contato + aviso de preço
  drawFooter(ctx, data, height);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('não foi possível gerar a imagem');
  return blob;
}

// Z-027 (G11): carrossel pronto para o Instagram — capa, uma imagem por item da
// seleção e fechamento com o QR. O Instagram aceita 10 imagens por publicação,
// então 1 capa + 8 itens + 1 fechamento é o teto.
export const CAROUSEL_MAX_SLIDES = 10;
const CAROUSEL_MAX_ITEMS = CAROUSEL_MAX_SLIDES - 2;

/** Item da seleção que entra como uma imagem do carrossel. */
export interface CarouselItemSource {
  name: string;
  sku?: string | null;
  colorName?: string | null;
  photoUrl?: string | null;
}

export interface CarouselSlideItem {
  name: string;
  detail?: string | null;
  photo?: ShareCardData['photo'];
  note?: string;
}

/** Nomes dos arquivos do carrossel, na ordem dos slides. */
export function carouselFileNames(productSlug: string, total: number): string[] {
  const digits = Math.max(2, String(total).length);
  return Array.from({ length: total }, (_, index) => {
    const step = String(index + 1).padStart(digits, '0');
    return `promo-brindes-${slug(productSlug)}-carrossel-${step}.png`;
  });
}

async function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('não foi possível gerar a imagem');
  return blob;
}

function carouselCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const { width, height } = SHARE_SIZES.feed;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas indisponível');
  return { canvas, ctx };
}

function drawCarouselHeader(ctx: CanvasRenderingContext2D, step: number, total: number): void {
  const { width } = SHARE_SIZES.feed;
  ctx.fillStyle = INK;
  ctx.font = '700 30px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PROMO BRINDES', PADDING, PADDING + 16);
  ctx.fillStyle = MUTED;
  ctx.font = '500 28px Inter, system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${step} de ${total}`, width - PADDING, PADDING + 16);
  ctx.textAlign = 'left';
}

/** Rodapé comum (cartão e carrossel): QR da página canônica, link, contato e o aviso de preço. */
function drawFooter(ctx: CanvasRenderingContext2D, data: ShareCardData, height: number): void {
  const width = SHARE_SIZES.feed.width;
  const footerTop = height - PADDING - 250;
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PADDING, footerTop - 36);
  ctx.lineTo(width - PADDING, footerTop - 36);
  ctx.stroke();

  drawQr(ctx, data.url, width - PADDING - 190, footerTop, 190);

  const textWidth = width - PADDING * 2 - 230;
  // O texto do rodapé vive só à esquerda do QR: sem recorte, um endereço longo
  // invadia a matriz e pintava por cima dela, deixando o QR ilegível.
  ctx.save();
  ctx.beginPath();
  ctx.rect(PADDING, footerTop, textWidth, 250);
  ctx.clip();
  const urlText = data.url.replace(/^https?:\/\//, '');
  let urlFont = 30;
  ctx.font = `600 ${urlFont}px Inter, system-ui, sans-serif`;
  while (urlFont > 18 && ctx.measureText(urlText).width > textWidth) {
    urlFont -= 2;
    ctx.font = `600 ${urlFont}px Inter, system-ui, sans-serif`;
  }
  ctx.fillStyle = INK;
  wrap(ctx, urlText, textWidth, 1).forEach((line) => ctx.fillText(line, PADDING, footerTop + 34));
  ctx.fillStyle = MUTED;
  ctx.font = '500 28px Inter, system-ui, sans-serif';
  wrap(ctx, data.noPriceNote, textWidth, 2).forEach((line, index) => ctx.fillText(line, PADDING, footerTop + 84 + index * 36));
  ctx.fillStyle = INK;
  wrap(ctx, `${data.contact.phoneDisplay} · ${data.contact.hours}`, textWidth, 1).forEach((line) =>
    ctx.fillText(line, PADDING, footerTop + 190),
  );
  ctx.restore();
}

function drawSlideName(ctx: CanvasRenderingContext2D, name: string, top: number): number {
  const { width } = SHARE_SIZES.feed;
  const contentWidth = width - PADDING * 2;
  ctx.fillStyle = INK;
  ctx.font = '700 52px Inter, system-ui, sans-serif';
  const lines = wrap(ctx, name, contentWidth, 2);
  lines.forEach((line, index) => ctx.fillText(line, PADDING, top + index * 60));
  return top + lines.length * 60;
}

async function buildCarouselCover(data: ShareCardData, itemCount: number, total: number): Promise<Blob> {
  const { canvas, ctx } = carouselCanvas();
  const { width, height } = SHARE_SIZES.feed;
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, width, height);
  drawCarouselHeader(ctx, 1, total);

  const contentWidth = width - PADDING * 2;
  await drawPhoto(ctx, { x: PADDING, y: 150, w: contentWidth, h: 500 }, data);

  let cursor = drawSlideName(ctx, data.name, 710) + 26;
  const sub = [data.sku, data.colorName].filter(Boolean).join(' · ');
  if (sub) {
    ctx.fillStyle = MUTED;
    ctx.font = '500 30px Inter, system-ui, sans-serif';
    ctx.fillText(sub, PADDING, cursor);
    cursor += 40;
  }
  const facts = data.fields.slice(0, 2).map((field) => `${field.label}: ${field.value}`);
  if (data.techniques.length) facts.push(`Gravação: ${data.techniques.map((item) => item.name).join(', ')}`);
  ctx.font = '500 30px Inter, system-ui, sans-serif';
  facts.slice(0, 2).forEach((fact) => {
    ctx.fillStyle = INK;
    wrap(ctx, fact, contentWidth, 1).forEach((line) => ctx.fillText(line, PADDING, cursor));
    cursor += 42;
  });
  if (itemCount > 0) {
    ctx.fillStyle = MUTED;
    ctx.font = '500 28px Inter, system-ui, sans-serif';
    ctx.fillText(`Arraste para ver ${itemCount === 1 ? 'o outro brinde' : `os outros ${itemCount} brindes`} da seleção.`, PADDING, cursor + 6);
  }

  drawFooter(ctx, data, SHARE_SIZES.feed.height);
  return canvasToPng(canvas);
}

async function buildCarouselItem(
  data: ShareCardData,
  item: CarouselSlideItem,
  step: number,
  total: number,
): Promise<Blob> {
  const { canvas, ctx } = carouselCanvas();
  const { width, height } = SHARE_SIZES.feed;
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, width, height);
  drawCarouselHeader(ctx, step, total);

  const contentWidth = width - PADDING * 2;
  await drawPhoto(
    ctx,
    { x: PADDING, y: 150, w: contentWidth, h: 640 },
    { ...data, photo: item.photo ?? null, photoNote: item.note ?? data.photoNote },
  );

  const cursor = drawSlideName(ctx, item.name, 850) + 22;
  if (item.detail) {
    ctx.fillStyle = MUTED;
    ctx.font = '500 30px Inter, system-ui, sans-serif';
    wrap(ctx, item.detail, contentWidth, 1).forEach((line) => ctx.fillText(line, PADDING, cursor));
  }

  drawFooter(ctx, data, SHARE_SIZES.feed.height);
  return canvasToPng(canvas);
}

async function buildCarouselClosing(data: ShareCardData, total: number): Promise<Blob> {
  const { canvas, ctx } = carouselCanvas();
  const { width } = SHARE_SIZES.feed;
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, width, SHARE_SIZES.feed.height);
  drawCarouselHeader(ctx, total, total);

  const contentWidth = width - PADDING * 2;
  ctx.fillStyle = INK;
  ctx.font = '700 64px Inter, system-ui, sans-serif';
  ctx.fillText('Ficha completa no QR', PADDING, 230);

  ctx.fillStyle = MUTED;
  ctx.font = '500 32px Inter, system-ui, sans-serif';
  [
    'Foto desta cor, gravação disponível, prazo de produção',
    'e a faixa de investimento ficam na página do produto.',
  ].forEach((line, index) => ctx.fillText(line, PADDING, 310 + index * 46));

  const qrSize = 380;
  drawQr(ctx, data.url, PADDING + (contentWidth - qrSize) / 2, 420, qrSize);

  drawFooter(ctx, data, SHARE_SIZES.feed.height);
  return canvasToPng(canvas);
}

/**
 * Monta o carrossel (capa, um slide por item, fechamento com QR) em PNGs de
 * 1080x1350. `items` é cortado em 8 para não passar do limite de 10 do Instagram.
 */
export async function buildShareCarousel(
  data: ShareCardData,
  items: CarouselSlideItem[],
): Promise<Blob[]> {
  const slides = items.slice(0, CAROUSEL_MAX_ITEMS);
  const total = slides.length + 2;
  const blobs: Blob[] = [await buildCarouselCover(data, slides.length, total)];
  for (const [index, item] of slides.entries()) {
    blobs.push(await buildCarouselItem(data, item, index + 2, total));
  }
  blobs.push(await buildCarouselClosing(data, total));
  return blobs;
}
