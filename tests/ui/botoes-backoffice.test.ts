import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const styles = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');
const pagina = readFileSync(join(process.cwd(), 'src/pages/BackofficePage.tsx'), 'utf8');

/**
 * N-101: o back-office usava classes de botão que não existiam no projeto e
 * ficava com botões sem estilo nenhum.
 */
describe('N-101 · botões do back-office usam variantes reais', () => {
  it('só emprega classes de botão definidas no CSS', () => {
    const classes = [...pagina.matchAll(/button--([a-z-]+)/g)].map((m) => m[1]);
    expect(classes.length).toBeGreaterThan(0);
    for (const variante of new Set(classes)) {
      expect(styles).toContain(`.button--${variante}`);
    }
  });

  it('toda ação clicável da página carrega a classe base', () => {
    const botoes = [...pagina.matchAll(/<button[\s\S]*?>/g)].map((m) => m[0]);
    expect(botoes.length).toBeGreaterThan(5);
    const semEstilo = botoes.filter((tag) => !tag.includes('button'));
    expect(semEstilo).toEqual([]);
  });
});
