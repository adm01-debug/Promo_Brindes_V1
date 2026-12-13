import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BlurImage } from './BlurImage';
import { encodeBlurhash } from '../../lib/blurhash';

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

const putImageData = vi.fn();

beforeEach(() => {
  putImageData.mockClear();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    putImageData,
    createImageData: (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }),
  } as unknown as CanvasRenderingContext2D);
});

describe('BlurImage', () => {
  it('sem blurhash mantém o quadro com proporção fixa e esconde o canvas', () => {
    render(<BlurImage src="/foto.jpg" alt="Caneca" width={560} height={560} />);
    const wrapper = screen.getByRole('img', { name: 'Caneca' }).parentElement!;
    expect(wrapper.style.aspectRatio).toBe('560 / 560');
    expect(wrapper.querySelector('canvas')?.hidden).toBe(true);
    expect(putImageData).not.toHaveBeenCalled();
  });

  it('desenha o placeholder 32x32 e só mostra a foto depois do load', () => {
    const hash = encodeBlurhash(solidPixels(8, [210, 90, 40]), 8, 8, 4, 3)!;
    render(<BlurImage src="/foto.jpg" alt="Caneca" width={560} height={560} blurhash={hash} />);
    const image = screen.getByRole('img', { name: 'Caneca' });
    const wrapper = image.parentElement!;
    expect(putImageData).toHaveBeenCalledTimes(1);
    const rendered = putImageData.mock.calls[0]![0] as { width: number; data: Uint8ClampedArray };
    expect(rendered.width).toBe(32);
    expect(rendered.data[3]).toBe(255);
    expect(wrapper.dataset.loaded).toBe('false');
    fireEvent.load(image);
    expect(wrapper.dataset.loaded).toBe('true');
  });

  it('com blurhash inválido não tenta desenhar nada', () => {
    render(<BlurImage src="/foto.jpg" alt="Caneca" width={560} height={560} blurhash="###" />);
    expect(putImageData).not.toHaveBeenCalled();
    expect(screen.getByRole('img', { name: 'Caneca' }).parentElement!.querySelector('canvas')?.hidden).toBe(true);
  });
});
