import { describe, expect, it } from 'vitest';
import { exifOrientation, minimalOrientationApp1, stripImageMetadata } from '../../api/_lib/imageMetadata.js';

const ASCII = new TextEncoder();

function bytes(...parts: Array<number | number[] | Uint8Array | string>): Uint8Array {
  const chunks = parts.map((part) => {
    if (typeof part === 'number') return Uint8Array.of(part);
    if (typeof part === 'string') return ASCII.encode(part);
    return part instanceof Uint8Array ? part : Uint8Array.from(part);
  });
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const chunk of chunks) { out.set(chunk, at); at += chunk.length; }
  return out;
}

function jpegSegment(marker: number, payload: Uint8Array): Uint8Array {
  const length = payload.length + 2;
  return bytes(0xff, marker, (length >> 8) & 0xff, length & 0xff, payload);
}

/** EXIF big-endian com Orientation, GPS (IFD apontada) e Artist. */
function exifPayload(orientation: number): Uint8Array {
  const entries: number[] = [];
  const push = (tag: number, type: number, count: number, value: number[]) => {
    entries.push((tag >> 8) & 0xff, tag & 0xff, 0x00, type, (count >>> 24) & 0xff, (count >>> 16) & 0xff, (count >>> 8) & 0xff, count & 0xff, ...value);
  };
  // Artist (0x013b, ASCII) com offset para o texto depois da IFD.
  const artistText = ASCII.encode('Fulano Fotografo\0');
  const ifdCount = 3;
  const ifdBytes = 2 + ifdCount * 12 + 4;
  const artistOffset = 8 + ifdBytes;
  push(0x0112, 3, 1, [0x00, orientation, 0x00, 0x00]);
  push(0x013b, 2, artistText.length, [(artistOffset >>> 24) & 0xff, (artistOffset >>> 16) & 0xff, (artistOffset >>> 8) & 0xff, artistOffset & 0xff]);
  // GPS IFD pointer (0x8825) — o alvo não precisa ser válido para o teste: o
  // ponto é que a tag desaparece junto com o APP1.
  push(0x8825, 4, 1, [0x00, 0x00, 0x00, 0x7f]);
  return bytes(
    'Exif\0\0',
    [0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08],
    [0x00, ifdCount],
    entries,
    [0x00, 0x00, 0x00, 0x00],
    artistText,
  );
}

const APP0_JFIF = jpegSegment(0xe0, bytes('JFIF\0', [0x01, 0x02, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00]));
const SOF0 = jpegSegment(0xc0, Uint8Array.of(0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x11, 0x00));
const SCAN = bytes(0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0xaa, 0xbb, 0xff, 0x00, 0xcc, 0xff, 0xd9);

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const length = data.length;
  return bytes([(length >>> 24) & 0xff, (length >>> 16) & 0xff, (length >>> 8) & 0xff, length & 0xff], type, data, [0x00, 0x00, 0x00, 0x00]);
}

const PNG_SIGNATURE = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);

function webpChunk(type: string, data: Uint8Array): Uint8Array {
  const size = data.length;
  const padding = size % 2 === 1 ? Uint8Array.of(0x00) : new Uint8Array();
  return bytes(type, [size & 0xff, (size >>> 8) & 0xff, (size >>> 16) & 0xff, (size >>> 24) & 0xff], data, padding);
}

function webpFile(...chunks: Uint8Array[]): Uint8Array {
  const body = bytes(...chunks);
  const riffSize = 4 + body.length;
  return bytes('RIFF', [riffSize & 0xff, (riffSize >>> 8) & 0xff, (riffSize >>> 16) & 0xff, (riffSize >>> 24) & 0xff], 'WEBP', body);
}

