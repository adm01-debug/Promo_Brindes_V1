import { describe, expect, it, vi, beforeEach } from 'vitest';

const logo = vi.fn();
vi.mock('./brandKit', () => ({ brandLogoSource: (...args: unknown[]) => logo(...args) }));

import { clearMockupCache, mockupCacheSize, MOCKUP_FALLBACK_AREA, productMockup } from './mockupFeed';

/** jsdom: `Image` resolve na hora o que existir em `HREF` e falha no resto. */
const HREF = new Set(['https://foto.test/a.webp', 'data:image/png;base64,LOGO']);
class FakeImage {
  crossOrigin = '';
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  set src(value: string) {
    queueMicrotask(() => (HREF.has(value) ? this.onload?.() : this.onerror?.()));
  }
}

const compose = vi.fn(() => ({ toDataURL: () => 'data:image/jpeg;base64,COMPOSTO' }));
const fitBitmap = vi.fn(async (bitmap: unknown) => bitmap);

const marca = { id: 'k1', nome: 'Marca X', acento: null, logoAssetId: null, logoDataUrl: 'data:image/png;base64,LOGO', paleta: [] };

describe('productMockup (Z-246)', () => {
  beforeEach(() => {
    clearMockupCache();
    logo.mockReset().mockResolvedValue('data:image/png;base64,LOGO');
    compose.mockClear();
    fitBitmap.mockClear();
    vi.stubGlobal('Image', FakeImage);
    vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width: 600, height: 600 })));
  });

  it('compõe uma vez por foto e marca e reaproveita do cache ao voltar no feed', async () => {
    const modulo = { composeMockup: compose, fitBitmap } as never;
    await expect(productMockup('https://foto.test/a.webp', marca, MOCKUP_FALLBACK_AREA, modulo)).resolves.toBe('data:image/jpeg;base64,COMPOSTO');
    await expect(productMockup('https://foto.test/a.webp', marca, MOCKUP_FALLBACK_AREA, modulo)).resolves.toBe('data:image/jpeg;base64,COMPOSTO');
    expect(fitBitmap).toHaveBeenCalledTimes(1);
    expect(compose).toHaveBeenCalledTimes(1);
    expect(mockupCacheSize()).toBe(1);
  });

  it('sem logo guardado devolve nulo e mantém a foto original', async () => {
    logo.mockResolvedValue(null);
    await expect(productMockup('https://foto.test/a.webp', null)).resolves.toBeNull();
    expect(compose).not.toHaveBeenCalled();
  });

  it('foto que não carrega não quebra o card', async () => {
    await expect(productMockup('https://foto.test/fora.webp', marca, MOCKUP_FALLBACK_AREA, { composeMockup: compose, fitBitmap } as never)).resolves.toBeNull();
  });
});
