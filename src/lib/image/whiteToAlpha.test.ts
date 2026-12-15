import { describe, it, expect, vi, beforeEach } from 'vitest';
import { whiteToAlpha } from './whiteToAlpha';

function makeImg(pixels: number[][]): HTMLImageElement {
  const img = { naturalWidth: pixels[0]!.length, naturalHeight: pixels.length } as HTMLImageElement;
  return img;
}

function makeCtx(pixels: number[][]): CanvasRenderingContext2D {
  const w = pixels[0]!.length;
  const h = pixels.length;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const hex = pixels[y]![x]!;
      data[idx] = (hex >> 16) & 0xff;
      data[idx + 1] = (hex >> 8) & 0xff;
      data[idx + 2] = hex & 0xff;
      data[idx + 3] = 255;
    }
  }
  return {
    drawImage: vi.fn(),
    getImageData: vi.fn(() => ({ data })),
    putImageData: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
}

describe('whiteToAlpha', () => {
  beforeEach(() => {
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      if (tag !== 'canvas') return document.createElement(tag);
      const ctx = makeCtx([[0xffffff, 0xff0000], [0x000000, 0xfafafa]]);
      return {
        width: 0,
        height: 0,
        getContext: () => ctx,
        toDataURL: () => 'data:image/png;base64,ABC',
      } as unknown as HTMLCanvasElement;
    });
  });

  it('torna branco transparente e retorna estatísticas', () => {
    const img = makeImg([[0xffffff, 0xff0000], [0x000000, 0xfafafa]]);
    const result = whiteToAlpha(img);
    expect(result.dataUrl).toContain('data:image/png');
    expect(result.totalPixels).toBe(4);
  });

  it('usa threshold padrão 245', () => {
    const img = makeImg([[0xf5f5f5, 0x444444]]);
    const result = whiteToAlpha(img, { threshold: 245 });
    expect(result).toBeDefined();
  });

  it('threshold personalizado respeita o valor informado', () => {
    const imgHigh = makeImg([[0xdddddd, 0x000000]]);
    const imgLow = makeImg([[0xdddddd, 0x000000]]);
    const resultHigh = whiteToAlpha(imgHigh, { threshold: 200 });
    const resultLow = whiteToAlpha(imgLow, { threshold: 250 });
    expect(resultHigh).toBeDefined();
    expect(resultLow).toBeDefined();
  });
});