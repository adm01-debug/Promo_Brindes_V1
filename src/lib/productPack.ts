// Z-020: motor do "pack do produto" — um PDF de uma pagina A4 montado no
// navegador a partir de um objeto `PackData`. Nao conhece a view nem o
// conteudo editorial: quem junta os dois e `productPackData.ts`, e Z-027
// reaproveita este motor para as artes do compartilhar.
//
// Sem dependencia externa de proposito: o orcamento de performance mede o
// JavaScript total de dist/ e pdf-lib (~450 kB) sozinho estourava o teto.
// O subconjunto de PDF usado aqui (paginas, fontes Helvetica/Helvetica-Bold
// padrao, retangulos e imagens DCT/Flate) cabe em poucas centenas de linhas.
import QRCode from 'qrcode/lib/core/qrcode.js';

export interface PackField {
  label: string;
  value: string;
}

export interface PackTechnique {
  name: string;
  note?: string;
}

export interface PackPhoto {
  bytes: Uint8Array;
  mime: 'image/png' | 'image/jpeg';
}

export interface PackData {
  siteOrigin: string;
  productPath: string;
  name: string;
  sku: string;
  category?: string | null;
  colorName?: string | null;
  photo?: PackPhoto | null;
  /** Texto no lugar da foto quando ela nao pode ser buscada (aviso, nunca trava). */
  photoNote?: string;
  fields: PackField[];
  techniques: PackTechnique[];
  leadTime?: string | null;
  minQuantity?: string | null;
  contact: { phoneDisplay: string; whatsappUrl: string; hours: string };
  /** D16: preco nunca entra no PDF (circula sem data). */
  noPriceNote: string;
  generatedAt: Date;
}

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 40;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const QR_SIZE = 70.87; // 2,5 cm

/** Nome do arquivo baixado: `promo-brindes-<slug>-<cor>.pdf`. */
export function packFileName(slug: string, colorName?: string | null): string {
  const clean = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  const parts = ['promo-brindes', clean(slug) || 'produto'];
  const color = colorName ? clean(colorName) : '';
  if (color) parts.push(color);
  return `${parts.join('-')}.pdf`;
}

/** Largura aproximada em unidades de texto das fontes Helvetica (padrao PDF). */
export function textWidth(text: string, size: number, bold = false): number {
  let units = 0;
  for (const character of text) {
    if (character === ' ') units += 278;
    else if ('ijltI.,:;\'`!|'.includes(character)) units += 222;
    else if ('fk()[]{}"-'.includes(character)) units += bold ? 333 : 333;
    else if ('mw'.includes(character)) units += bold ? 944 : 833;
    else if (character >= 'A' && character <= 'Z') units += bold ? 722 : 667;
    else if (/[0-9]/.test(character)) units += 556;
    else units += bold ? 611 : 556;
  }
  return (units / 1000) * size;
}

function wrapText(text: string, size: number, maxWidth: number, bold = false): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (textWidth(candidate, size, bold) <= maxWidth || !line) line = candidate;
    else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  return lines;
}

/** Escapa string para literal PDF no WinAnsi (Latin-1), com os acentos certos. */
function pdfText(text: string): string {
  return [...text].map((character) => {
    const code = character.charCodeAt(0);
    if (character === '(' || character === ')' || character === '\\') return `\\${character}`;
    if (code >= 32 && code <= 126) return character;
    // WinAnsi usa Latin-1 na faixa 0xA0-0xFF: o byte da string UTF-8 de 2
    // bytes vira um unico octal, que e o que o leitor de PDF interpreta.
    const latin = character.normalize('NFC').charCodeAt(0);
    if (latin >= 160 && latin <= 255) return `\\${latin.toString(8)}`;
    return '?';
  }).join('');
}

// Cores em RGB 0-1, que e o espaco que os operadores rg/RG esperam.
const INK = '0.129 0.149 0.141';
const MUTED = '0.420 0.451 0.431';
const LINE = '0.820 0.839 0.820';
const PAPER = '0.969 0.969 0.949';
const ACCENT = '0.051 0.420 0.271';

interface Canvas {
  ops: string[];
  images: { data: Uint8Array; mime: string }[];
}

