// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// N-181 (≡ N-036/N-124): com a rolagem do corpo travada enquanto o menu está
// aberto, sem altura máxima e rolagem interna os últimos destinos ficam cortados
// em tela baixa e no modo horizontal.
const css = readFileSync('src/styles.css', 'utf8');

describe('menu de celular com rolagem própria (N-181)', () => {
  const regra = css.slice(css.indexOf('/* N-181'), css.indexOf('.mobile-nav nav a {'));

  it('o menu limita a altura pela janela dinâmica do aparelho', () => {
    expect(regra).toMatch(/\.mobile-nav \{[^}]*max-height:[^;]*100dvh/);
  });

  it('a rolagem acontece dentro do menu, sem arrastar o conteúdo atrás', () => {
    expect(regra).toMatch(/\.mobile-nav \{[^}]*overflow-y: auto/);
    expect(regra).toMatch(/\.mobile-nav \{[^}]*overscroll-behavior: contain/);
  });
});
