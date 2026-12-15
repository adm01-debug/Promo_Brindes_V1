import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');
const catalogState = readFileSync(join(process.cwd(), 'src/lib/useCatalogPageState.ts'), 'utf8');

/** N-134 · o layout acompanha o tamanho do texto, não só a largura da janela. */
describe('N-134 · pontos de quebra em unidades relativas', () => {
  it('nenhuma media query de largura fica em pixels', () => {
    expect(css.match(/@media \(max-width: [\d.]+px\)/g)).toBeNull();
  });

  it('mantém os cortes históricos em em (base 16)', () => {
    for (const corte of ['35em', '42.5em', '47.5em', '56.25em', '61.25em', '68.75em', '85em']) {
      expect(css).toContain(`@media (max-width: ${corte})`);
    }
  });

  it('o componente que reage ao layout usa a mesma unidade', () => {
    expect(catalogState).toContain("window.matchMedia('(max-width: 47.5em)')");
  });
});
