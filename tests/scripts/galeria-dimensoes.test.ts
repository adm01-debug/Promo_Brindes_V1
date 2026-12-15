// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// N-094: as duas imagens grandes da galeria declaram a mesma proporção.
const fonte = readFileSync('src/components/ProductGallery.tsx', 'utf8');

describe('dimensões da imagem ampliada (N-094)', () => {
  it('imagem principal e ampliada declaram largura e altura', () => {
    expect(fonte.match(/<img src=\{currentImage\}[^>]*>/g) ?? []).toHaveLength(2);
    expect(fonte).toMatch(/width="100" height="100"/);
  });

  it('as duas imagens grandes usam a mesma proporção', () => {
    for (const tag of fonte.match(/<img src=\{currentImage\}[^>]*>/g) ?? []) {
      expect(tag).toMatch(/width="760" height="760"/);
    }
  });
});