function placeText(canvas: Canvas, text: string, x: number, top: number, size: number, options: { bold?: boolean; color?: string; align?: 'left' | 'center' | 'right' } = {}) {
  const { bold = false, color: fill = INK, align = 'left' } = options;
  const width = textWidth(text, size, bold);
  const left = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  canvas.ops.push(`BT ${fill} rg /${bold ? 'F2' : 'F1'} ${size} Tf 1 0 0 1 ${left.toFixed(2)} ${(PAGE_HEIGHT - top - size * 0.82).toFixed(2)} Tm (${pdfText(text)}) Tj ET`);
}

function fillRect(canvas: Canvas, x: number, top: number, width: number, height: number, fill: string, stroke?: string) {
  const y = PAGE_HEIGHT - top - height;
  canvas.ops.push(`${fill} rg ${x} ${y} ${width} ${height} re f`);
  if (stroke) canvas.ops.push(`${stroke} RG 0.8 w ${x} ${y} ${width} ${height} re S`);
}

function hLine(canvas: Canvas, top: number, thickness: number, stroke: string) {
  const y = PAGE_HEIGHT - top;
  canvas.ops.push(`${stroke} RG ${thickness} w ${MARGIN} ${y} m ${PAGE_WIDTH - MARGIN} ${y} l S`);
}

function jpegSize(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let index = 2;
  while (index < bytes.length - 9) {
    if (bytes[index] !== 0xff) { index += 1; continue; }
    const marker = bytes[index + 1] ?? 0;
    const length = ((bytes[index + 2] ?? 0) << 8) | (bytes[index + 3] ?? 0);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      const height = ((bytes[index + 5] ?? 0) << 8) | (bytes[index + 6] ?? 0);
      const width = ((bytes[index + 7] ?? 0) << 8) | (bytes[index + 8] ?? 0);
      return width > 0 && height > 0 ? { width, height } : null;
    }
    index += 2 + length;
  }
  return null;
}

function pngSize(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 24 || bytes[1] !== 0x50 || bytes[2] !== 0x4e || bytes[3] !== 0x47) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

function drawPhoto(canvas: Canvas, data: PackData, top: number, height: number): number {
  const photo = data.photo;
  const size = photo ? (photo.mime === 'image/jpeg' ? jpegSize(photo.bytes) : pngSize(photo.bytes)) : null;
  if (!photo || !size) {
    fillRect(canvas, MARGIN, top, CONTENT_WIDTH, height, PAPER, LINE);
    const lines = wrapText(data.photoNote ?? 'A foto desta cor está no site', 11, CONTENT_WIDTH - 40);
    lines.forEach((line, index) => {
      placeText(canvas, line, MARGIN + CONTENT_WIDTH / 2, top + height / 2 - 8 + index * 15, 11, { color: MUTED, align: 'center' });
    });
    return height;
  }
  const scale = Math.min(CONTENT_WIDTH / size.width, height / size.height);
  const drawWidth = size.width * scale;
  const drawHeight = size.height * scale;
  fillRect(canvas, MARGIN, top, CONTENT_WIDTH, height, PAPER);
  canvas.images.push({ data: photo.bytes, mime: photo.mime });
  const left = MARGIN + (CONTENT_WIDTH - drawWidth) / 2;
  const y = PAGE_HEIGHT - (top + (height + drawHeight) / 2);
  // JPEG e PNG entram como XObject: o leitor de PDF monta a imagem original.
  canvas.ops.push(`q ${drawWidth.toFixed(2)} 0 0 ${drawHeight.toFixed(2)} ${left.toFixed(2)} ${y.toFixed(2)} cm /Im0 Do Q`);
  return height;
}

/** Decodifica PNG para RGB cru quando o navegador tem canvas (DecompressionStream nao cobre todos os formatos). */
async function pngPixels(bytes: Uint8Array, size: { width: number; height: number }): Promise<Uint8Array | null> {
  if (typeof document === 'undefined' || typeof createImageBitmap !== 'function') return null;
  try {
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes).buffer], { type: 'image/png' }));
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.drawImage(bitmap, 0, 0);
    const { data } = context.getImageData(0, 0, size.width, size.height);
    const rgb = new Uint8Array(size.width * size.height * 3);
    for (let index = 0, target = 0; index < data.length; index += 4) {
      rgb[target++] = data[index] ?? 0;
      rgb[target++] = data[index + 1] ?? 0;
      rgb[target++] = data[index + 2] ?? 0;
    }
    return rgb;
  } catch {
    return null;
  }
}

