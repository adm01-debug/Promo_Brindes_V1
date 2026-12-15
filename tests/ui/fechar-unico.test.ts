import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ler = (caminho: string) => readFileSync(join(process.cwd(), caminho), 'utf8');
const styles = ler('src/styles.css');

/**
 * N-114: cada sobreposição tinha o próprio botão de fechar, com tamanhos e
 * nomes diferentes.
 */
describe('N-114 · botão de fechar único', () => {
  it.each([
    'src/components/Layout.tsx',
    'src/pages/CommemorativeDatesPage.tsx',
    'src/components/QuoteDrawer.tsx',
    'src/components/ProductGallery.tsx',
  ])('%s usa o componente comum', (arquivo) => {
    const fonte = ler(arquivo);
    expect(fonte).toContain('<OverlayCloseButton');
    // Nenhum fechar artesanal sobrou (X solto dentro de <button>).
    expect(fonte).not.toMatch(/<button[^>]*aria-label="Fechar[^"]*"[^>]*>\s*<X\b/);
  });

  it('o componente mantém rótulo obrigatório e estado de foco global', () => {
    const componente = ler('src/components/OverlayCloseButton.tsx');
    expect(componente).toContain('aria-hidden="true"');
    expect(styles).toMatch(/\.overlay-close \{[^}]*width: 46px; height: 46px/);
  });
});
