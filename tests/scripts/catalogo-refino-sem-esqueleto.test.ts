// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// N-090: refinar filtro ou página não pode apagar a grade exibida.
const fonte = readFileSync('src/pages/CatalogPage.tsx', 'utf8');

describe('refino sem apagar a grade (N-090)', () => {
  it('o esqueleto só aparece quando a consulta ainda descreve o que está em tela', () => {
    expect(fonte).toMatch(/catalogLoading && !catalog\.stale && \(!catalogoContinuo \|\| listProducts\.length === 0\) && <ProductGridSkeleton/);
  });

  it('a grade anterior fica marcada como em atualização e anuncia o estado', () => {
    expect(fonte).toMatch(/catalog\.stale \? ' is-updating' : ''/);
    // Z-061: so a lista que descreve outra consulta anuncia atualizacao; a
    // revalidacao em segundo plano com a lista certa na tela nao marca a grade.
    expect(fonte).toMatch(/aria-busy=\{catalog\.stale \|\| undefined\}/);
    expect(fonte).toMatch(/opacity: 0\.55/);
  });

  // Z-060: na lista continua a proxima pagina entra abaixo da grade existente.
  it('a lista continua nunca troca a grade pelo esqueleto', () => {
    expect(fonte).toMatch(/\(!catalogLoading \|\| catalogoContinuo\)/);
  });
});
