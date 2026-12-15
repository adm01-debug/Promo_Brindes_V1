import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const source = readFileSync(join(process.cwd(), 'src/components/SearchAutocomplete.tsx'), 'utf8');

/**
 * N-121/N-122: complementa os testes de componente com o contrato do markup — a lista é de opções
 * (nunca botões focáveis, que entram na tabulação) e o anúncio da contagem vive fora da lista.
 */
describe('N-121 · sugestões como opções do combobox', () => {
  it('a lista é um listbox com opções que não recebem foco', () => {
    expect(source).toMatch(/role="listbox"/);
    expect(source).toMatch(/role="option"/);
    expect(source).toMatch(/tabIndex=\{-1\}/);
    expect(source).toContain('id={`${listboxId}-${index}`}');
    expect(source).toContain('aria-selected={activeIndex === index}');
  });
});

describe('N-122 · contagem anunciada', () => {
  it('a região de status está fora do listbox e ligada ao texto dinâmico', () => {
    const listbox = source.slice(source.indexOf('role="listbox"'), source.indexOf('role="status"'));
    expect(listbox).not.toContain('role="status"');
    expect(source).toMatch(/role="status" aria-live="polite" aria-atomic="true"/);
  });
});
