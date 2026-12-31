import { describe, expect, it } from 'vitest';
import { isNationalHoliday, nationalHolidays } from './holidays';
import { businessHoursElapsed, businessMinutesElapsed, firstReplyDueAt, isBusinessDay } from './businessHours';

/** Instante UTC de uma hora local de São Paulo (UTC-3, sem horário de verão desde 2019). */
function sp(year: number, month: number, day: number, hour: number, minute = 0): number {
  return Date.UTC(year, month - 1, day, hour + 3, minute);
}

describe('feriados nacionais', () => {
  it('inclui as datas fixas e os móveis de 2027', () => {
    const holidays = nationalHolidays(2027);
    expect(holidays.has('2027-01-01')).toBe(true);
    expect(holidays.has('2027-03-28')).toBe(true); // Páscoa
    expect(holidays.has('2027-02-08')).toBe(true); // Carnaval, segunda
    expect(holidays.has('2027-02-09')).toBe(true); // Carnaval, terça
    expect(holidays.has('2027-03-26')).toBe(true); // Sexta-feira Santa
    expect(holidays.has('2027-05-27')).toBe(true); // Corpus Christi
    expect(holidays.has('2027-11-20')).toBe(true); // Consciência Negra
    expect(holidays.has('2027-12-25')).toBe(true);
    expect(isNationalHoliday('2027-03-25')).toBe(false);
  });

  it('calcula a Páscoa de anos conhecidos', () => {
    expect(nationalHolidays(2024).has('2024-03-31')).toBe(true);
    expect(nationalHolidays(2026).has('2026-04-05')).toBe(true);
    expect(nationalHolidays(2025).has('2025-04-20')).toBe(true);
  });
});

describe('horas úteis', () => {
  it('conta um dia cheio de expediente', () => {
    // terça 08:00 → terça 18:00 = 10 h; antes das 8h não conta
    expect(businessHoursElapsed(sp(2027, 3, 2, 7), sp(2027, 3, 2, 18))).toBe(10);
  });

  it('ignora o intervalo fora do expediente e o fim de semana', () => {
    // sexta 17:00 → segunda 10:00 = 1 h (sexta) + 2 h (segunda)
    expect(businessHoursElapsed(sp(2027, 3, 5, 17), sp(2027, 3, 8, 10))).toBe(3);
  });

  it('feriado prolongado não vira atraso', () => {
    // 20/11/2028 (Consciência Negra) cai numa segunda: sexta 17/11 17:00 → terça
    // 21/11 10:00 vale 1 h + 2 h. Sem o feriado, a segunda somaria 10 h.
    expect(isBusinessDay('2028-11-20')).toBe(false);
    expect(businessMinutesElapsed(sp(2028, 11, 17, 17), sp(2028, 11, 21, 10))).toBe(180);
  });

  it('criação fora do expediente começa a contar na próxima abertura', () => {
    // sábado 12:00 → segunda 08:00 = 0 h
    expect(businessMinutesElapsed(sp(2027, 3, 6, 12), sp(2027, 3, 8, 8))).toBe(0);
    // sábado 12:00 → segunda 08:30 = 30 min
    expect(businessMinutesElapsed(sp(2027, 3, 6, 12), sp(2027, 3, 8, 8, 30))).toBe(30);
  });

  it('não conta nada antes do início ou com data inválida', () => {
    expect(businessMinutesElapsed(sp(2027, 3, 2, 10), sp(2027, 3, 2, 10))).toBe(0);
    expect(businessMinutesElapsed(Number.NaN, sp(2027, 3, 2, 10))).toBe(0);
  });
});

describe('vencimento do SLA de primeira resposta (Z-222)', () => {
  // A busca fecha no minuto, entao comparamos com folga de 1 minuto.
  const esperado = (entrada: number, saida: number) => expect(Math.abs(Date.parse(firstReplyDueAt(entrada)) - saida)).toBeLessThanOrEqual(60_000);

  it('pedido de segunda 09:00 vence as 13:00 do mesmo dia', () => {
    esperado(sp(2027, 3, 1, 9), sp(2027, 3, 1, 13));
  });

  it('pedido de sexta 17:00 vence na segunda 11:00, porque o fim de semana nao conta', () => {
    esperado(sp(2027, 3, 5, 17), sp(2027, 3, 8, 11));
  });

  it('feriado prolongado nao vira atraso: quinta de Carnaval empurra o vencimento', () => {
    // 2027-02-08 e 09 sao Carnaval (segunda e terca); quarta 10/02 o expediente volta.
    esperado(sp(2027, 2, 5, 17), sp(2027, 2, 10, 11));
  });

  it('pedido de madrugada comeca a contar as 08:00', () => {
    esperado(sp(2027, 3, 2, 3), sp(2027, 3, 2, 12));
  });
});