async function assemblePdf(canvas: Canvas, data: PackData): Promise<Uint8Array> {
  const encoder = new TextEncoder();
  const content = canvas.ops.join('\n');
  const image = canvas.images[0];
  const imageSize = image ? (image.mime === 'image/jpeg' ? jpegSize(image.data) : pngSize(image.data)) : null;
  // PNG so entra se der para converter para RGB cru; sem isso a pagina sai sem foto.
  const png = image && image.mime === 'image/png' && imageSize ? await pngPixels(image.data, imageSize) : null;
  const objects = new Map<number, { head: string; stream?: Uint8Array }>();
  const hasImage = Boolean(image && imageSize && (image.mime === 'image/jpeg' || png));

  objects.set(1, { head: '<< /Type /Catalog /Pages 2 0 R >>' });
  objects.set(2, { head: '<< /Type /Pages /Kids [3 0 R] /Count 1 >>' });
  objects.set(3, {
    head: `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 7 0 R /F2 8 0 R >> ${hasImage ? '/XObject << /Im0 5 0 R >> ' : ''}>> /Contents 4 0 R >>`,
  });
  objects.set(4, { head: `<< /Length ${encoder.encode(content).length} >>`, stream: encoder.encode(content) });
  if (hasImage && image && imageSize) {
    if (image.mime === 'image/jpeg') {
      objects.set(5, {
        head: `<< /Type /XObject /Subtype /Image /Width ${imageSize.width} /Height ${imageSize.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.data.byteLength} >>`,
        stream: image.data,
      });
    } else if (png) {
      objects.set(5, {
        head: `<< /Type /XObject /Subtype /Image /Width ${imageSize.width} /Height ${imageSize.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Length ${png.byteLength} >>`,
        stream: png,
      });
    }
  }
  objects.set(6, { head: `<< /Title (${pdfText(data.name)}) /Creator (Promo Brindes) /Producer (Promo Brindes) >>` });
  objects.set(7, { head: '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>' });
  objects.set(8, { head: '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>' });

  const ids = [...objects.keys()].sort((left, right) => left - right);
  const chunks: Uint8Array[] = [];
  const offsets = new Map<number, number>();
  let position = 0;
  const push = (value: string | Uint8Array) => {
    const bytes = typeof value === 'string' ? encoder.encode(value) : value;
    chunks.push(bytes);
    position += bytes.length;
  };
  push('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');
  for (const id of ids) {
    const object = objects.get(id);
    if (!object) continue;
    offsets.set(id, position);
    push(`${id} 0 obj\n${object.head}\n`);
    if (object.stream) {
      push('stream\n');
      push(object.stream);
      push('\nendstream\n');
    }
    push('endobj\n');
  }
  const xrefStart = position;
  const total = ids.length + 1;
  push(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let id = 1; id < total; id += 1) push(`${String(offsets.get(id) ?? 0).padStart(10, '0')} 00000 n \n`);
  push(`trailer\n<< /Size ${total} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xrefStart}\n%%EOF`);

  return concat(chunks);
}

function concat(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const output = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { output.set(chunk, offset); offset += chunk.length; }
  return output;
}

