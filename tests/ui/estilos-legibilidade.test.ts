import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// E-154: texto de apoio abaixo de 10px fica ilegivel. O piso de 0,625rem
// (10px na base de 16px do html) e medido aqui lendo a folha de estilo de
// verdade, nao a classe que ela estiliza.
const css = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');
const tamanhosRem = [...css.matchAll(/font-size:\s*(0?\.\d+)rem/g)].map((achado) => Number(achado[1]));

describe('legibilidade do texto de apoio (E-154)', () => {
  it('nenhuma regra declara fonte abaixo de 0,625rem', () => {
    expect(tamanhosRem.filter((tamanho) => tamanho < 0.625)).toEqual([]);
  });

  it('mede o piso de verdade (fonte encontrada, nao arquivo vazio)', () => {
    expect(tamanhosRem.length).toBeGreaterThan(100);
    expect(tamanhosRem).toContain(0.625);
  });
});

// E-153: os controles de quantidade, busca, comparação e paginação ficavam
// abaixo dos 44px recomendados para alvo de toque. A regra de tamanho de alvo
// (E-108) só enxerga o que a página renderiza; esta lê a folha e barra a
// reintrodução das reduções específicas de tela pequena.
describe('alvo de toque (E-153)', () => {
  const regras = (seletor: string) => {
    const achados = [...css.matchAll(new RegExp(`\\${seletor}\\s*\\{([^}]*)\\}`, 'g'))].map((m) => m[1]);
    expect(achados.length, `regra de ${seletor} encontrada`).toBeGreaterThan(0);
    return achados.join('; ');
  };

  it.each([
    ['.quantity-control--small', /height:\s*44px/],
    ['.product-card__compare', /height:\s*44px/],
  ])('%s tem 44px de alvo', (seletor, esperado) => {
    expect(regras(seletor)).toMatch(esperado);
  });

  it('o botão de limpar a busca não volta a encolher', () => {
    const limpar = css.match(/\.catalog-search button\[type='button'\]\s*\{([^}]*)\}/)?.[1] || '';
    expect(limpar).toMatch(/width:\s*44px/);
    expect(css).not.toMatch(/\.catalog-search button\s*\{[^}]*height:\s*38px/);
  });

  it('a paginação no celular não reduz o alvo junto com a fonte', () => {
    const mobile = css.match(/\.pagination button\s*\{[^}]*font-size:\s*0;[^}]*\}/g) || [];
    expect(mobile.length).toBeGreaterThan(0);
    for (const regra of mobile) expect(regra).toMatch(/min-height:\s*44px/);
  });
});

// E-106: borda de controle sem preenchimento é o único sinal de onde o campo
// começa; abaixo de 3:1 contra o fundo ela desaparece para quem tem baixa
// visão. As cores abaixo são as que a etapa corrigiu.
describe('contraste de borda de controle (E-106)', () => {
  const abaixoDoMinimo = ['#bfc0ba', '#bfc1ba', '#bbbdb7', '#ccc7bc', '#c9d1c8'];

  it('nenhuma borda de controle usa as cores abaixo de 3:1', () => {
    for (const cor of abaixoDoMinimo) expect(css.toLowerCase()).not.toContain(cor);
  });

  it('a cor substituta atinge 3:1 sobre o papel', () => {
    expect(css).toContain('#868a83');
  });
});
