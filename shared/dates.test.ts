import { describe, expect, it } from 'vitest';
import { parseLocalDate, toLocalDateKey } from './dates';

describe('parseLocalDate (Z-281/Y04)', () => {
  it('lê AAAA-MM-DD como meio-dia local, sem cair no dia anterior', () => {
    const today = toLocalDateKey(new Date());
    const parsed = parseLocalDate(today);
    expect(parsed).not.toBeNull();
    expect(toLocalDateKey(parsed as Date)).toBe(today);
    expect((parsed as Date).getHours()).toBe(12);
  });

  it('recusa formato errado e data impossível', () => {
    expect(parseLocalDate('15/12/2026')).toBeNull();
    expect(parseLocalDate('2026-02-30')).toBeNull();
    expect(parseLocalDate('')).toBeNull();
  });

  it('mantém o dia do calendário nos meses de borda', () => {
    expect(toLocalDateKey(parseLocalDate('2026-01-01') as Date)).toBe('2026-01-01');
    expect(toLocalDateKey(parseLocalDate('2026-12-31') as Date)).toBe('2026-12-31');
  });
});