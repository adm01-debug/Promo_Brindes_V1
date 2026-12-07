// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// N-090: refinar filtro ou página não pode apagar a grade exibida.
const fonte = readFileSync('src/pages/CatalogPage.tsx', 'utf8');

describe('refino sem apagar a grade (N-090)', () => {
  it('o esqueleto só aparece quando a consulta ainda descreve o que está em tela', () => {
    expect(fonte).toMatch(/catalogLoading && !catalog\.stale && <ProductGridSkeleton/);
  });

  it('a grade anterior fica marcada como em atualização e anuncia o estado', () => {
    expect(fonte).toMatch(/catalog\.stale \? ' is-updating' : ''/);
    expect(fonte).toMatch(/aria-busy=\{catalog\.stale \|\| undefined\}/);
    expect(fonte).toMatch(/opacity: 0\.55/);
  });
});