describe('D11: remoção de metadados de imagem nos bytes', () => {
  describe('JPEG', () => {
    it('tira GPS, autor e câmera e preserva a Orientation em um APP1 mínimo', () => {
      const original = bytes(0xff, 0xd8, APP0_JFIF, jpegSegment(0xe1, exifPayload(6)), SOF0, SCAN);
      const { bytes: cleaned, changed } = stripImageMetadata('image/jpeg', original);
      expect(changed).toBe(true);
      // O texto do autor não sobrevive.
      expect(Buffer.from(cleaned).includes(Buffer.from('Fulano Fotografo'))).toBe(false);
      // A orientação sobrevive, e só ela.
      const app1Start = cleaned.indexOf(0xe1) - 1;
      expect(cleaned[app1Start]).toBe(0xff);
      const payload = cleaned.subarray(app1Start + 4, app1Start + 4 + 32);
      expect(exifOrientation(payload)).toBe(6);
      expect(payload.length).toBe(32);
      // O arquivo limpo é menor, e o scan comprimido fica intacto.
      expect(cleaned.length).toBeLessThan(original.length);
      expect(Buffer.from(cleaned).includes(Buffer.from(SCAN))).toBe(true);
    });

    it('segunda passada sobre o arquivo já limpo responde "nada mudou"', () => {
      const original = bytes(0xff, 0xd8, APP0_JFIF, jpegSegment(0xe1, exifPayload(6)), SOF0, SCAN);
      const first = stripImageMetadata('image/jpeg', original);
      const second = stripImageMetadata('image/jpeg', first.bytes);
      expect(second.changed).toBe(false);
      expect(second.bytes).toEqual(first.bytes);
    });

    it('JPEG sem Orientation sai sem nenhum APP1', () => {
      const exifSemOrientation = bytes('Exif\0\0', [0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08], [0x00, 0x01], [0x01, 0x3b, 0x00, 0x02, 0x00, 0x00, 0x00, 0x01, 0x41, 0x00, 0x00, 0x00], [0x00, 0x00, 0x00, 0x00]);
      const original = bytes(0xff, 0xd8, APP0_JFIF, jpegSegment(0xe1, exifSemOrientation), SOF0, SCAN);
      const { bytes: cleaned, changed } = stripImageMetadata('image/jpeg', original);
      expect(changed).toBe(true);
      for (let at = 2; at + 1 < cleaned.length; at += 1) {
        if (cleaned[at] === 0xff && cleaned[at + 1] === 0xe1) throw new Error(`APP1 sobreviveu em ${at}`);
      }
    });

    it('Orientation = 1 (normal) não gera APP1: não há o que preservar', () => {
      const original = bytes(0xff, 0xd8, APP0_JFIF, jpegSegment(0xe1, exifPayload(1)), SOF0, SCAN);
      const { bytes: cleaned } = stripImageMetadata('image/jpeg', original);
      for (let at = 2; at + 1 < cleaned.length; at += 1) {
        if (cleaned[at] === 0xff && cleaned[at + 1] === 0xe1) throw new Error(`APP1 sobreviveu em ${at}`);
      }
    });

    it('APP1 que é XMP, não EXIF, sai sem deixar APP1 nenhum', () => {
      const xmp = bytes('http://ns.adobe.com/xap/1.0/\0', '<x:xmpmeta><dc:creator>Fulano</dc:creator></x:xmpmeta>');
      const original = bytes(0xff, 0xd8, APP0_JFIF, jpegSegment(0xe1, xmp), SOF0, SCAN);
      const { bytes: cleaned, changed } = stripImageMetadata('image/jpeg', original);
      expect(changed).toBe(true);
      expect(Buffer.from(cleaned).includes(Buffer.from('dc:creator'))).toBe(false);
      for (let at = 2; at + 1 < cleaned.length; at += 1) {
        if (cleaned[at] === 0xff && cleaned[at + 1] === 0xe1) throw new Error(`APP1 sobreviveu em ${at}`);
      }
    });

    it('APP13 do Photoshop e COM saem; APP2 do perfil de cor fica', () => {
      const icc = jpegSegment(0xe2, bytes('ICC_PROFILE\0', [0x01, 0x01, 0xde, 0xad, 0xbe, 0xef]));
      const original = bytes(
        0xff, 0xd8, APP0_JFIF,
        jpegSegment(0xed, bytes('Photoshop 3.0\0', [0x38, 0x42, 0x49, 0x4d])),
        jpegSegment(0xfe, ASCII.encode('camera Canon EOS')),
        icc, SOF0, SCAN,
      );
      const { bytes: cleaned, changed } = stripImageMetadata('image/jpeg', original);
      expect(changed).toBe(true);
      expect(Buffer.from(cleaned).includes(Buffer.from('Photoshop 3.0'))).toBe(false);
      expect(Buffer.from(cleaned).includes(Buffer.from('camera Canon EOS'))).toBe(false);
      expect(Buffer.from(cleaned).includes(Buffer.from('ICC_PROFILE'))).toBe(true);
    });

    it('JPEG sem metadado nenhum volta idêntico, sem regravação', () => {
      const original = bytes(0xff, 0xd8, APP0_JFIF, SOF0, SCAN);
      const result = stripImageMetadata('image/jpeg', original);
      expect(result.changed).toBe(false);
      expect(result.bytes).toBe(original);
    });

    it.each([
      ['vazio', new Uint8Array()],
      ['só o SOI', Uint8Array.of(0xff, 0xd8)],
      ['comprimento truncado', Uint8Array.of(0xff, 0xd8, 0xff, 0xe1, 0x00)],
      ['segmento declara mais do que existe', Uint8Array.of(0xff, 0xd8, 0xff, 0xe1, 0x7f, 0xff, 0x41)],
      ['comprimento menor que 2', Uint8Array.of(0xff, 0xd8, 0xff, 0xe1, 0x00, 0x01)],
      ['fora de sincronia', Uint8Array.of(0xff, 0xd8, 0x41, 0x41, 0x41)],
      ['não é JPEG', ASCII.encode('isto nao e imagem')],
    ])('arquivo malformado (%s) volta intacto em vez de estourar', (_caso, entrada) => {
      const result = stripImageMetadata('image/jpeg', entrada);
      expect(result.changed).toBe(false);
      expect(result.bytes).toBe(entrada);
    });

    it('EXIF forjado com IFD fora do buffer não derruba a leitura', () => {
      const forjado = bytes('Exif\0\0', [0x4d, 0x4d, 0x00, 0x2a, 0x7f, 0xff, 0xff, 0xff]);
      expect(exifOrientation(forjado)).toBeNull();
      const original = bytes(0xff, 0xd8, APP0_JFIF, jpegSegment(0xe1, forjado), SOF0, SCAN);
      const { changed } = stripImageMetadata('image/jpeg', original);
      expect(changed).toBe(true);
    });

    it('APP1 mínimo é determinístico e tem 36 bytes de segmento', () => {
      expect(minimalOrientationApp1(6)).toEqual(minimalOrientationApp1(6));
      expect(minimalOrientationApp1(6).length).toBe(36);
      expect(minimalOrientationApp1(6)).not.toEqual(minimalOrientationApp1(3));
      expect(exifOrientation(minimalOrientationApp1(8).subarray(4))).toBe(8);
    });
  });

  describe('PNG', () => {
    it('tira eXIf, tEXt, zTXt e iTXt e mantém IHDR, iCCP e IDAT', () => {
      const original = bytes(
        PNG_SIGNATURE,
        pngChunk('IHDR', Uint8Array.of(0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0)),
        pngChunk('iCCP', bytes('perfil\0', [0x00, 0xde, 0xad])),
        pngChunk('eXIf', exifPayload(6).subarray(6)),
        pngChunk('tEXt', bytes('Author\0', 'Fulano Fotografo')),
        pngChunk('iTXt', bytes('XML:com.adobe.xmp\0', [0, 0], '\0\0', '<dc:creator>Fulano</dc:creator>')),
        pngChunk('zTXt', bytes('Comment\0', [0x00, 0x78, 0x9c])),
        pngChunk('IDAT', Uint8Array.of(0x78, 0x9c, 0x01, 0x02)),
        pngChunk('IEND', new Uint8Array()),
      );
      const { bytes: cleaned, changed } = stripImageMetadata('image/png', original);
      expect(changed).toBe(true);
      const text = Buffer.from(cleaned);
      expect(text.includes(Buffer.from('Fulano Fotografo'))).toBe(false);
      expect(text.includes(Buffer.from('dc:creator'))).toBe(false);
      expect(text.includes(Buffer.from('eXIf'))).toBe(false);
      expect(text.includes(Buffer.from('IHDR'))).toBe(true);
      expect(text.includes(Buffer.from('iCCP'))).toBe(true);
      expect(text.includes(Buffer.from('IDAT'))).toBe(true);
      expect(text.includes(Buffer.from('IEND'))).toBe(true);
      // LIMITAÇÃO DECLARADA: a orientação do PNG vive no eXIf e é descartada
      // com ele. Não há APP1 mínimo equivalente para gravar de volta.
      expect(text.includes(Buffer.from('Exif'))).toBe(false);
    });

    it('segunda passada responde "nada mudou"', () => {
      const original = bytes(PNG_SIGNATURE, pngChunk('tEXt', bytes('Author\0', 'X')), pngChunk('IEND', new Uint8Array()));
      const first = stripImageMetadata('image/png', original);
      expect(first.changed).toBe(true);
      expect(stripImageMetadata('image/png', first.bytes).changed).toBe(false);
    });

    it('lixo depois do IEND não é copiado para o arquivo limpo', () => {
      const original = bytes(
        PNG_SIGNATURE,
        pngChunk('tEXt', bytes('Author\0', 'Fulano')),
        pngChunk('IEND', new Uint8Array()),
        ASCII.encode('APENDICE QUE NAO E PNG'),
      );
      const { bytes: cleaned } = stripImageMetadata('image/png', original);
      expect(Buffer.from(cleaned).includes(Buffer.from('APENDICE QUE NAO E PNG'))).toBe(false);
    });

    it.each([
      ['chunk declara mais do que existe', bytes(PNG_SIGNATURE, [0x7f, 0xff, 0xff, 0xff], 'tEXt')],
      ['comprimento acima do teto do formato', bytes(PNG_SIGNATURE, [0xff, 0xff, 0xff, 0xff], 'tEXt', [0x00, 0x00, 0x00, 0x00])],
      ['assinatura errada', ASCII.encode('nao e png de verdade')],
    ])('PNG malformado (%s) volta intacto', (_caso, entrada) => {
      const result = stripImageMetadata('image/png', entrada);
      expect(result.changed).toBe(false);
      expect(result.bytes).toBe(entrada);
    });
  });

  describe('WebP', () => {
    it('tira EXIF e XMP, limpa os bits do VP8X e corrige o tamanho do RIFF', () => {
      const vp8xComMetadado = Uint8Array.of(0x0c, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00);
      const original = webpFile(
        webpChunk('VP8X', vp8xComMetadado),
        webpChunk('ICCP', bytes('perfil de cor')),
        webpChunk('VP8 ', Uint8Array.of(0x01, 0x02, 0x03)),
        webpChunk('EXIF', exifPayload(6).subarray(6)),
        webpChunk('XMP ', ASCII.encode('<dc:creator>Fulano</dc:creator>')),
      );
      const { bytes: cleaned, changed } = stripImageMetadata('image/webp', original);
      expect(changed).toBe(true);
      const text = Buffer.from(cleaned);
      expect(text.includes(Buffer.from('dc:creator'))).toBe(false);
      expect(text.includes(Buffer.from('EXIF'))).toBe(false);
      expect(text.includes(Buffer.from('XMP '))).toBe(false);
      expect(text.includes(Buffer.from('perfil de cor'))).toBe(true);
      // Os bits de EXIF/XMP do VP8X saem: o cabeçalho não anuncia o que não existe.
      const vp8xAt = cleaned.indexOf(0x56); // 'V' de VP8X
      expect(cleaned[vp8xAt + 8]! & 0x0c).toBe(0);
      // O tamanho do RIFF acompanha o arquivo encurtado.
      const declared = cleaned[4]! | (cleaned[5]! << 8) | (cleaned[6]! << 16) | (cleaned[7]! << 24);
      expect(declared).toBe(cleaned.length - 8);
    });

    it('chunk de tamanho ímpar mantém o byte de preenchimento', () => {
      const original = webpFile(
        webpChunk('VP8 ', Uint8Array.of(0x01, 0x02, 0x03)),
        webpChunk('XMP ', ASCII.encode('x')),
      );
      const { bytes: cleaned } = stripImageMetadata('image/webp', original);
      const declared = cleaned[4]! | (cleaned[5]! << 8) | (cleaned[6]! << 16) | (cleaned[7]! << 24);
      expect(declared).toBe(cleaned.length - 8);
      expect(cleaned.length % 2).toBe(0);
    });

    it('segunda passada responde "nada mudou"', () => {
      const original = webpFile(webpChunk('VP8 ', Uint8Array.of(1, 2)), webpChunk('EXIF', Uint8Array.of(9)));
      const first = stripImageMetadata('image/webp', original);
      expect(first.changed).toBe(true);
      expect(stripImageMetadata('image/webp', first.bytes).changed).toBe(false);
    });

    it.each([
      ['chunk declara mais do que o arquivo tem', bytes('RIFF', [0x20, 0x00, 0x00, 0x00], 'WEBP', 'EXIF', [0x7f, 0xff, 0xff, 0xff])],
      ['não é RIFF', ASCII.encode('nao e webp nenhum')],
      ['RIFF sem WEBP', bytes('RIFF', [0x10, 0x00, 0x00, 0x00], 'AVI ', 'EXIF')],
    ])('WebP malformado (%s) volta intacto', (_caso, entrada) => {
      const result = stripImageMetadata('image/webp', entrada);
      expect(result.changed).toBe(false);
      expect(result.bytes).toBe(entrada);
    });
  });

  it('tipo fora da lista volta intacto: quem recusa tipo é a assinatura, não esta função', () => {
    const pdf = ASCII.encode('%PDF-1.7 ...');
    const result = stripImageMetadata('application/pdf', pdf);
    expect(result.changed).toBe(false);
    expect(result.bytes).toBe(pdf);
  });
});
