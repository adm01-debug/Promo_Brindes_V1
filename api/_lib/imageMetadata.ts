// D11 / PF-35: remoção de metadados de imagem no servidor, direto nos bytes.
//
// Por que no servidor: o navegador não é confiável e o metadado pode estar no
// fim do arquivo, depois do trecho que a assinatura confere. Por que nos bytes,
// sem biblioteca: a decisão D11 recusou dependência nativa nova (`sharp`) —
// aqui não há decodificação de imagem, só a caminhada pelos contêineres.
//
// O que sai: GPS, autor e dados da câmera.
//   JPEG  — APP1 (0xFFE1), APP13/Photoshop IRB (0xFFED) e COM (0xFFFE).
//   PNG   — eXIf, tEXt, zTXt, iTXt.
//   WebP  — chunks EXIF e XMP, e os bits correspondentes do VP8X.
// O que fica: o perfil de cor (JPEG APP2/ICC_PROFILE, PNG iCCP/sRGB/gAMA/cHRM,
// WebP ICCP) e todo o resto do arquivo.
//
// Orientação no JPEG: a tag Orientation (0x0112) mora no EXIF, que é o próprio
// APP1. Tirar o APP1 inteiro descartaria a orientação, e a foto de celular
// tirada na vertical apareceria deitada. Por isso, quando o EXIF original tem
// Orientation de 2 a 8, é gravado um APP1 MÍNIMO novo só com essa tag. Ele é
// determinístico, então a segunda passada sobre o arquivo já limpo responde
// "nada mudou" — o que o fluxo de verificação exige.
//
// No PNG e no WebP a orientação é descartada junto com o eXIf/EXIF: não há
// equivalente mínimo para gravar de volta sem reescrever o contêiner. A
// limitação está declarada nos testes.

const ASCII = new TextEncoder();

/** Marcadores JPEG cujo segmento inteiro é descartado. */
const JPEG_DROPPED_MARKERS = new Set([0xe1, 0xed, 0xfe]);
/** Chunks PNG descartados. */
const PNG_DROPPED_CHUNKS = new Set(['eXIf', 'tEXt', 'zTXt', 'iTXt']);
/** Chunks WebP descartados. */
const WEBP_DROPPED_CHUNKS = new Set(['EXIF', 'XMP ']);
/** VP8X: bit 3 = EXIF, bit 2 = XMP. Limpar os dois mantém o cabeçalho coerente. */
const VP8X_METADATA_FLAGS = 0x0c;

const EXIF_HEADER = ASCII.encode('Exif\0\0');
const ORIENTATION_TAG = 0x0112;
const TIFF_TYPE_SHORT = 3;

export interface StripResult {
  bytes: Uint8Array;
  /** false quando nada foi removido: o chamador não precisa regravar o objeto. */
  changed: boolean;
}

function unchanged(bytes: Uint8Array): StripResult {
  return { bytes, changed: false };
}

function sameBytes(left: Uint8Array, right: Uint8Array, offset = 0): boolean {
  if (left.length < offset + right.length) return false;
  for (let index = 0; index < right.length; index += 1) {
    if (left[offset + index] !== right[index]) return false;
  }
  return true;
}

