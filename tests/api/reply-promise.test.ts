import { describe, expect, it } from 'vitest';
import { firstReplyPromise } from '../../api/_lib/replyPromise.js';

// Z-221/A15: 2026-12-29 e uma terca-feira (dia util, sem feriado nacional).
const TERCA_10H = Date.parse('2026-12-29T13:00:00.000Z'); // 10h em Sao Paulo
const TERCA_23H = Date.parse('2026-12-30T02:00:00.000Z'); // 23h de terca em Sao Paulo
const SEXTA_19H = Date.parse('2026-12-26T22:00:00.000Z'); // 19h de sexta em Sao Paulo

describe('prazo prometido na confirmacao do orcamento (Z-221)', () => {
  it('dentro do expediente promete 4 horas uteis sem falar de abertura', () => {
    expect(firstReplyPromise(TERCA_10H)).toBe('Respondemos em ate 4 horas uteis, no horario comercial.');
  });

  it('a noite avisa que a contagem comeca quando o time abrir de novo', () => {
    expect(firstReplyPromise(TERCA_23H)).toBe(
      'Respondemos em ate 4 horas uteis contadas a partir de quarta-feira, 30/12, as 08:00, quando o time volta ao horario comercial.',
    );
  });

  it('na sexta a noite a abertura e na segunda, nunca no fim de semana', () => {
    expect(firstReplyPromise(SEXTA_19H)).toContain('segunda-feira, 28/12, as 08:00');
  });

  it('feriado nacional empurra a abertura para o proximo dia util', () => {
    // 01/01/2027 (sexta) e feriado: a abertura seguinte e segunda, 04/01.
    const vesperaDoAnoNovo = Date.parse('2027-01-01T01:00:00.000Z'); // 31/12/2026, 22h
    expect(firstReplyPromise(vesperaDoAnoNovo)).toContain('segunda-feira, 04/01, as 08:00');
  });
});