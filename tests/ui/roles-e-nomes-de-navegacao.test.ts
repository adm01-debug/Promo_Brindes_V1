import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const catalog = read('src/pages/CatalogPage.tsx');
const drawer = read('src/components/QuoteDrawer.tsx');
const inert = read('src/lib/useBackgroundInert.ts');

/** N-126: nome acessível em elemento sem papel é descartado pela árvore de acessibilidade. */
describe('N-126 · contêineres nomeados têm papel', () => {
  const NAMED = [
    { file: 'CatalogPage.tsx', source: catalog, className: 'catalog-quick-searches' },
    { file: 'CatalogPage.tsx', source: catalog, className: 'active-filters' },
    // N-126: `aside` já é região; `role="group"` é recusado pelo axe em `aside`, então o papel é `region`.
    { file: 'CatalogPage.tsx', source: catalog, className: 'catalog-filters', role: 'region' },
    { file: 'QuoteDrawer.tsx', source: drawer, className: 'quote-drawer__campaign-context' },
  ];

  it.each(NAMED)('$className declara role junto do aria-label', ({ source, className, role }) => {
    const tag = source.split('\n').find((line) => line.includes(`className="${className}"`) && line.includes('aria-label'));
    expect(tag, className).toBeTruthy();
    expect(tag).toContain(`role="${role ?? 'group'}"`);
  });
});

/** N-123 é o mesmo trabalho de N-043 (fundo inerte), já entregue no hook compartilhado. */
describe('N-123 · fundo inerte nas sobreposições', () => {
  it('o hook cobre cabeçalho, conteúdo e rodapé e é usado nas três camadas', () => {
    expect(inert).toContain("const BACKGROUND_SELECTOR = 'header, main, footer'");
    expect(inert).toContain("const LAYER_SELECTOR = '[aria-modal=\"true\"]'");
    expect(read('src/components/Layout.tsx')).toContain('useBackgroundInert(menuOpen || cart.drawerOpen)');
    expect(catalog).toContain('useBackgroundInert(mobileFiltersOpen)');
    expect(drawer).toContain('aria-modal="true"');
  });
});
