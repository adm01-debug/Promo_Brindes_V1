import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CatalogFilterPanel } from '../../src/components/CatalogFilterPanel';

/**
 * E-102: cada ponto de carga de categorias/produto tem de ser uma região de
 * status viva, com `aria-busy` enquanto carrega — senão o leitor de tela não
 * anuncia que a lista ainda está chegando.
 */
function loadingRegions(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>('[role="status"]'))
    .filter((element) => element.getAttribute('aria-busy') === 'true');
}

describe('E-102: estados de carregamento anunciados', () => {
  it('o painel de filtros anuncia "Carregando categorias…" ocupado', () => {
    const { container, unmount } = render(
      <CatalogFilterPanel
        instanceId="desktop" categories={[]} categoriesLoading profile="todos"
        selectedCategoryIds={[]} selectedColors={[]} selectedMaterials={[]}
        personalizable={false} giftPackaging={false}
        onProfileChange={() => {}} onToggleCategory={() => {}} onClearCategories={() => {}}
        onToggleColor={() => {}} onToggleMaterial={() => {}}
        onPersonalizableChange={() => {}} onGiftPackagingChange={() => {}}
      />,
    );
    const regions = loadingRegions(container);
    expect(regions).toHaveLength(1);
    expect(regions[0]!.textContent).toBe('Carregando categorias…');
    expect(regions[0]!.getAttribute('aria-live')).toBe('polite');
    unmount();
  });

  it('os três pontos de carga marcam a região como ocupada e viva', () => {
    const files = ['src/components/CatalogFilterPanel.tsx', 'src/pages/ProductPage.tsx', 'src/pages/HomePage.tsx'];
    const read = (file: string) => readFromRoot(file);
    for (const file of files) {
      const source = read(file);
      expect(source, file).toMatch(/role="status"[^>]*aria-live="polite"/);
      expect(source, file).toMatch(/aria-busy/);
    }
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

function readFromRoot(file: string): string {
  return readFileSync(join(process.cwd(), file), 'utf8');
}
