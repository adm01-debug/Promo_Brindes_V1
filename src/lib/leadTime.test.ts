import { describe, expect, it } from 'vitest';
import { leadTimePromise } from './leadTime';

describe('leadTimePromise (Z-159)', () => {
  it('sem prazo no catalogo nao promete nada', () => {
    expect(leadTimePromise(null)).toBeNull();
    expect(leadTimePromise(undefined)).toBeNull();
    expect(leadTimePromise(0)).toBeNull();
  });

  it('diz a data de pedido e a de prontidao, pulando o fim de semana', () => {
    // 18/12/2026 e sexta-feira: 10 dias uteis caem em 01/01/2027, que o calculo
    // conta mesmo sendo feriado -- feriado e tratado pelo time comercial.
    const promise = leadTimePromise(10, '2026-12-18');
    expect(promise?.chegaAte).toBe('2027-01-01');
    expect(promise?.texto).toContain('Pedindo até');
    expect(promise?.texto).toContain('10 dias úteis');
  });

  it('um dia util usa singular', () => {
    expect(leadTimePromise(1, '2026-12-18')?.texto).toContain('1 dia útil');
  });
});
