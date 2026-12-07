// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// N-079: a preferência por menos movimento reduz deslocamento, não feedback.
const css = readFileSync('src/styles.css', 'utf8');

describe('feedback preservado com movimento reduzido (N-079)', () => {
  it('o indicador de rota troca o pulo por pulso de opacidade', () => {
    const bloco = css.slice(css.indexOf('N-079: a preferência reduz movimento'));
    expect(bloco).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
    expect(bloco).toMatch(/\.route-fallback span \{[^}]*animation: loading-pulse[^}]*!important/);
    expect(bloco).toMatch(/@keyframes loading-pulse/);
    expect(bloco).not.toMatch(/loading-pulse[^}]*translate/);
  });

  it('a barra de progresso da rota também ganha animação só de opacidade', () => {
    const bloco = css.slice(css.indexOf('N-079: a preferência reduz movimento'));
    expect(bloco).toMatch(/\.route-progress::after \{[^}]*animation: route-progress-pulse[^}]*!important/);
    expect(css).toMatch(/@keyframes route-progress-pulse \{ from \{ opacity[^}]*\} to \{ opacity/);
  });
});
