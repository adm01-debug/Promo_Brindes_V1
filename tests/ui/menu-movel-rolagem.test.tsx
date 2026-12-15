import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');

/** Regras de um seletor, para conferir declarações sem depender do CSSOM. */
function rulesFor(selector: string): string {
  const found = [...css.matchAll(new RegExp(`(?:^|\\n)\\s*([^{}\\n]*\\b${selector}\\b[^{}]*)\\{([^}]*)\\}`, 'g'))];
  return found.map((match) => match[2]).join(';');
}

/**
 * E-144: em celular na horizontal a janela tem pouca altura. Sem limite de
 * altura e rolagem própria, os últimos links do menu móvel ficam fora da tela e
 * são inalcançáveis.
 */
describe('E-144: o menu móvel rola dentro da janela', () => {
  it('limita a altura pelo tamanho visível', () => {
    const body = rulesFor('mobile-nav');
    // N-036: a altura medida na janela (--menu-max) prevalece; o calc fica de reserva.
    // N-128: a reserva do calc passou a preferir a altura medida do cabeçalho.
    expect(body).toMatch(/max-height:\s*var\(--menu-max,\s*calc\(100d?vh - var\(--header-measured,\s*var\(--header-height\)\)\)\)/);
  });

  it('permite rolagem interna e isola o gesto do resto da página', () => {
    const body = rulesFor('mobile-nav');
    expect(body).toMatch(/overflow-y:\s*auto/);
    expect(body).toMatch(/overscroll-behavior:\s*contain/);
  });

  it('o último item do menu está dentro do diálogo que rola', () => {
    const layout = readFileSync(join(process.cwd(), 'src/components/Layout.tsx'), 'utf8');
    const dialog = layout.match(/className="mobile-nav"[\s\S]*?<\/nav>/);
    expect(dialog?.[0]).toMatch(/CUSTOMER_AREA_LABEL|QUOTE_PAGE_LABEL/);
  });
});
