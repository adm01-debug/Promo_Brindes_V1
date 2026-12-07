// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// N-097: entrada da sobreposição declarada, com variante sem deslocamento.
const css = readFileSync('src/styles.css', 'utf8');

describe('transição da sobreposição (N-097)', () => {
  it('o fundo e o painel declaram a entrada', () => {
    expect(css).toMatch(/\.drawer-backdrop \{[^}]*animation: backdrop-in/);
    expect(css).toMatch(/\.quote-drawer \{[^}]*animation: drawer-in/);
  });

  it('sob movimento reduzido o painel entra esmaecendo, sem translateX', () => {
    const bloco = css.match(/@media \(prefers-reduced-motion: reduce\) \{\s*\.drawer-backdrop[^}]*\}[^}]*\}[\s\S]{0,400}?\}/)?.[0] ?? '';
    expect(bloco).toMatch(/\.quote-drawer \{[^}]*animation: drawer-fade-in/);
    expect(bloco).not.toMatch(/translateX/);
  });
});
