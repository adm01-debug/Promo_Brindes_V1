// Z-226: o .ics precisa abrir no Google Agenda e no Outlook. Os dois parsers sao
// rigorosos com a RFC 5545, entao o teste confere a forma do arquivo: CRLF em
// toda linha, nenhuma linha acima de 75 octetos (com a continuacao comecando em
// espaco) e VTIMEZONE explicito de Sao Paulo.
import { describe, expect, it } from 'vitest';
import { buildIcs, icsFileName, SAO_PAULO_TIMEZONE, type IcsEvent } from './ics';

const evento: IcsEvent = {
  uid: 'relacao-2026-12-25@promobrindes.com.br',
  title: 'Pedir o orçamento de Natal para a equipe de tecnologia da empresa cliente',
  date: '2026-12-25',
  description: 'Peça até esta data para o brinde chegar antes da confraternização.',
  url: 'https://promobrindes.com.br/datas-comemorativas',
};

const octetos = (value: string) => new TextEncoder().encode(value).length;

// Desfaz o dobramento da RFC 5545 3.1 para comparar o valor logico da propriedade.
function desdobrar(ics: string): string[] {
  const linhas = ics.split('\r\n');
  const saida: string[] = [];
  for (const linha of linhas) {
    if (linha.startsWith(' ') && saida.length) saida[saida.length - 1] += linha.slice(1);
    else saida.push(linha);
  }
  return saida;
}

describe('ics (Z-226)', () => {
  it('nenhuma linha passa de 75 octetos e toda linha usa CRLF', () => {
    const ics = buildIcs({ events: [evento], name: 'Agenda de conexões | Promo Brindes', now: new Date('2026-12-01T12:00:00Z') });
    for (const linha of ics.split('\r\n')) {
      expect(octetos(linha), `linha longa: ${linha.slice(0, 40)}`).toBeLessThanOrEqual(75);
    }
    expect(ics.endsWith('\r\n')).toBe(true);
    expect(ics.includes('\n\n')).toBe(false);
  });

  it('declara VTIMEZONE de Sao Paulo e eventos de dia inteiro com DTEND exclusivo', () => {
    const ics = buildIcs({ events: [evento], now: new Date('2026-12-01T12:00:00Z') });
    const linhas = desdobrar(ics);
    expect(linhas).toContain(`TZID:${SAO_PAULO_TIMEZONE}`);
    expect(ics).toContain('X-WR-TIMEZONE:America/Sao_Paulo');
    expect(linhas).toContain('DTSTART;VALUE=DATE:20261225');
    expect(linhas).toContain('DTEND;VALUE=DATE:20261226');
  });

  it('o titulo volta inteiro depois de desdobrar, mesmo com acento na quebra', () => {
    const ics = buildIcs({ events: [evento], now: new Date('2026-12-01T12:00:00Z') });
    const summary = desdobrar(ics).find((linha) => linha.startsWith('SUMMARY:')) ?? '';
    // O escape do ICS tambem dobra barra invertida, quebra de linha e ponto e virgula.
    const esperado = evento.title
      .replace(/\\/g, '\\\\')
      .replace(/\n/g, '\\n')
      .replace(/,/g, '\\,')
      .replace(/;/g, '\\;');
    expect(summary).toBe(`SUMMARY:${esperado}`);
  });

  it('evento com hora usa TZID explicito no DTSTART', () => {
    const ics = buildIcs({
      events: [{ ...evento, time: '09:30', durationMinutes: 45 }],
      now: new Date('2026-12-01T12:00:00Z'),
    });
    const linhas = desdobrar(ics);
    expect(linhas).toContain('DTSTART;TZID=America/Sao_Paulo:20261225T093000');
    expect(linhas).toContain('DTEND;TZID=America/Sao_Paulo:20261225T101500');
  });

  it('escapa texto livre e gera nome de arquivo sem acento', () => {
    const ics = buildIcs({ events: [{ ...evento, title: 'Dia; com, vírgula' }], now: new Date('2026-12-01T12:00:00Z') });
    expect(desdobrar(ics)).toContain('SUMMARY:Dia\\; com\\, vírgula');
    expect(icsFileName('Agenda de conexões')).toBe('agenda-de-conexoes.ics');
  });
});
