import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');

/** N-120: cada campo desenhava o próprio anel com rgba diferente; um deles ficava abaixo do contraste 3:1. */
describe('N-120 · token único de anel de foco', () => {
  it('o token é declarado com variante clara para os blocos escuros', () => {
    expect(css).toContain('--focus-ring: 3px solid var(--focus-ring-color);');
    expect(css).toContain('--focus-halo: 0 0 0 3px var(--focus-ring-color);');
    expect(css).toMatch(/\.site-shell :is\(\.own-date, \.final-cta, \.dates-hero, \.site-footer, \.footer-social\) \{ --focus-ring-color: var\(--white\); \}/);
  });

  it('o foco global usa o token', () => {
    expect(css).toMatch(/:focus-visible \{\n {2}outline: var\(--focus-ring\);/);
  });

  it('nenhum campo redeclara o próprio halo azul', () => {
    expect(css).not.toContain('rgb(0 133 202 / 0.13)');
    expect(css).not.toContain('rgb(0 133 202 / 0.14)');
    expect(css).not.toContain('rgb(0 133 202 / 0.4)');
    expect(css).not.toContain('rgb(27 76 255 / 0.14)');
  });
});