function concat(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

function fourCC(bytes: Uint8Array, offset: number): string {
  let text = '';
  for (let index = 0; index < 4; index += 1) text += String.fromCharCode(bytes[offset + index] ?? 0);
  return text;
}

/**
 * Orientação declarada no payload de um APP1 EXIF, ou null quando o APP1 não é
 * EXIF, está truncado, ou não traz a tag. Só a IFD0 é lida: é onde a
 * Orientation vive; nada mais do TIFF é interpretado.
 */
export function exifOrientation(app1Payload: Uint8Array): number | null {
  if (!sameBytes(app1Payload, EXIF_HEADER)) return null;
  const tiff = app1Payload.subarray(EXIF_HEADER.length);
  if (tiff.length < 8) return null;
  const little = tiff[0] === 0x49 && tiff[1] === 0x49;
  const big = tiff[0] === 0x4d && tiff[1] === 0x4d;
  if (!little && !big) return null;
  const readU16 = (at: number) => (little ? tiff[at]! | (tiff[at + 1]! << 8) : (tiff[at]! << 8) | tiff[at + 1]!);
  const readU32 = (at: number) => (little
    ? (tiff[at]! | (tiff[at + 1]! << 8) | (tiff[at + 2]! << 16) | (tiff[at + 3]! << 24)) >>> 0
    : ((tiff[at]! << 24) | (tiff[at + 1]! << 16) | (tiff[at + 2]! << 8) | tiff[at + 3]!) >>> 0);
  if (readU16(2) !== 0x2a) return null;
  const ifdStart = readU32(4);
  // Limites conferidos antes de cada leitura: um EXIF forjado não pode fazer o
  // laço ler fora do buffer nem rodar por muito tempo.
  if (ifdStart < 8 || ifdStart + 2 > tiff.length) return null;
  const entries = readU16(ifdStart);
  if (entries < 1 || ifdStart + 2 + entries * 12 > tiff.length) return null;
  for (let index = 0; index < entries; index += 1) {
    const entry = ifdStart + 2 + index * 12;
    if (readU16(entry) !== ORIENTATION_TAG) continue;
    if (readU16(entry + 2) !== TIFF_TYPE_SHORT || readU32(entry + 4) !== 1) return null;
    const value = readU16(entry + 8);
    return value >= 1 && value <= 8 ? value : null;
  }
  return null;
}

/**
 * APP1 mínimo com uma única tag Orientation. 34 bytes de segmento, sempre os
 * mesmos para a mesma orientação — é o que torna a segunda passada um no-op.
 * Escrito em big-endian ('MM') independentemente da ordem do original: o valor
 * é o mesmo e o resultado fica determinístico.
 */
export function minimalOrientationApp1(orientation: number): Uint8Array {
  const payload = new Uint8Array(32);
  payload.set(EXIF_HEADER, 0);
  const tiff = payload.subarray(EXIF_HEADER.length);
  tiff[0] = 0x4d;
  tiff[1] = 0x4d;
  tiff[2] = 0x00;
  tiff[3] = 0x2a;
  tiff[4] = 0x00;
  tiff[5] = 0x00;
  tiff[6] = 0x00;
  tiff[7] = 0x08; // IFD0 começa imediatamente depois do cabeçalho TIFF
  tiff[8] = 0x00;
  tiff[9] = 0x01; // uma entrada
  tiff[10] = (ORIENTATION_TAG >> 8) & 0xff;
  tiff[11] = ORIENTATION_TAG & 0xff;
  tiff[12] = 0x00;
  tiff[13] = TIFF_TYPE_SHORT;
  tiff[14] = 0x00;
  tiff[15] = 0x00;
  tiff[16] = 0x00;
  tiff[17] = 0x01; // count = 1
  tiff[18] = 0x00;
  tiff[19] = orientation & 0xff;
  // tiff[20..21] = preenchimento do campo de valor; tiff[22..25] = próxima IFD = 0
  const segment = new Uint8Array(4 + payload.length);
  segment[0] = 0xff;
  segment[1] = 0xe1;
  segment[2] = ((payload.length + 2) >> 8) & 0xff;
  segment[3] = (payload.length + 2) & 0xff;
  segment.set(payload, 4);
  return segment;
}

function stripJpeg(bytes: Uint8Array): StripResult {
  if (!(bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8)) return unchanged(bytes);
  const head: Uint8Array[] = [bytes.subarray(0, 2)];
  const kept: Uint8Array[] = [];
  let orientation: number | null = null;
  let removed = false;
  let at = 2;
  // Até o SOS. Os dados comprimidos depois dele não têm estrutura de segmento
  // (trazem FF00 de stuffing e marcadores RSTn), então são copiados como estão.
  while (at + 1 < bytes.length) {
    if (bytes[at] !== 0xff) return unchanged(bytes); // fora de sincronia: não mexe
    let marker = bytes[at + 1]!;
    // Sequência de 0xFF de preenchimento é legal antes de um marcador.
    let markerAt = at + 1;
    while (marker === 0xff && markerAt + 1 < bytes.length) {
      markerAt += 1;
      marker = bytes[markerAt]!;
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      kept.push(bytes.subarray(at, markerAt + 1));
      at = markerAt + 1;
      continue;
    }
    if (marker === 0xd9) { // EOI sem SOS: arquivo sem imagem, nada a copiar depois
      kept.push(bytes.subarray(at, markerAt + 1));
      break;
    }
    if (markerAt + 2 >= bytes.length) return unchanged(bytes); // comprimento truncado
    const length = (bytes[markerAt + 1]! << 8) | bytes[markerAt + 2]!;
    if (length < 2) return unchanged(bytes);
    const segmentEnd = markerAt + 1 + length;
    if (segmentEnd > bytes.length) return unchanged(bytes); // segmento declara mais do que existe
    if (marker === 0xda) { // SOS: daqui em diante é cópia literal
      kept.push(bytes.subarray(at, bytes.length));
      break;
    }
    if (JPEG_DROPPED_MARKERS.has(marker)) {
      if (marker === 0xe1 && orientation === null) {
        const found = exifOrientation(bytes.subarray(markerAt + 3, segmentEnd));
        // 1 é "normal": não vale gravar APP1 para dizer isso.
        if (found !== null && found >= 2 && found <= 8) orientation = found;
      }
      removed = true;
      at = segmentEnd;
      continue;
    }
    // APP0 fica junto ao SOI para o APP1 mínimo entrar depois dele, como pede
    // a ordem canônica do JFIF.
    if (marker === 0xe0 && kept.length === 0) head.push(bytes.subarray(at, segmentEnd));
    else kept.push(bytes.subarray(at, segmentEnd));
    at = segmentEnd;
  }
  if (!removed) return unchanged(bytes);
  const rebuilt = orientation === null
    ? concat([...head, ...kept])
    : concat([...head, minimalOrientationApp1(orientation), ...kept]);
  return { bytes: rebuilt, changed: rebuilt.length !== bytes.length || !sameBytes(bytes, rebuilt) };
}

function stripPng(bytes: Uint8Array): StripResult {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length < 8 || !sameBytes(bytes, Uint8Array.from(signature))) return unchanged(bytes);
  const parts: Uint8Array[] = [bytes.subarray(0, 8)];
  let removed = false;
  let at = 8;
  while (at + 8 <= bytes.length) {
    const length = ((bytes[at]! << 24) | (bytes[at + 1]! << 16) | (bytes[at + 2]! << 8) | bytes[at + 3]!) >>> 0;
    // 2^31-1 é o teto do próprio formato; acima disso o arquivo está corrompido.
    if (length > 0x7fffffff) return unchanged(bytes);
    const type = fourCC(bytes, at + 4);
    const chunkEnd = at + 12 + length;
    if (chunkEnd > bytes.length) return unchanged(bytes);
    if (PNG_DROPPED_CHUNKS.has(type)) removed = true;
    else parts.push(bytes.subarray(at, chunkEnd));
    at = chunkEnd;
    if (type === 'IEND') break;
  }
  if (!removed) return unchanged(bytes);
  // O que vier depois do IEND não é PNG e não é copiado.
  return { bytes: concat(parts), changed: true };
}

