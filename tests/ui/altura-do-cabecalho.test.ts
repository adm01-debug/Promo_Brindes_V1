import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const layout = readFileSync(join(process.cwd(), 'src/components/Layout.tsx'), 'utf8');
const css = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');

/** N-128: o deslocamento de rolagem não pode depender de uma altura fixa em pixels. */
describe('N-128 · altura do cabeçalho medida', () => {
  it('o layout publica a medida real da barra fixa', () => {
    expect(layout).toContain("setProperty('--header-measured'");
    expect(layout).toContain('new ResizeObserver(publish)');
  });

  it('a rolagem de âncoras usa a medida, com a estimativa só como reserva', () => {
    expect(css).toContain('scroll-padding-top: calc(var(--header-measured, var(--header-height)) + 24px)');
  });

  it('as colunas fixas e as camadas móveis acompanham a mesma medida', () => {
    expect(css).toContain('top: calc(var(--header-measured, var(--header-height)) + 24px)');
    expect(css).toContain('inset: var(--header-measured, var(--header-height)) 0 0');
  });
});
