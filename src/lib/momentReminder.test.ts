import { describe, expect, it, vi } from 'vitest';
import { momentReminderHref, momentReminderMessage, upcomingMoments } from './momentReminder';

describe('momentReminder (Z-226)', () => {
  const hoje = new Date('2026-12-17T12:00:00.000Z');
  const momentos = [
    { titulo: 'Aniversário de contrato', data: '2027-03-10' },
    { titulo: 'Meta batida', data: '2026-12-20' },
    { titulo: 'Passado', data: '2026-11-01' },
    { titulo: 'Longe demais', data: '2029-01-01' },
  ];

  it('lista só o futuro próximo, em ordem', () => {
    expect(upcomingMoments(momentos, 5, hoje).map((m) => m.titulo)).toEqual(['Meta batida', 'Aniversário de contrato']);
    expect(upcomingMoments(momentos, 1, hoje).map((m) => m.titulo)).toEqual(['Meta batida']);
  });

  it('mensagem cita cada data e o lembrete quando existe', () => {
    const texto = momentReminderMessage([
      { titulo: 'Aniversário de contrato', data: '2027-03-10', remindAt: '2027-02-24' },
    ]);
    expect(texto).toContain('10/03/2027: Aniversário de contrato (lembrete em 24/02/2027)');
    expect(texto).toContain('Pode me ajudar a planejar');
  });

  it('sem data futura ainda abre uma conversa útil', () => {
    expect(momentReminderMessage([])).toContain('Quero organizar as datas');
  });

  it('link wa.me carrega a mensagem codificada', () => {
    vi.useFakeTimers({ now: hoje, toFake: ['Date'] });
    const href = momentReminderHref([{ titulo: 'Meta batida', data: '2026-12-20' }], '5511999999999');
    vi.useRealTimers();
    expect(href.startsWith('https://wa.me/5511999999999?text=')).toBe(true);
    expect(decodeURIComponent(href.split('text=')[1] ?? '')).toContain('Meta batida');
  });
  it('link wa.me monta a lista sem depender do relogio da maquina', () => {
    // Regressao 24/12/2026: com `hoje` fixo em 17/12 a lista so trazia o que
    // estava a frente dele. Passando a data por parametro, o resultado nao muda
    // com o dia em que a suite roda — nem precisa de `useFakeTimers`.
    const href = momentReminderHref([{ titulo: 'Meta batida', data: '2026-12-20' }], '5511999999999', hoje);
    const texto = decodeURIComponent(href.split('text=')[1] ?? '');
    expect(texto).toContain('Meta batida');
    expect(texto).toContain('20/12/2026');
  });

  it('momento ja passado sai da lista quando a data de referencia avanca', () => {
    expect(momentReminderMessage([{ titulo: 'Meta batida', data: '2026-12-20' }], hoje)).toContain('Meta batida');
    expect(momentReminderMessage([{ titulo: 'Meta batida', data: '2026-12-20' }], new Date('2027-01-10T12:00:00.000Z')))
      .not.toContain('Meta batida');
  });
});
