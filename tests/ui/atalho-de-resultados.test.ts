import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const page = readFileSync(join(process.cwd(), 'src/pages/CatalogPage.tsx'), 'utf8');
const css = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');

/** N-130 (equivalente a N-066): o catálogo tem atalho próprio para filtros e resultados. */
describe('N-130 · atalhos do catálogo', () => {
  it('publica o atalho nomeado com os dois destinos', () => {
    expect(page).toContain('<nav className="section-skip-links" aria-label="Atalhos desta página">');
    expect(page).toContain('<a href="#catalog-results">Pular para os resultados</a>');
    expect(page).toContain('<a href="#catalog-filters">Pular para os filtros</a>');
  });

  it('os destinos existem e o título dos resultados recebe foco programático', () => {
    expect(page).toContain('id="catalog-results"');
    expect(page).toContain('id="catalog-filters"');
    expect(page).toContain('<h2 id="catalog-results-title" ref={resultsTitleRef} tabIndex={-1}>');
  });

  it('o atalho só aparece no foco, sem ocupar espaço em repouso', () => {
    expect(css).toContain('.section-skip-links a:focus { position: fixed; z-index: var(--z-skip-link); top: 10px; transform: none; }');
  });
});
