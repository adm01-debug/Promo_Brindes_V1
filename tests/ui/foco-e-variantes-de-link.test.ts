import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const css = read('src/styles.css');

const ownRule = (selector: string) => css.split('\n')
  .filter((line) => line.startsWith(`${selector} {`))
  .map((line) => line.slice(line.indexOf('{') + 1, line.lastIndexOf('}')).trim())
  .join(' ');

/** N-119: a busca do menu e o campo de quantidade anulavam o contorno e deixavam o teclado sem referência. */
describe('N-119 · foco visível nas caixas de texto', () => {
  it('o contêiner de cada campo devolve o anel ao receber foco', () => {
    expect(css).toMatch(/\n\.mobile-search:focus-within,[^}]*\{ outline: var\(--focus-ring\); outline-offset: 2px; \}/);
    // O montador de kit tem folha própria (rota lazy), então o anel dele mora lá.
    expect(read('src/pages/kit-builder.css')).toMatch(
      /\.kit-builder-search:focus-within \{ outline: var\(--focus-ring\); outline-offset: 2px; \}/,
    );
    expect(ownRule('.quantity-control:focus-within')).toContain('outline: var(--focus-ring)');
  });

  it('o anel do contêiner é declarado depois da regra que zera o input', () => {
    expect(css.indexOf('.quantity-control:focus-within')).toBeGreaterThan(css.indexOf('.quantity-control {'));
  });
});

/** N-117: a variante clara do link era usada no bloco escuro e nunca declarada. */
describe('N-117 · variante de link em fundo escuro', () => {
  it('está declarada e é usada no bloco escuro da agenda', () => {
    expect(ownRule('.text-link--light')).toContain('color: var(--white)');
    const page = read('src/pages/CommemorativeDatesPage.tsx');
    expect(page).toContain('className="text-link text-link--light"');
  });

  it('a variante sobrevive à regra agrupada que colore links claros', () => {
    expect(css.indexOf('.text-link--light {')).toBeGreaterThan(css.indexOf('.customer-quote-hero {'));
  });
});
