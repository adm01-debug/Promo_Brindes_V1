import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const PAGES = [
  'src/pages/HomePage.tsx',
  'src/components/BrandManifesto.tsx',
  'src/pages/CatalogsPage.tsx',
  'src/pages/CommemorativeDatesPage.tsx',
];
const IN_PAGE_ANCHORS = PAGES.flatMap((path) => read(path)
  .split('\n')
  .filter((line) => line.includes('href="#'))
  .map((line) => ({ path, line })));

/** N-116: âncora que desce na mesma página usava a seta da direita, igual aos links que trocam de rota. */
describe('N-116 · âncoras de rolagem se distinguem da troca de rota', () => {
  it('toda âncora de mesma página tem o modificador de rolagem', () => {
    expect(IN_PAGE_ANCHORS.length).toBeGreaterThanOrEqual(4);
    IN_PAGE_ANCHORS.forEach(({ path, line }) => expect(line, path).toContain('button--scroll'));
  });

  it('a seta para a direita não aparece em âncora de mesma página', () => {
    IN_PAGE_ANCHORS.forEach(({ path, line }) => {
      expect(line, path).not.toContain('ArrowRight');
      expect(line, path).toContain('ArrowDown');
    });
  });

  it('o modificador é declarado no CSS com respeito a movimento reduzido', () => {
    const css = read('src/styles.css');
    expect(css).toContain('.button--scroll svg { transition: transform 160ms ease; }');
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{ \.button--scroll svg \{ transition: none; \} \}/);
  });
});
