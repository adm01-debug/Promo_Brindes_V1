import { describe, expect, it } from 'vitest';
import { FIRST_REPLY_SLA_BUSINESS_HOURS, queueWaitState } from './commercialSla';

/** Terça-feira 02/03/2027, 09:00 em São Paulo. */
const TUESDAY_9H = Date.UTC(2027, 2, 2, 12);

describe('idade do pedido na fila do back-office', () => {
  it('não mostra nada fora dos estágios que esperam primeira resposta', () => {
    expect(queueWaitState(new Date(TUESDAY_9H).toISOString(), 'in_progress', TUESDAY_9H)).toBeNull();
    expect(queueWaitState(new Date(TUESDAY_9H).toISOString(), 'quoted', TUESDAY_9H)).toBeNull();
    expect(queueWaitState(new Date(TUESDAY_9H).toISOString(), 'spam', TUESDAY_9H)).toBeNull();
  });

  it('conta horas úteis e escala o tom em 3 h e 4 h', () => {
    const createdAt = new Date(TUESDAY_9H).toISOString();
    const early = queueWaitState(createdAt, 'new', TUESDAY_9H + 2 * 3_600_000);
    expect(early?.businessHours).toBe(2);
    expect(early?.tone).toBe('ok');

    const warning = queueWaitState(createdAt, 'triaged', TUESDAY_9H + 3.5 * 3_600_000);
    expect(warning?.tone).toBe('warning');
    expect(warning?.label).toContain('3 h úteis');

    const late = queueWaitState(createdAt, 'new', TUESDAY_9H + 4 * 3_600_000);
    expect(late?.tone).toBe('late');
    expect(late?.businessHours).toBe(FIRST_REPLY_SLA_BUSINESS_HOURS);
  });

  it('pedido criado no fim de semana não nasce atrasado', () => {
    // sábado 06/03/2027 10:00 → segunda 08/03 10:00 = 2 h úteis (abre às 8h)
    const saturday = Date.UTC(2027, 2, 6, 13);
    const monday = Date.UTC(2027, 2, 8, 13);
    const state = queueWaitState(new Date(saturday).toISOString(), 'new', monday);
    expect(state?.businessHours).toBe(2);
    expect(state?.tone).toBe('ok');
  });

  it('data inválida ou ausente não renderiza aviso', () => {
    expect(queueWaitState(null, 'new', TUESDAY_9H)).toBeNull();
    expect(queueWaitState('', 'new', TUESDAY_9H)).toBeNull();
    expect(queueWaitState('ontem', 'new', TUESDAY_9H)).toBeNull();
  });
});