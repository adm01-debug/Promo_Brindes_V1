import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');
const datesCss = readFileSync(join(process.cwd(), 'src/pages/commemorative.css'), 'utf8');

const CHIP_FAMILIES = ['.catalog-theme-filter', '.dates-audiences', '.profile-filter'];

/**
 * N-115: temas de catálogo, público das datas e perfil do catálogo eram três
 * aparências de filtro diferentes (altura, borda e cor de ativa distintas).
 */
describe('N-115 · um só padrão de chip de filtro', () => {
  it('as três famílias compartilham a mesma regra base', () => {
    const base = css.split('\n').find((line) => line.includes('border-radius: 999px') && line.includes('.catalog-theme-filter button,'));
    expect(base).toBeTruthy();
    CHIP_FAMILIES.forEach((family) => expect(base).toContain(`${family} button`));
  });

  it('o estado ativo tem a mesma receita nas três famílias', () => {
    const active = css.split('\n').find((line) => line.includes('.dates-audiences button.is-active') && line.includes('box-shadow: 3px 3px 0 var(--ink)'));
    expect(active).toBeTruthy();
    CHIP_FAMILIES.forEach((family) => expect(active).toContain(`${family} button.is-active`));
  });

  it('nenhuma família redeclara altura ou borda própria', () => {
    const own = (sheet: string, selector: string) => sheet.split('\n')
      .filter((line) => line.startsWith(`${selector} {`))
      .flatMap((line) => line.slice(line.indexOf('{') + 1, line.lastIndexOf('}')).split(';'))
      .map((declaration) => declaration.trim())
      .filter(Boolean);
    expect(own(css, '.profile-filter button')).toEqual([]);
    expect(own(datesCss, '.dates-audiences button')).toEqual(['font: inherit']);
  });
});
