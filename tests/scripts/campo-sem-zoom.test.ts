// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// N-180: abaixo de 16px o Safari do iPhone amplia a página ao focar o campo e o
// layout do briefing e do painel de seleção sai do lugar sem como voltar.
const css = readFileSync('src/styles.css', 'utf8');

describe('campos sem zoom no celular (N-180)', () => {
  const bloco = css.slice(css.indexOf('N-180: abaixo de 16px'));

  it('o bloco de tela pequena força 16px nos campos de texto', () => {
    expect(bloco).toMatch(/@media \(max-width: 47\.5em\)/);
    expect(bloco).toMatch(/textarea,\s*\n\s*select \{ font-size: 16px; \}/);
    expect(bloco).toMatch(/input:not\(\[type='checkbox'\]\):not\(\[type='radio'\]\):not\(\[type='range'\]\)/);
  });

  it('caixas de marcação e botões ficam fora, para não inflar o alvo de toque', () => {
    for (const tipo of ["checkbox", "radio", "range", "submit", "button", "reset"]) {
      expect(bloco).toContain(`:not([type='${tipo}'])`);
    }
  });
});
