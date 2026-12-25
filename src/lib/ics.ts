// Z-226: gerador de .ics unico para agenda de datas comemorativas.
// RFC 5545: VTIMEZONE explicito de America/Sao_Paulo (sem horario de verao desde
// 2019), DTSTAMP em UTC e eventos de dia inteiro com DTEND exclusivo.

export const SAO_PAULO_TIMEZONE = 'America/Sao_Paulo';

export interface IcsEvent {
  uid: string;
  title: string;
  /** `YYYY-MM-DD` na data local de Sao Paulo. */
  date: string;
  description?: string;
  url?: string;
  /** `HH:mm` local; ausente = dia inteiro. */
  time?: string;
  durationMinutes?: number;
}

export interface IcsCalendarOptions {
  events: IcsEvent[];
  name?: string;
  now?: Date;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function icsStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function compactDate(dateKey: string): string {
  return dateKey.replaceAll('-', '');
}

/** `YYYY-MM-DD` -> partes numericas, com fallback seguro para entrada invalida. */
function parseDateKey(dateKey: string): [number, number, number] {
  const partes = dateKey.split('-').map(Number);
  return [partes[0] ?? 1970, partes[1] ?? 1, partes[2] ?? 1];
}

function formatStamp(value: Date): string {
  return `${value.getUTCFullYear()}${String(value.getUTCMonth() + 1).padStart(2, '0')}${String(value.getUTCDate()).padStart(2, '0')}T${String(value.getUTCHours()).padStart(2, '0')}${String(value.getUTCMinutes()).padStart(2, '0')}00`;
}

function nextDateKey(dateKey: string): string {
  const [year, month, day] = parseDateKey(dateKey);
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}-${String(next.getUTCDate()).padStart(2, '0')}`;
}

function timeRange(dateKey: string, time: string, durationMinutes: number): [string, string] {
  const [year, month, day] = parseDateKey(dateKey);
  const partes = time.split(':').map(Number);
  const start = new Date(Date.UTC(year, month - 1, day, partes[0] ?? 0, partes[1] ?? 0));
  const end = new Date(start.getTime() + durationMinutes * 60_000);
  return [formatStamp(start), formatStamp(end)];
}

// America/Sao_Paulo: UTC-03 desde 2019, sem horario de verao. O bloco fixa o
// fuso para que Google Agenda e Outlook nao reinterpretem a hora local.
const SAO_PAULO_VTIMEZONE = [
  'BEGIN:VTIMEZONE',
  `TZID:${SAO_PAULO_TIMEZONE}`,
  'X-LIC-LOCATION:America/Sao_Paulo',
  'BEGIN:STANDARD',
  'DTSTART:19700101T000000',
  'TZOFFSETFROM:-0300',
  'TZOFFSETTO:-0300',
  'TZNAME:BRT',
  'END:STANDARD',
  'END:VTIMEZONE',
];

function eventLines(event: IcsEvent, now: Date): string[] {
  const lines = ['BEGIN:VEVENT', `UID:${escapeIcsText(event.uid)}`, `DTSTAMP:${icsStamp(now)}`];
  if (event.time) {
    const [start, end] = timeRange(event.date, event.time, event.durationMinutes ?? 60);
    lines.push(`DTSTART;TZID=${SAO_PAULO_TIMEZONE}:${start}`, `DTEND;TZID=${SAO_PAULO_TIMEZONE}:${end}`);
  } else {
    lines.push(`DTSTART;VALUE=DATE:${compactDate(event.date)}`, `DTEND;VALUE=DATE:${compactDate(nextDateKey(event.date))}`);
  }
  lines.push(`SUMMARY:${escapeIcsText(event.title)}`);
  if (event.description) lines.push(`DESCRIPTION:${escapeIcsText(event.description)}`);
  if (event.url) lines.push(`URL:${event.url}`);
  lines.push('TRANSP:TRANSPARENT', 'END:VEVENT');
  return lines;
}

// RFC 5545 3.1: nenhuma linha passa de 75 octetos, contando o CRLF. Nao dobrar
// faz o Outlook descartar SUMMARY/DESCRIPTION longos e mostrar o evento sem nome.
// O corte conta octeto de UTF-8, nunca caractere, para nao partir acento ao meio.
function foldLine(line: string): string {
  // TextEncoder/TextDecoder existem no navegador e no Node; `Buffer` nao existiria
  // no bundle do site.
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const bytes = encoder.encode(line);
  if (bytes.length <= 75) return line;
  const parts: string[] = [];
  let start = 0;
  let limite = 75;
  while (start < bytes.length) {
    let end = Math.min(start + limite, bytes.length);
    // Volta ate o limite cair na fronteira de um caractere (byte inicial de UTF-8).
    while (end < bytes.length && ((bytes[end] ?? 0) & 0xc0) === 0x80) end -= 1;
    parts.push(decoder.decode(bytes.subarray(start, end)));
    start = end;
    limite = 74; // a continuacao gasta 1 octeto no espaco inicial
  }
  return parts.join('\r\n ');
}

export function buildIcs({ events, name, now = new Date() }: IcsCalendarOptions): string {
  const head = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Promo Brindes//Agenda de conexoes//PT-BR', 'CALSCALE:GREGORIAN', `X-WR-TIMEZONE:${SAO_PAULO_TIMEZONE}`];
  if (name) head.push(`X-WR-CALNAME:${escapeIcsText(name)}`);
  const lines = [...head, ...SAO_PAULO_VTIMEZONE, ...events.flatMap((event) => eventLines(event, now)), 'END:VCALENDAR'];
  return `${lines.map(foldLine).join('\r\n')}\r\n`;
}

export function icsFileName(prefix: string): string {
  const slug = prefix
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${slug || 'agenda'}.ics`;
}
