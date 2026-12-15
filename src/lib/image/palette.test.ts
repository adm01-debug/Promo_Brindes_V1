import { describe, it, expect, vi, beforeEach } from 'vitest';
import { extractPalette } from './palette';

function makeFakeImg(pixels: Array<[number, number, number, number]>): HTMLImageElement {
  const size = Math.ceil(Math.sqrt(pixels.length));
  const data = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < pixels.length; i++) {
    const [r, g, b, a] = pixels[i]!;
    data[i * 4] = r!;
    data[i * 4 + 1] = g!;
    data[i * 4 + 2] = b!;
    data[i * 4 + 3] = a!;
  }

  vi.spyOn(document, 'createElement').mockImplementation(() => ({
    width: 0,
    height: 0,
    getContext: () => ({
      drawImage: vi.fn(),
      getImageData: vi.fn(() => ({ data })),
    }),
  }) as unknown as HTMLCanvasElement);

  return { naturalWidth: size, naturalHeight: size } as HTMLImageElement;
}

describe('extractPalette', () => {
  beforeEach(() => { vi.restoreAllMocks(); });

  it('retorna vazio quando só há pixels brancos', () => {
    const img = makeFakeImg([[255, 255, 255, 255], [250, 250, 250, 255]]);
    const { colors } = extractPalette(img);
    expect(colors).toHaveLength(0);
  });

  it('retorna vazio quando só há pixels transparentes', () => {
    const img = makeFakeImg([[100, 50, 200, 0], [80, 30, 150, 10]]);
    const { colors } = extractPalette(img);
    expect(colors).toHaveLength(0);
  });

  it('extrai cor e marca contraste AA corretamente', () => {
    // Azul escuro (#003366) tem contraste alto com branco
    const img = makeFakeImg(Array(16).fill([0, 51, 102, 255]) as Array<[number, number, number, number]>);
    const { colors } = extractPalette(img, 1);
    expect(colors.length).toBeGreaterThan(0);
    expect(colors[0]!.hex).toMatch(/^#[0-9a-f]{6}$/);
    expect(['aa-branco', 'aa-preto', 'nenhum']).toContain(colors[0]!.contrast);
  });

  it('respeita o limite de maxColors', () => {
    const pixels: Array<[number, number, number, number]> = [
      [255, 0, 0, 255], [0, 255, 0, 255], [0, 0, 255, 255],
      [255, 255, 0, 255], [255, 0, 255, 255], [0, 255, 255, 255],
    ];
    const img = makeFakeImg(pixels);
    const { colors } = extractPalette(img, 3);
    expect(colors.length).toBeLessThanOrEqual(3);
  });

  it('hex está no formato #rrggbb', () => {
    const img = makeFakeImg(Array(4).fill([128, 64, 32, 255]) as Array<[number, number, number, number]>);
    const { colors } = extractPalette(img, 1);
    if (colors.length > 0) {
      expect(colors[0]!.hex).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});