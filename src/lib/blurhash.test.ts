import { describe, expect, it } from 'vitest';
import { decodeBlurhash, encodeBlurhash } from './blurhash';

function solidPixels(size: number, color: [number, number, number]): Uint8ClampedArray {
  const pixels = new Uint8ClampedArray(size * size * 4);
  for (let index = 0; index < size * size; index += 1) {
    pixels[index * 4] = color[0];
    pixels[index * 4 + 1] = color[1];
    pixels[index * 4 + 2] = color[2];
    pixels[index * 4 + 3] = 255;
  }
  return pixels;
}

describe('blurhash', () => {
  it('decodifica um hash conhecido em RGBA opaco do tamanho pedido', () => {
    const pixels = decodeBlurhash('LEHV6nWB2yk8pyo0adR*.7kCMdnj', 32, 32);
    expect(pixels).not.toBeNull();
    expect(pixels!.length).toBe(32 * 32 * 4);
    expect(pixels![3]).toBe(255);
    expect(pixels![32 * 32 * 4 - 1]).toBe(255);
  });

  it('recusa hash vazio, curto ou fora do alfabeto base83', () => {
    expect(decodeBlurhash('', 32, 32)).toBeNull();
    expect(decodeBlurhash('abc', 32, 32)).toBeNull();
    expect(decodeBlurhash('###', 32, 32)).toBeNull();
    expect(decodeBlurhash('LEHV6nWB2yk8pyo0adR*.7kCMdnj', 0, 32)).toBeNull();
  });

  it('ida e volta preserva a cor média', () => {
    const hash = encodeBlurhash(solidPixels(8, [210, 90, 40]), 8, 8, 4, 3);
    expect(hash).not.toBeNull();
    expect(hash!.length).toBe(28);
    const decoded = decodeBlurhash(hash!, 8, 8)!;
    const average = [0, 0, 0];
    for (let index = 0; index < 8 * 8; index += 1) {
      average[0]! += decoded[index * 4]!;
      average[1]! += decoded[index * 4 + 1]!;
      average[2]! += decoded[index * 4 + 2]!;
    }
    expect(Math.abs(average[0]! / 64 - 210)).toBeLessThan(12);
    expect(Math.abs(average[1]! / 64 - 90)).toBeLessThan(12);
    expect(Math.abs(average[2]! / 64 - 40)).toBeLessThan(12);
  });

  it('recusa componentes fora da faixa 1..9', () => {
    expect(encodeBlurhash(solidPixels(4, [10, 10, 10]), 4, 4, 0, 3)).toBeNull();
    expect(encodeBlurhash(solidPixels(4, [10, 10, 10]), 4, 4, 4, 12)).toBeNull();
  });
});
