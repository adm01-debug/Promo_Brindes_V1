import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const layout = readFileSync(join(process.cwd(), 'src/components/Layout.tsx'), 'utf8');
const styles = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');

/**
 * N-104: o item ativo do menu de celular não recebia a classe que o marca e o
 * sublinhado do desktop não funciona em lista vertical.
 */
describe('N-104 · indicador de seção atual no menu de celular', () => {
  it('a lista vertical usa a mesma classe e o mesmo estado ativo do desktop', () => {
    const menu = layout.slice(layout.indexOf('aria-label="Navegação móvel"'));
    expect(menu).toContain('`nav-link ${active ? \'nav-link--active\' : \'\'}`');
    expect(menu).toContain('aria-current={active ? \'page\' : undefined}');
  });

  it('o sublinhado do desktop é desligado na lista vertical e a barra fica à esquerda', () => {
    expect(styles).toMatch(/\.mobile-nav nav \.nav-link::after \{ display: none; \}/);
    expect(styles).toMatch(/\.mobile-nav nav a\[aria-current='page'\] \{[^}]*inset 3px 0 0 var\(--green\)/);
  });
});
