import { describe, expect, it } from 'vitest';
import { approvalLeadTime, approvalLeadTimeSentence } from './approvalLeadTime';

describe('approvalLeadTime (Z-211)', () => {
  it('usa o prazo publicado mais longo da selecao', () => {
    const lead = approvalLeadTime([{ leadTimeDays: 5 }, { leadTimeDays: 12 }, { leadTimeDays: null }], undefined, '2026-12-07');
    expect(lead?.diasUteis).toBe(12);
    expect(lead?.itensComPrazo).toBe(2);
    expect(lead?.itens).toBe(3);
    expect(lead?.apertado).toBe(false);
    expect(lead?.prazoLabel).toContain('dezembro');
  });

  it('cala quando nenhum item publica prazo', () => {
    expect(approvalLeadTime([{ leadTimeDays: null }, {}])).toBeNull();
    expect(approvalLeadTime([])).toBeNull();
  });

  it('marca data pretendida antes do prazo publicado', () => {
    const lead = approvalLeadTime([{ leadTimeDays: 10 }], '2026-12-10', '2026-12-07');
    expect(lead?.apertado).toBe(true);
    expect(approvalLeadTimeSentence(lead)).toContain('confirma a viabilidade');
  });

  it('nao conta feriado nacional no prazo da selecao', () => {
    expect(approvalLeadTime([{ leadTimeDays: 7 }], undefined, '2026-12-26')?.prazoLabel).toBe('6 de janeiro de 2027');
  });

  it('frase normal fala de chegada, sem prometer data fixa', () => {
    const sentence = approvalLeadTimeSentence(approvalLeadTime([{ leadTimeDays: 3 }], '2027-03-01', '2026-12-07'));
    expect(sentence).toContain('Pedindo hoje');
    expect(sentence).toContain('por volta de');
  });
});
