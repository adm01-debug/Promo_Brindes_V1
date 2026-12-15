import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const layout = readFileSync(join(process.cwd(), 'src/components/Layout.tsx'), 'utf8');
const css = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');

/**
 * N-125: o painel se declarava `aria-modal="true"` mas não tinha título ligado por identificador nem
 * botão de fechar dentro da armadilha de foco — o fechar ficava no cabeçalho, já inerte.
 */
describe('N-125 · menu de celular como diálogo de verdade', () => {
  it('o diálogo é nomeado pelo título visível', () => {
    expect(layout).toContain('role="dialog" aria-modal="true" aria-labelledby="mobile-nav-title"');
    expect(layout).toContain('<h2 id="mobile-nav-title">Menu de navegação</h2>');
  });

  it('o fechar fica dentro do painel, antes do resto da navegação', () => {
    const header = layout.slice(layout.indexOf('className="mobile-nav__header"'), layout.indexOf('className="mobile-search"'));
    expect(header).toContain('OverlayCloseButton');
    expect(header).toContain('aria-label="Fechar menu"');
  });

  it('o cabeçalho do painel tem estilo próprio', () => {
    expect(css).toContain('.mobile-nav__header { display: flex; align-items: center; justify-content: space-between;');
  });
});

/** N-124: a rolagem do corpo fica travada com o menu aberto; o painel precisa rolar por dentro. */
describe('N-124 · rolagem interna do painel', () => {
  it('altura máxima pela janela visível, rolagem própria e contenção', () => {
    expect(css).toMatch(/\.mobile-nav \{[^}]*max-height: var\(--menu-max, calc\(100dvh - var\(--header-measured, var\(--header-height\)\)\)\);[^}]*overflow-y: auto;[^}]*overscroll-behavior: contain/);
  });

  it('a altura acompanha a área visível real do celular', () => {
    expect(layout).toContain('visualViewport');
    expect(layout).toContain("'--menu-max'");
  });
});
