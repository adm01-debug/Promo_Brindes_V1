import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const layout = readFileSync(join(process.cwd(), 'src/components/Layout.tsx'), 'utf8');

/**
 * N-052: o menu marcava o item só quando a rota era exatamente o link. Na ficha
 * de produto, no detalhe do orçamento e nas landings de ideias nenhum item
 * aparecia ativo, e o visitante perdia a referência de onde estava.
 */
describe('N-052: menu ativo por seção, não por igualdade de rota', () => {
  it('deriva a seção pelo prefixo da rota', () => {
    const section = layout.match(/function navSectionFor[\s\S]*?\n {2}\}/);
    expect(section?.[0]).toContain("pathname.startsWith('/produto/')");
    expect(section?.[0]).toContain("return '/catalogo'");
  });

  it('a ficha de produto conta como Radar de produtos', () => {
    expect(layout).toMatch(/pathname === '\/catalogo' \|\| pathname\.startsWith\('\/produto\/'\)/);
  });

  it('os dois menus usam a marcação por seção', () => {
    expect(layout.match(/const active = isSectionActive\(item\)/g)).toHaveLength(2);
  });

  it('a área do cliente marca a rota corrente também nas páginas filhas', () => {
    expect(layout).toMatch(/to="\/minha-conta" aria-current=\{location\.pathname\.startsWith\('\/minha-conta'\)/);
    // N-015: o link do briefing também leva a origem da tela em que ela está.
    expect(layout).toMatch(/to="\/orcamento"(?: state=\{quoteLinkState\(location\)\})? aria-current=\{location\.pathname\.startsWith\('\/orcamento'\)/);
  });
});
