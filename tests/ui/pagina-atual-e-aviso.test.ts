import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isCurrentNavPath, navSectionForPath } from '../../src/lib/navigation';

const layout = readFileSync(join(process.cwd(), 'src/components/Layout.tsx'), 'utf8');
const css = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');
const cart = readFileSync(join(process.cwd(), 'src/context/QuoteCartContext.tsx'), 'utf8');

/** N-131: a marcação de página atual precisa valer além do menu principal. */
describe('N-131 · página atual nas três superfícies', () => {
  it('a ficha de produto e as rotas filhas contam como a seção dona', () => {
    expect(navSectionForPath('/produto/mochila')).toBe('/catalogo');
    expect(navSectionForPath('/catalogo')).toBe('/catalogo');
    expect(navSectionForPath('/ideias/eventos')).toBe('/ideias');
    expect(navSectionForPath('/orcamento')).toBeNull();
  });

  it('o orçamento e a área do cliente contam com suas rotas filhas', () => {
    expect(isCurrentNavPath('/orcamento', '/orcamento')).toBe(true);
    expect(isCurrentNavPath('/minha-conta/orcamento/x', '/minha-conta')).toBe(true);
    expect(isCurrentNavPath('/sobre', '/contato')).toBe(false);
  });

  it('o rodapé usa a mesma regra do menu', () => {
    expect(layout).toContain("isCurrentNavPath(location.pathname, section.to) ? 'page' : undefined");
    expect(layout).toContain("isCurrentNavPath(location.pathname, '/orcamento') ? 'page' : undefined");
    expect(layout).toContain("isCurrentNavPath(location.pathname, '/contato') ? 'page' : undefined");
  });
});

/** N-132 (WCAG 2.5.8): os atalhos da barra de atendimento precisam de alvo de toque. */
describe('N-132 · alvo de toque da barra de atendimento', () => {
  it('no celular e no tablet os links e a barra têm pelo menos 44px', () => {
    expect(css).toContain('@media (max-width: 79.9375em) { .utility-bar a { min-height: 44px; } .utility-bar, .utility-bar__inner > span { min-height: 44px; } }');
  });

  it('no desktop o link ocupa a altura da barra, sem salto visual', () => {
    expect(css).toContain('.utility-bar a { display: inline-flex; align-items: center; min-height: 34px; padding-block: 6px; }');
  });
});

/** N-129 (WCAG 2.2.1): o aviso de limpeza não pode desaparecer sozinho e precisa devolver o foco. */
describe('N-129 · aviso de desfazer da limpeza', () => {
  it('o aviso de limpeza não tem descarte automático', () => {
    expect(cart).not.toMatch(/if \(!lastCleared \|\| noticesPaused\) return;/);
    expect(cart).toContain('ele agora fica até o fechar explícito');
  });

  it('o foco vai para a ação e volta ao gatilho', () => {
    expect(layout).toContain('clearNoticeActionRef.current?.focus({ preventScroll: true })');
    expect(layout).toContain('clearTriggerRef.current?.focus?.({ preventScroll: true })');
  });

  it('o aviso é uma região nomeada, sem pausa que nunca termina', () => {
    expect(layout).toContain('<div className="selection-undo" role="region" aria-label="Seleção limpa"');
    expect(layout).toContain('<div className="selection-undo" role="region" aria-label="Seleção limpa" onFocus={() => cart.setNoticesPaused(true)} onBlur={() => cart.setNoticesPaused(false)}>');
  });
});