function stripWebp(bytes: Uint8Array): StripResult {
  if (bytes.length < 12 || fourCC(bytes, 0) !== 'RIFF' || fourCC(bytes, 8) !== 'WEBP') return unchanged(bytes);
  const declared = (bytes[4]! | (bytes[5]! << 8) | (bytes[6]! << 16) | (bytes[7]! << 24)) >>> 0;
  const limit = Math.min(bytes.length, 8 + declared);
  const chunks: Uint8Array[] = [];
  let removed = false;
  let at = 12;
  while (at + 8 <= limit) {
    const type = fourCC(bytes, at);
    const size = (bytes[at + 4]! | (bytes[at + 5]! << 8) | (bytes[at + 6]! << 16) | (bytes[at + 7]! << 24)) >>> 0;
    const padded = size + (size % 2);
    const chunkEnd = at + 8 + padded;
    if (size > 0x7fffffff || chunkEnd > limit) return unchanged(bytes);
    if (WEBP_DROPPED_CHUNKS.has(type)) {
      removed = true;
    } else if (type === 'VP8X' && size >= 4 && (bytes[at + 8]! & VP8X_METADATA_FLAGS) !== 0) {
      // O cabeçalho estendido anuncia EXIF/XMP por bit. Deixar o bit ligado com
      // o chunk fora produz arquivo incoerente, então o bit sai também.
      const copy = bytes.slice(at, chunkEnd);
      copy[8] = copy[8]! & ~VP8X_METADATA_FLAGS;
      chunks.push(copy);
      removed = true;
    } else {
      chunks.push(bytes.subarray(at, chunkEnd));
    }
    at = chunkEnd;
  }
  if (!removed) return unchanged(bytes);
  const body = concat(chunks);
  const out = new Uint8Array(12 + body.length);
  out.set(bytes.subarray(0, 12), 0);
  out.set(body, 12);
  const riffSize = 4 + body.length; // 'WEBP' + chunks
  out[4] = riffSize & 0xff;
  out[5] = (riffSize >> 8) & 0xff;
  out[6] = (riffSize >> 16) & 0xff;
  out[7] = (riffSize >> 24) & 0xff;
  return { bytes: out, changed: true };
}

/**
 * Remove os metadados de identificação do tipo declarado. Tipo que não é
 * imagem conhecida volta intacto com `changed: false` — quem decide se o tipo
 * é aceitável é `matchesDeclaredFileSignature`, não esta função.
 */
export function stripImageMetadata(mimeType: string, bytes: Uint8Array): StripResult {
  if (mimeType === 'image/jpeg') return stripJpeg(bytes);
  if (mimeType === 'image/png') return stripPng(bytes);
  if (mimeType === 'image/webp') return stripWebp(bytes);
  return unchanged(bytes);
}
