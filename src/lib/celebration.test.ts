import { afterEach, describe, expect, it, vi } from 'vitest';
import { celebrate } from './celebration';

function mockMotion(reduce: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: reduce && query.includes('reduce'),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

describe('celebration (Z-228)', () => {
  afterEach(() => {
    document.querySelectorAll('canvas').forEach((canvas) => canvas.remove());
    vi.restoreAllMocks();
  });

  it('não celebra quando a pessoa pediu menos movimento', () => {
    mockMotion(true);
    expect(celebrate()).toBe(false);
    expect(document.querySelector('canvas[aria-hidden="true"]')).toBeNull();
  });

  it('desenha peças e sai sozinha', () => {
    vi.useFakeTimers();
    mockMotion(false);
    // jsdom não desenha; o retângulo de contexto é o que importa aqui.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      scale: vi.fn(), clearRect: vi.fn(), save: vi.fn(), restore: vi.fn(),
      translate: vi.fn(), rotate: vi.fn(), fillRect: vi.fn(), fillStyle: '',
    } as unknown as CanvasRenderingContext2D);
    expect(celebrate({ pieces: 8, duration: 700 })).toBe(true);
    const canvas = document.querySelector('canvas[aria-hidden="true"]');
    expect(canvas).not.toBeNull();
    vi.advanceTimersByTime(1200);
    expect(document.querySelector('canvas[aria-hidden="true"]')).toBeNull();
    vi.useRealTimers();
  });
});
