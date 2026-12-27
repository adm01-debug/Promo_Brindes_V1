import { describe, expect, it } from 'vitest';
import { leadTimePromise } from './leadTime';

describe('leadTimePromise (Z-159)', () => {
  it('sem prazo no catalogo nao promete nada', () => {
    expect(leadTimePromise(null)).toBeNull();
    expect(leadTimePromise(undefined)).toBeNull();
    expect(leadTimePromise(0)).toBeNull();
  });

  it('diz a data de pedido e a de prontidao, pulando o fim de semana', () => {
    // 18/12/2026 e sexta-feira: no caminho ha Natal (25/12) e 01/01, que nao
    // sao dia util; a decima data util e 05/01/2027.
    const promise = leadTimePromise(10, '2026-12-18');
    expect(promise?.chegaAte).toBe('2027-01-05');
    expect(promise?.texto).toContain('Pedindo até');
    expect(promise?.texto).toContain('10 dias úteis');
  });

  it('feriado nacional nao conta como dia util', () => {
    // O caso da tela: pedido em 26/12/2026, 7 dias uteis, com 01/01 no meio.
    expect(leadTimePromise(7, '2026-12-26')?.chegaAte).toBe('2027-01-06');
  });

  it('um dia util usa singular', () => {
    expect(leadTimePromise(1, '2026-12-18')?.texto).toContain('1 dia útil');
  });
});
