// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// N-108 (equivalente a N-080): estados ativos com feedback sob menos movimento.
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

describe('estado pressionado da camada de ação (N-080)', () => {
  it('o realce nativo é próprio do produto e há estado pressionado, sem deslocar', () => {
    // N-179: o realce do sistema volta tingido de verde em vez de sumir.
    expect(css).toMatch(/-webkit-tap-highlight-color: color-mix\(in srgb, var\(--green\) 22%, transparent\)/);
    const regra = css.slice(css.indexOf('N-080: sem estado pressionado'));
    expect(regra).toMatch(/\.button:active:not\(:disabled\)/);
    expect(regra).toMatch(/\.nav-link:active/);
    expect(regra).toMatch(/filter: brightness/);
    expect(regra.split('\n').find((linha) => linha.includes('filter: brightness'))).not.toMatch(/translate|scale/);
  });
});

describe('indicador de envio nos formulários (N-081, N-082)', () => {
  it('o botão de envio anuncia o estado e mostra um indicador que não some com menos movimento', () => {
    expect(css).toMatch(/\.submit-spinner \{/);
    const blocoReduzido = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce) {\n  .submit-spinner'));
    expect(blocoReduzido).toMatch(/animation: submit-spin 1\.2s linear infinite !important/);
  });

  for (const arquivo of ['src/pages/QuotePage.tsx', 'src/components/ConversationForm.tsx']) {
    it(`${arquivo} marca o botão como ocupado e anuncia o envio`, () => {
      const fonte = readFileSync(arquivo, 'utf8');
      expect(fonte).toMatch(/aria-busy=\{sending\}/);
      expect(fonte).toMatch(/className="submit-spinner"/);
      expect(fonte).toMatch(/role="status" aria-live="polite">\{sending \?/);
    });
  }
});

// N-098: passagem do mouse só onde há ponteiro de precisão.
describe('hover apenas com ponteiro (N-098)', () => {
  it('o cartão de produto muda de estado apenas em aparelho com mouse', () => {
    const bloco = css.slice(css.indexOf('N-098: passagem do mouse'));
    expect(bloco).toMatch(/@media \(hover: hover\) and \(pointer: fine\)/);
    expect(bloco).toMatch(/\.product-card:hover/);
    const foraDoBloco = css.slice(0, css.indexOf('N-098: passagem do mouse'));
    expect(foraDoBloco).not.toMatch(/\.product-card:hover/);
  });
});
