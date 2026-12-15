import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const page = readFileSync(join(process.cwd(), 'src/pages/CatalogPage.tsx'), 'utf8');
const feedback = readFileSync(join(process.cwd(), 'src/components/CatalogFeedback.tsx'), 'utf8');

/** N-138 (WCAG 2.4.3): o resultado de uma busca chega a quem não vê a tela. */
describe('N-138 · foco programático em resultados, vazio e erro', () => {
  it('nova busca ou nova carga leva o foco ao resultado', () => {
    // Z-060: a chave guarda so a consulta; o estado de carregamento virou guarda
    // propria, senao "ver mais" na lista continua devolvia o foco ao titulo.
    expect(page).toContain('const key = `${query}|${exactSku}`;');
    expect(page).toContain('if (catalogLoading) return;');
    expect(page).toContain("querySelector<HTMLElement>('[data-catalog-outcome]')");
  });

  it('vazio e erro são focáveis e identificados', () => {
    expect(feedback).toContain('data-catalog-outcome="empty"');
    expect(feedback).toContain('data-catalog-outcome="error"');
    expect(feedback).toContain('<div className="catalog-message" role="alert" tabIndex={-1} data-catalog-outcome="error">');
  });

  it('o foco escolhe o bloco de resultado em vez do título quando a lista não veio', () => {
    expect(page).toContain("querySelector<HTMLElement>('[data-catalog-outcome]')");
    expect(page).toContain('(outcome ?? title).focus({ preventScroll: true });');
  });
});