/** Monta o PDF do pack. Uma pagina, sem preco, com QR da pagina canonica. */
export async function buildPackPdf(data: PackData): Promise<Uint8Array> {
  const canvas: Canvas = { ops: [], images: [] };
  let top = MARGIN;

  placeText(canvas, 'PROMO BRINDES', MARGIN, top - 4, 15, { bold: true });
  placeText(canvas, data.generatedAt.toLocaleDateString('pt-BR'), PAGE_WIDTH - MARGIN, top, 8, { color: MUTED, align: 'right' });
  top += 24;
  hLine(canvas, top, 1.5, INK);
  top += 18;

  top += drawPhoto(canvas, data, top, 300) + 30;

  if (data.colorName) {
    placeText(canvas, 'COR ESCOLHIDA', MARGIN, top, 8, { bold: true, color: MUTED });
    placeText(canvas, data.colorName.toUpperCase(), MARGIN, top + 14, 12, { bold: true, color: ACCENT });
    top += 40;
  }

  for (const line of wrapText(data.name, 20, CONTENT_WIDTH, true).slice(0, 2)) {
    placeText(canvas, line, MARGIN, top, 20, { bold: true });
    top += 24;
  }
  const subtitle = [`Cód. ${data.sku}`, data.category].filter(Boolean).join(' · ');
  placeText(canvas, subtitle, MARGIN, top, 9.5, { color: MUTED });
  top += 28;

  if (data.fields.length > 0) {
    placeText(canvas, 'Ficha técnica', MARGIN, top, 9, { bold: true });
    top += 16;
    const column = CONTENT_WIDTH / 2;
    data.fields.forEach((field, index) => {
      if (index > 0 && index % 2 === 0) top += 17;
      const x = MARGIN + (index % 2) * column;
      placeText(canvas, `${field.label}:`, x, top, 8.5, { color: MUTED });
      placeText(canvas, field.value, x + textWidth(`${field.label}: `, 8.5) + 1, top, 8.5);
    });
    top += 28;
  }

  if (data.techniques.length > 0) {
    placeText(canvas, 'Gravação', MARGIN, top, 9, { bold: true });
    top += 16;
    for (const technique of data.techniques.slice(0, 4)) {
      fillRect(canvas, MARGIN + 1, top + 3, 3, 3, ACCENT);
      placeText(canvas, technique.name, MARGIN + 10, top, 8.5);
      if (technique.note) placeText(canvas, technique.note, MARGIN + 12 + textWidth(technique.name, 8.5), top, 8, { color: MUTED });
      top += 13;
    }
    top += 10;
  }

  if (data.leadTime) { placeText(canvas, 'Prazo', MARGIN, top, 9, { bold: true }); placeText(canvas, data.leadTime, MARGIN + 38, top, 8.5); top += 14; }
  if (data.minQuantity) { placeText(canvas, 'Mínimo', MARGIN, top, 9, { bold: true }); placeText(canvas, data.minQuantity, MARGIN + 52, top, 8.5); top += 14; }

  // Rodape: QR + contato, sempre no mesmo lugar.
  const footerTop = PAGE_HEIGHT - MARGIN - QR_SIZE - 30;
  hLine(canvas, footerTop, 0.8, LINE);

  const productUrl = `${data.siteOrigin}${data.productPath}`;
  const qr = QRCode.create(productUrl, { errorCorrectionLevel: 'M' });
  const moduleSize = QR_SIZE / qr.modules.size;
  const qrLeft = PAGE_WIDTH - MARGIN - QR_SIZE;
  const qrTop = PAGE_HEIGHT - MARGIN - QR_SIZE;
  qr.modules.data.forEach((filled, index) => {
    if (!filled) return;
    const column = index % qr.modules.size;
    const row = Math.floor(index / qr.modules.size);
    fillRect(canvas, qrLeft + column * moduleSize, qrTop + row * moduleSize, moduleSize + 0.05, moduleSize + 0.05, INK);
  });

  const textWidthLimit = CONTENT_WIDTH - QR_SIZE - 20;
  let footerTop2 = footerTop + 18;
  for (const line of wrapText('Fale com nosso time de especialistas', 10, textWidthLimit, true)) {
    placeText(canvas, line, MARGIN, footerTop2, 10, { bold: true });
    footerTop2 += 13;
  }
  footerTop2 += 2;
  placeText(canvas, `WhatsApp ${data.contact.phoneDisplay}`, MARGIN, footerTop2, 9, { color: ACCENT });
  footerTop2 += 12;
  for (const line of wrapText(data.contact.hours, 8, textWidthLimit).slice(0, 2)) {
    placeText(canvas, line, MARGIN, footerTop2, 8, { color: MUTED });
    footerTop2 += 10;
  }
  for (const line of wrapText(data.noPriceNote, 7.5, textWidthLimit).slice(0, 2)) {
    placeText(canvas, line, MARGIN, footerTop2, 7.5, { color: MUTED });
    footerTop2 += 9;
  }

  return assemblePdf(canvas, data);
}
