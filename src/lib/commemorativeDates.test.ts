import { describe, expect, it, vi } from 'vitest';
import { agendaFileYears, agendaYearWarning, commemorativeOccasions, easterDate, filterOccasions, leadWeeksWindow, nextOccasion, occasionCalendarFile, occasionsForYear, savedOccasionsCalendarFile, whatsappReminderMessage, whatsappReminderUrl, planningDate, planningDeadline, planningStatus, prioritizeUpcomingOccasions, resolveOccasionDate, saoPauloToday, toDateKey } from './commemorativeDates';

describe('commemorativeDates', () => {
  it('calcula datas móveis brasileiras sem depender do fuso do navegador', () => {
    expect(toDateKey(easterDate(2026))).toBe('2026-04-05');
    expect(toDateKey(resolveOccasionDate({ type: 'easter', offsetDays: -47 }, 2026))).toBe('2026-02-17');
    expect(toDateKey(resolveOccasionDate({ type: 'nth-weekday', month: 5, weekday: 0, occurrence: 2 }, 2026))).toBe('2026-05-10');
    expect(toDateKey(resolveOccasionDate({ type: 'nth-weekday', month: 8, weekday: 0, occurrence: 2 }, 2026))).toBe('2026-08-09');
    expect(toDateKey(resolveOccasionDate({ type: 'nth-weekday', month: 11, weekday: 5, occurrence: 4 }, 2026))).toBe('2026-11-27');
  });

  it('mantem 29 de fevereiro em ano bissexto e nao desloca o dia seguinte', () => {
    const bissexto = resolveOccasionDate({ type: 'fixed', month: 2, day: 29 }, 2028);
    expect(toDateKey(bissexto)).toBe('2028-02-29');
    expect(toDateKey(new Date(bissexto.getTime() + 86_400_000))).toBe('2028-03-01');

    expect(toDateKey(easterDate(2028))).toBe('2028-04-16');
    expect(toDateKey(easterDate(2024))).toBe('2024-03-31');
  });

  it('escapa virgula, ponto e virgula, barra invertida e quebra de linha no ICS', () => {
    const occasion = occasionsForYear(2026).find((item) => item.id === 'dia-do-cliente');
    expect(occasion).toBeDefined();
    const arquivo = occasionCalendarFile({ ...occasion!, name: 'Dia, teste; com \\ barra' }, 'https://promobrindes.com.br/agenda');
    const linhaResumo = arquivo.split('\r\n').find((linha) => linha.startsWith('SUMMARY:')) || '';
    const titulo = 'Dia, teste; com \\ barra \u2014 campanha Promo Brindes';
    expect(linhaResumo).toBe(`SUMMARY:${titulo.replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;')}`);
    expect(linhaResumo).not.toMatch(/[^\\],/);
    expect(arquivo.split('\r\n').filter((linha) => !/\s/.test(linha) || /^[A-Z]+[;:]/.test(linha)).length).toBeGreaterThan(0);
    expect(arquivo.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(arquivo).not.toMatch(/[^\r]\n/);
  });

  it('mantém todas as ocasiões ordenadas e com identificadores únicos', () => {
    const occasions = occasionsForYear(2027);
    expect(occasions).toHaveLength(commemorativeOccasions.length);
    expect(new Set(occasions.map((occasion) => occasion.id)).size).toBe(occasions.length);
    expect(occasions.every((occasion, index) => index === 0 || occasion.date >= (occasions[index - 1]?.date || occasion.date))).toBe(true);
  });

  it('filtra por mês, público e busca sem exigir acentos', () => {
    const occasions = occasionsForYear(2026);
    expect(filterOccasions(occasions, { month: 8, audience: 'clientes', query: 'dia cliente' }).map((item) => item.id)).toEqual(['dia-do-cliente']);
    expect(filterOccasions(occasions, { month: 4, audience: 'colaboradores', query: 'maes cuidado' }).map((item) => item.id)).toEqual(['dia-das-maes']);
  });

  it('avança para o ano seguinte depois da última ocasião', () => {
    expect(nextOccasion(new Date(2026, 11, 31, 12)).dateKey).toBe('2027-01-01');
  });

  it('prioriza as próximas oportunidades sem esconder as datas anteriores', () => {
    const ordered = prioritizeUpcomingOccasions(occasionsForYear(2026), new Date(2026, 8, 10, 14));
    expect(ordered[0]?.dateKey).toBe('2026-09-15');
    expect(ordered).toHaveLength(commemorativeOccasions.length);
    expect(ordered.at(-1)?.date.getTime()).toBeLessThan(Date.UTC(2026, 8, 10));
  });

  it('gera evento de dia inteiro e lembrete de planejamento sem deslocar datas', () => {
    const clientDay = occasionsForYear(2026).find((item) => item.id === 'dia-do-cliente');
    expect(clientDay).toBeDefined();
    expect(toDateKey(planningDate(clientDay!))).toBe('2026-07-21');
    const ics = occasionCalendarFile(clientDay!, 'https://example.com/datas-comemorativas?data=dia-do-cliente');
    expect(ics).toContain('DTSTART;VALUE=DATE:20260915');
    expect(ics).toContain('DTEND;VALUE=DATE:20260916');
    // Z-226: o VTIMEZONE tem um DTSTART proprio; o que nao pode existir e evento com hora.
    const evento = ics.slice(ics.indexOf('BEGIN:VEVENT'), ics.indexOf('END:VEVENT'));
    expect(evento).not.toContain('DTSTART:');
  });
  it('nao desloca datas na virada de mes, de ano e em ano bissexto', () => {
    // 31 de dezembro + 1 dia tem de cair em 1 de janeiro do ano seguinte, sem
    // escorregar para 31/12 de novo nem para 2027-13-01.
    const reveillon = { id: 'x', date: new Date(Date.UTC(2026, 11, 31)) } as never;
    const ics = occasionCalendarFile(reveillon, 'https://example.com/datas');
    expect(ics).toContain('DTSTART;VALUE=DATE:20261231');
    expect(ics).toContain('DTEND;VALUE=DATE:20270101');

    // 28 de fevereiro de ano bissexto + 1 dia = 29/02, nao 01/03.
    const bissexto = { id: 'y', date: new Date(Date.UTC(2028, 1, 28)) } as never;
    const icsBissexto = occasionCalendarFile(bissexto, 'https://example.com/datas');
    expect(icsBissexto).toContain('DTSTART;VALUE=DATE:20280228');
    expect(icsBissexto).toContain('DTEND;VALUE=DATE:20280229');

    // 29 de fevereiro de ano bissexto + 1 dia = 01/03.
    const ultimoDia = { id: 'z', date: new Date(Date.UTC(2028, 1, 29)) } as never;
    expect(occasionCalendarFile(ultimoDia, 'https://example.com/datas')).toContain('DTEND;VALUE=DATE:20280301');
  });

  it('escapa os caracteres reservados do RFC 5545 no ICS', () => {
    const ocasiao = {
      id: 'escapetest',
      date: new Date(Date.UTC(2026, 8, 15)),
      name: 'Dia; do, Cliente',
      concept: 'Linha 1\nLinha 2, com virgula, ponto e virgula; e barra \\ invertida',
      leadWeeks: [2, 4],
    } as never;
    const ics = occasionCalendarFile(ocasiao, 'https://example.com/datas');
    const summary = ics.split('\r\n').find((line: string) => line.startsWith('SUMMARY:')) as string;
    const description = ics.split('\r\n').find((line: string) => line.startsWith('DESCRIPTION:')) as string;
    // Nenhum ; , ou \ solto pode sobrar no valor: senao o parser do calendario
    // corta o titulo no meio.
    expect(summary).not.toMatch(/(?<!\\);|(?<!\\),/);
    expect(summary).toContain('\\;');
    expect(summary).toContain('\\,');
    expect(description).toContain('\\n');
    expect(description).toContain('\\\\');
    // O texto nao pode quebrar o envelope do arquivo.
    expect(ics.split('\r\n').filter((line: string) => line === 'BEGIN:VEVENT')).toHaveLength(1);
    expect(ics.split('\r\n').filter((line: string) => line === 'END:VEVENT')).toHaveLength(1);
  });

  it('E-190: o dia de referência da agenda vem de São Paulo, igual em qualquer fuso do dispositivo', () => {
    // 01:00 UTC de 16/09 ainda é 15/09 (Dia do Cliente) em São Paulo.
    const instant = new Date('2026-09-16T01:00:00.000Z');
    try {
      const resultados = ['UTC', 'Asia/Tokyo', 'America/Los_Angeles', 'Pacific/Kiritimati'].map((tz) => {
        vi.stubEnv('TZ', tz);
        return {
          hoje: toDateKey(saoPauloToday(instant)),
          proxima: nextOccasion(instant).dateKey,
          primeira: prioritizeUpcomingOccasions(occasionsForYear(2026), instant)[0]?.dateKey,
        };
      });
      for (const resultado of resultados) {
        expect(resultado).toEqual({ hoje: '2026-09-15', proxima: '2026-09-15', primeira: '2026-09-15' });
      }
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('E-190: o ICS traz DTSTAMP em UTC e as propriedades obrigatórias do VEVENT', () => {
    const clientDay = occasionsForYear(2026).find((item) => item.id === 'dia-do-cliente');
    const linhas = occasionCalendarFile(clientDay!, 'https://example.com/datas', false, new Date('2026-12-01T12:34:56.789Z')).split('\r\n');
    const evento = linhas.slice(linhas.indexOf('BEGIN:VEVENT'), linhas.indexOf('END:VEVENT') + 1);
    expect(evento).toContain('DTSTAMP:20261201T123456Z');
    for (const propriedade of ['UID:', 'DTSTAMP:', 'DTSTART;VALUE=DATE:']) {
      expect(evento.filter((linha) => linha.startsWith(propriedade))).toHaveLength(1);
    }
    expect(linhas.filter((linha) => linha.startsWith('DTSTAMP:')).every((linha) => /^DTSTAMP:\d{8}T\d{6}Z$/.test(linha))).toBe(true);
  });

  it('CRIT-1-6: a antecedência é editorial e o lembrete de planejamento carrega a ressalva comercial', () => {
    const occasion = { ...occasionsForYear(2026).find((item) => item.id === 'dia-do-cliente')!, leadWeeks: [3, 8] as [number, number] };
    expect(leadWeeksWindow(occasion)).toBe('3 a 8 semanas');
    expect(leadWeeksWindow({ leadWeeks: [4, 4] })).toBe('4 semanas');

    // Z-226: a descricao passa de 75 octetos e o RFC 5545 a quebra em varias
    // linhas; desdobrar antes de comparar e o que o cliente de e-mail faz.
    const descricao = occasionCalendarFile(occasion, 'https://example.com/datas', true) // Z-226
      .replace(/\r\n[ \t]/g, '')
      .split('\r\n')
      .find((linha) => linha.startsWith('DESCRIPTION:')) as string;
    expect(descricao).toContain('Anteced\u00eancia editorial: 3 a 8 semanas');
    expect(descricao).toContain('prazo');
    expect(descricao).toContain('confirmados na proposta');
  });

  it('Z-226: o .ics declara VTIMEZONE de America/Sao_Paulo para Google Agenda e Outlook', () => {
    const clientDay = occasionsForYear(2026).find((item) => item.id === 'dia-do-cliente')!;
    const ics = occasionCalendarFile(clientDay, 'https://example.com/datas');
    expect(ics).toContain('BEGIN:VTIMEZONE');
    expect(ics).toContain('TZID:America/Sao_Paulo');
    expect(ics).toContain('X-WR-TIMEZONE:America/Sao_Paulo');
    expect(ics).toContain('TZOFFSETTO:-0300');
    // VTIMEZONE antes de qualquer VEVENT: parser antigo descarta o arquivo se vier depois.
    expect(ics.indexOf('BEGIN:VTIMEZONE')).toBeLessThan(ics.indexOf('BEGIN:VEVENT'));
  });

  it('Z-226: todas as datas salvas cabem em um unico .ics, com evento de gesto e de planejamento', () => {
    const salvas = occasionsForYear(2026).filter((item) => ['dia-do-cliente', 'ano-novo'].includes(item.id));
    const ics = savedOccasionsCalendarFile(salvas, 'https://example.com/datas');
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(salvas.length * 2);
    expect(new Set(ics.split('\r\n').filter((linha) => linha.startsWith('UID:'))).size).toBe(salvas.length * 2);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it('Z-226: o lembrete no WhatsApp mostra pedir ate e gesto em, e abre wa.me para si mesmo', () => {
    const salvas = occasionsForYear(2026).filter((item) => item.id === 'dia-do-cliente');
    const mensagem = whatsappReminderMessage(salvas, 'https://promobrindes.com.br/datas-comemorativas');
    expect(mensagem).toContain('Dia do Cliente');
    expect(mensagem).toContain('gesto em 2026-09-15');
    expect(mensagem).toContain('pedir at\u00e9');
    expect(mensagem).toContain('Anteced\u00eancia editorial');
    const url = whatsappReminderUrl(salvas, 'https://promobrindes.com.br/datas-comemorativas');
    expect(url.startsWith('https://wa.me/?text=')).toBe(true);
    expect(decodeURIComponent(url.split('text=')[1] ?? '')).toBe(mensagem);
    // Nada de envio automatico: nenhum numero de destino no link.
    expect(url).not.toMatch(/wa\.me\/\d/);
  });

  it('Z-226: acima do limite o lembrete resume em vez de virar parede no WhatsApp', () => {
    const todas = occasionsForYear(2026);
    const mensagem = whatsappReminderMessage(todas, 'https://example.com/datas');
    expect(mensagem).toContain('e mais');
    expect(mensagem.split('\n').length).toBeLessThan(20);
  });

  it('CRIT-1-6: planningStatus e planningDeadline distinguem data passada, janela vencida e janela aberta', () => {
    const occasion = { date: new Date(Date.UTC(2026, 9, 15)), leadWeeks: [2, 4] } as never;
    const antes = new Date(Date.UTC(2026, 0, 1));
    const dentro = new Date(Date.UTC(2026, 8, 25));
    const depois = new Date(Date.UTC(2026, 10, 1));

    expect(planningStatus(occasion, antes)).toBe('open');
    expect(toDateKey(planningDeadline(occasion, antes))).toBe('2026-09-17');
    expect(planningStatus(occasion, dentro)).toBe('late');
    expect(toDateKey(planningDeadline(occasion, dentro))).toBe('2026-09-25');
    expect(planningStatus(occasion, depois)).toBe('past');
    expect(toDateKey(planningDeadline(occasion, depois))).toBe('2026-11-01');
  });
});

describe('agendaYearWarning (Z-227/Q11)', () => {
  it('avisa em dezembro quando a agenda do ano seguinte não existe', () => {
    const warning = agendaYearWarning(new Date('2027-12-20T12:00:00.000Z'), ['content/datas/2027.json']);
    expect(warning).toContain('2028');
    expect(warning).toContain('11 dias');
  });

  it('não avisa quando o arquivo do ano seguinte já foi publicado', () => {
    expect(agendaYearWarning(new Date('2027-12-20T12:00:00.000Z'), ['content/datas/2027.json', 'content/datas/2028.json'])).toBeNull();
  });

  it('não avisa antes dos últimos 60 dias do ano', () => {
    expect(agendaYearWarning(new Date('2027-06-01T12:00:00.000Z'), ['content/datas/2027.json'])).toBeNull();
  });

  it('lê os anos publicados a partir dos nomes de arquivo', () => {
    expect(agendaFileYears(['content/datas/2026.json', 'content/datas/2027.json', 'content/datas/README.md'])).toEqual([2026, 2027]);
  });
});
