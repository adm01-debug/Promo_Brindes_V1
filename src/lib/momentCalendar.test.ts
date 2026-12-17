import { describe, expect, it } from 'vitest';
import { buildMomentsIcs, escapeIcsText } from './momentCalendar';
import type { RelationshipMoment } from './relationshipMoments';

const moment = (overrides: Partial<RelationshipMoment> = {}): RelationshipMoment => ({
  id: '11111111-1111-4111-8111-111111111111',
  titulo: 'Aniversário da empresa',
  data: '2026-12-25',
  remindAt: null,
  origem: 'aniversario',
  createdAt: '2026-12-01T10:00:00Z',
  ...overrides,
});

describe('calendário da empresa (Z-252)', () => {
  it('gera evento de dia inteiro com UID estável', () => {
    const ics = buildMomentsIcs([moment()], new Date('2026-12-17T12:00:00Z'));
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('END:VCALENDAR');
    expect(ics).toContain('DTSTART;VALUE=DATE:20261225');
    expect(ics).toContain('DTEND;VALUE=DATE:20261226');
    expect(ics).toContain('UID:momento-11111111-1111-4111-8111-111111111111@promobrindes.com.br');
    expect(ics).toContain('DTSTAMP:20261217T120000Z');
    expect(buildMomentsIcs([moment()])).toContain('UID:momento-11111111');
  });

  it('vira o mês quando o momento é o último dia', () => {
    const ics = buildMomentsIcs([moment({ data: '2027-02-28' })]);
    expect(ics).toContain('DTSTART;VALUE=DATE:20270228');
    expect(ics).toContain('DTEND;VALUE=DATE:20270301');
  });

  it('escapa vírgula, ponto e vírgula, barra e quebra de linha', () => {
    const ics = buildMomentsIcs([moment({ titulo: 'Festa; equipe, tudo\njunto \\ ok' })]);
    expect(ics).toContain('SUMMARY:Festa\\; equipe\\, tudo\\njunto \\\\ ok');
  });

  it('ignora data inválida em vez de gerar evento quebrado', () => {
    const ics = buildMomentsIcs([moment({ data: 'amanha' })]);
    expect(ics).not.toContain('BEGIN:VEVENT');
  });

  it('dobra linhas longas a 75 caracteres', () => {
    const ics = buildMomentsIcs([moment({ titulo: 'a'.repeat(100) })]);
    for (const line of ics.split('\r\n')) expect(line.length).toBeLessThanOrEqual(75);
  });

  it('escapeIcsText preserva texto simples', () => {
    expect(escapeIcsText('Dia do cliente')).toBe('Dia do cliente');
  });
});
