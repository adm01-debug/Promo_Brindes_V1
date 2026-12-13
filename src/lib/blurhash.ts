/**
 * Z-069 ? Blurhash sem dependência: decodifica no navegador e codifica no script
 * de geração (scripts/generate-blurhashes.mjs). Porta do algoritmo de referência
 * (base 83, componentes DC + AC em cosseno transformado).
 */
const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~';

function decode83(text: string): number {
  let value = 0;
  for (let index = 0; index < text.length; index += 1) {
    const digit = ALPHABET.indexOf(text.charAt(index));
    if (digit < 0) return -1;
    value = value * 83 + digit;
  }
  return value;
}

function encode83(value: number, length: number): string {
  let rest = value;
  let out = '';
  for (let index = length - 1; index >= 0; index -= 1) {
    out = ALPHABET.charAt(rest % 83) + out;
    rest = Math.floor(rest / 83);
  }
  return out;
}

function srgbToLinear(value: number): number {
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(value: number): number {
  return value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;
}

function signPow(value: number, exponent: number): number {
  return Math.sign(value) * Math.abs(value) ** exponent;
}

function toByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value * 255)));
}

/** Pixels RGBA prontos para `putImageData`; `null` quando o hash é inválido. */
export function decodeBlurhash(hash: string, width: number, height: number, punch = 1): Uint8ClampedArray | null {
  if (!hash || width < 1 || height < 1) return null;
  const sizeFlag = decode83(hash[0] ?? '');
  if (sizeFlag < 0) return null;
  const componentsY = Math.floor(sizeFlag / 9) + 1;
  const componentsX = (sizeFlag % 9) + 1;
  if (componentsX > 9 || componentsY > 9 || hash.length < 4 + 2 * componentsX * componentsY) return null;
  const quantisedMaximum = decode83(hash.charAt(1));
  if (quantisedMaximum < 0) return null;
  const maximumValue = ((quantisedMaximum + 1) / 166) * punch;

  const colors: Array<[number, number, number]> = [];
  const dc = decode83(hash.slice(2, 6));
  if (dc < 0) return null;
  colors.push([srgbToLinear(((dc >> 16) & 255) / 255), srgbToLinear(((dc >> 8) & 255) / 255), srgbToLinear((dc & 255) / 255)]);
  for (let index = 1; index < componentsX * componentsY; index += 1) {
    const value = decode83(hash.slice(4 + index * 2, 6 + index * 2));
    if (value < 0) return null;
    const quantisedR = Math.floor(value / (19 * 19));
    const quantisedG = Math.floor(value / 19) % 19;
    const quantisedB = value % 19;
    colors.push([
      signPow((quantisedR - 9) / 9, 2) * maximumValue,
      signPow((quantisedG - 9) / 9, 2) * maximumValue,
      signPow((quantisedB - 9) / 9, 2) * maximumValue,
    ]);
  }

  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let j = 0; j < componentsY; j += 1) {
        for (let i = 0; i < componentsX; i += 1) {
          const basis = Math.cos((Math.PI * x * i) / width) * Math.cos((Math.PI * y * j) / height);
          const color = colors[i + j * componentsX]!;
          r += color[0] * basis;
          g += color[1] * basis;
          b += color[2] * basis;
        }
      }
      const offset = 4 * (x + y * width);
      pixels[offset] = toByte(linearToSrgb(r));
      pixels[offset + 1] = toByte(linearToSrgb(g));
      pixels[offset + 2] = toByte(linearToSrgb(b));
      pixels[offset + 3] = 255;
    }
  }
  return pixels;
}

/** Codifica RGBA em blurhash (usado pelo script local, nunca no bundle público). */
export function encodeBlurhash(pixels: Uint8ClampedArray, width: number, height: number, componentsX = 4, componentsY = 3): string | null {
  if (!pixels || width < 1 || height < 1) return null;
  if (componentsX < 1 || componentsX > 9 || componentsY < 1 || componentsY > 9) return null;
  const factors: Array<Array<[number, number, number]>> = [];
  for (let j = 0; j < componentsY; j += 1) {
    const row: Array<[number, number, number]> = [];
    for (let i = 0; i < componentsX; i += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const basis = Math.cos((Math.PI * x * i) / width) * Math.cos((Math.PI * y * j) / height);
          const offset = 4 * (x + y * width);
          r += basis * srgbToLinear(pixels[offset]! / 255);
          g += basis * srgbToLinear(pixels[offset + 1]! / 255);
          b += basis * srgbToLinear(pixels[offset + 2]! / 255);
        }
      }
      const normalisation = (i === 0 && j === 0 ? 1 : 2) / (width * height);
      row.push([r * normalisation, g * normalisation, b * normalisation]);
    }
    factors.push(row);
  }

  const dc = factors[0]![0]!;
  let hash = encode83((componentsX - 1) + (componentsY - 1) * 9, 1);
  let maximumValue = 0;
  for (let j = 0; j < componentsY; j += 1) {
    for (let i = 0; i < componentsX; i += 1) {
      if (i === 0 && j === 0) continue;
      for (const channel of factors[j]![i]!) maximumValue = Math.max(maximumValue, Math.abs(channel));
    }
  }
  const quantisedMaximum = Math.floor(maximumValue * 166 - 0.5);
  hash += encode83(Math.max(0, Math.min(82, quantisedMaximum)), 1);

  const linearDc = [dc[0], dc[1], dc[2]].map((channel) => toByte(linearToSrgb(channel)));
  hash += encode83((linearDc[0]! << 16) + (linearDc[1]! << 8) + linearDc[2]!, 4);

  const quantise = (channel: number) => {
    if (maximumValue <= 0) return 9;
    return Math.max(0, Math.min(18, Math.floor(signPow(channel / maximumValue, 0.5) * 9 + 9.5)));
  };
  for (let j = 0; j < componentsY; j += 1) {
    for (let i = 0; i < componentsX; i += 1) {
      if (i === 0 && j === 0) continue;
      const [r, g, b] = factors[j]![i]!;
      hash += encode83(quantise(r) * 19 * 19 + quantise(g) * 19 + quantise(b), 2);
    }
  }
  return hash;
}
