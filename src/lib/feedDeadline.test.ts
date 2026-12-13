import { describe, expect, it } from 'vitest';
import type { DatedOccasion } from './commemorativeDates';
import { formatDay, feedDeadline } from './feedDeadline';

function occasion(date: string, leadWeeks: [number, number] = [4, 6]): DatedOccasion {
  return {
    id: 'teste',
    name: 'Dia de Teste',
    eyebrow: '',
    description: '',
    concept: '',
    audiences: ['clientes'],
    kind: 'relacionamento',
    rule: { type: 'fixed', month: 1, day: 1 },
    leadWeeks,
    ideas: [],
    tags: [],
    date: new Date(`${date}T00:00:00.000Z`),
    dateKey: date,
  } as DatedOccasion;
}

describe('feedDeadline (Z-056/Q03)', () => {
  it('entra quando a próxima data está a menos de 60 dias', () => {
    const item = feedDeadline(new Date('2026-11-01T12:00:00.000Z'), occasion('2026-12-25'));
    expect(item).toMatchObject({ occasionName: 'Dia de Teste', occasionDay: '25/12', deadlineDay: '13/11', late: false });
    expect(item?.href).toBe('/datas-comemorativas?q=Dia%20de%20Teste');
  });

  it('fica fora quando a data ainda está longe', () => {
    expect(feedDeadline(new Date('2026-11-01T12:00:00.000Z'), occasion('2027-02-01'))).toBeNull();
  });

  it('some quando a data já passou', () => {
    expect(feedDeadline(new Date('2026-11-01T12:00:00.000Z'), occasion('2026-10-31'))).toBeNull();
  });

  it('avisa que a janela editorial encurtou quando a data-limite já passou', () => {
    const item = feedDeadline(new Date('2026-11-01T12:00:00.000Z'), occasion('2026-11-10'));
    expect(item).toMatchObject({ deadlineDay: '29/09', late: true });
  });

  it('formata o dia com dois dígitos', () => {
    expect(formatDay(new Date('2026-03-05T00:00:00.000Z'))).toBe('05/03');
  });

  it('sem data injetada usa a próxima data da agenda e nunca lança', () => {
    const item = feedDeadline();
    if (item) expect(item.occasionDay).toMatch(/^\d{2}\/\d{2}$/);
    else expect(item).toBeNull();
  });
});