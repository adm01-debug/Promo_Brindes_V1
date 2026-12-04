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
