// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// N-184: a janela declara cobrir a área segura; os elementos fixos precisam dos
// insets (inclusive lateral e superior) para não ficarem sob o recorte.
const css = readFileSync('src/styles.css', 'utf8');

function rule(selector: string) {
  const start = css.indexOf(`\n${selector} {`);
  expect(start, `regra ausente: ${selector}`).toBeGreaterThan(-1);
  const end = css.indexOf('}', start);
  return css.slice(start, end);
}

describe('área segura nos elementos fixos (N-184)', () => {
  it('o aviso de desfazer respeita os insets lateral e inferior', () => {
    const regra = rule('.selection-undo');
    expect(regra).toContain('env(safe-area-inset-right)');
    expect(regra).toContain('env(safe-area-inset-bottom)');
  });

  it('a bandeja de comparação reserva os insets no próprio preenchimento', () => {
    const regra = rule('.compare-tray');
    expect(regra).toContain('padding-inline: env(safe-area-inset-left) env(safe-area-inset-right)');
    expect(regra).toContain('padding-block: 14px max(18px, env(safe-area-inset-bottom))');
  });

  it('o botão flutuante e o voltar ao topo respeitam o lado do recorte', () => {
    expect(rule('.mobile-selection-fab')).toContain('env(safe-area-inset-right)');
    expect(rule('.back-to-top')).toContain('env(safe-area-inset-left)');
  });

  it('os painéis laterais e seus rodapés respeitam os insets', () => {
    expect(rule('.quote-drawer__footer')).toContain('env(safe-area-inset-right)');
    expect(rule('.filter-drawer__footer')).toContain('env(safe-area-inset-left)');
    expect(rule('.drawer-backdrop')).toContain('env(safe-area-inset-top)');
    expect(rule('.filter-drawer-backdrop')).toContain('env(safe-area-inset-top)');
  });
});

describe('camadas fixas do catálogo (N-186)', () => {
  it('o aviso de desfazer usa o mesmo ponto de quebra que exibe o botão flutuante', () => {
    const faixa = css.slice(css.indexOf('.mobile-selection-fab { display: flex; }'), css.indexOf('.header-search input, .mobile-search input'));
    expect(faixa).toContain('.selection-undo { right: max(12px, env(safe-area-inset-right)); bottom: 76px; }');
  });

  it('a bandeja reserva a faixa do botão flutuante em vez de deslocá-lo', () => {
    // E-147: subir o botão para dentro da bandeja o colocava sobre "Limpar comparação".
    expect(css).not.toContain('body:has(.compare-tray) .mobile-selection-fab');
    expect(css).toContain('body:has(.mobile-selection-fab) .compare-tray { padding-bottom: calc(max(16px, env(safe-area-inset-bottom)) + 62px); }');
  });
});

describe('rolagem aninhada no painel de filtros (N-188)', () => {
  it('a árvore de categorias cresce dentro da rolagem do painel em vez de ter a sua', () => {
    const regra = rule('.filter-drawer__body .category-tree');
    expect(regra).toContain('max-height: none');
    expect(regra).toContain('overflow: visible');
  });

  it('a contenção de rolagem fica só na borda externa do painel', () => {
    const regra = rule('.filter-drawer__body');
    expect(regra).toContain('overflow-y: auto');
    expect(regra).toContain('overscroll-behavior: contain');
  });
});

describe('modo horizontal e faixa de tablet (N-189)', () => {
  it('o botão flutuante aparece também entre 761px e 980px', () => {
    const inicio = css.indexOf('@media (min-width: 47.5625em) and (max-width: 61.25em)');
    expect(inicio).toBeGreaterThan(-1);
    const bloco = css.slice(inicio, css.indexOf('\n}', inicio));
    expect(bloco).toContain('.mobile-selection-fab { display: flex; }');
  });

  it('na horizontal com pouca altura o bloco de abertura encolhe', () => {
    const inicio = css.indexOf('@media (orientation: landscape) and (max-height: 34em)');
    expect(inicio).toBeGreaterThan(-1);
    const bloco = css.slice(inicio, css.indexOf('\n}', inicio));
    expect(bloco).toMatch(/\.hero \{[^}]*min-height: 0/);
    expect(bloco).toContain('.hero h1');
  });
});
