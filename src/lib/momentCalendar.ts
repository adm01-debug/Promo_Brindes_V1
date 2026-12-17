/**
 * Z-252 · Calendário da empresa: `.ics` dos momentos salvos (sem servidor)
 *
 * O arquivo é montado no navegador a partir do que a conta já tem
 * (`list_my_moments`). Nada sai do aparelho: quem exporta leva só os próprios
 * momentos, e o lembrete por e-mail/WhatsApp segue esperando D7 — o `.ics` no
 * calendário da pessoa é o que dá para entregar hoje.
 */
import type { RelationshipMoment } from './relationshipMoments';
import { MOMENT_TITLE_MAX } from './relationshipMoments';

const PRODID = '-//Promo Brindes//Calendario da empresa//PT-BR';

/** Escapa texto de propriedade ICS (RFC 5545 §3.3.11). */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/** Dobra as linhas a 75 octetos, como o RFC exige. */
function foldLine(line: string): string {
  if (line.length <= 75) return line;
  const parts: string[] = [];
  let rest = line;
  parts.push(rest.slice(0, 75));
  rest = rest.slice(75);
  while (rest.length > 74) {
    parts.push(` ${rest.slice(0, 74)}`);
    rest = rest.slice(74);
  }
  if (rest) parts.push(` ${rest}`);
  return parts.join('\r\n');
}

/** `2026-12-25` → `20261225`, dia inteiro, sem fuso (o momento é um dia do calendário). */
function compactDate(value: string): string {
  return value.replace(/-/g, '');
}

/** Texto único e determinístico por momento: exportar de novo não duplica na agenda. */
function uidFor(moment: RelationshipMoment): string {
  return `momento-${moment.id}@promobrindes.com.br`;
}

/** Gera o conteúdo do `.ics` com um evento de dia inteiro por momento. */
export function buildMomentsIcs(moments: readonly RelationshipMoment[], now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:${PRODID}`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Promo Brindes · datas da empresa',
  ];
  for (const moment of moments) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(moment.data)) continue;
    const day = compactDate(moment.data);
    const next = new Date(`${moment.data}T12:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    const summary = escapeIcsText(moment.titulo.slice(0, MOMENT_TITLE_MAX));
    lines.push(
      'BEGIN:VEVENT',
      `UID:${uidFor(moment)}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${day}`,
      `DTEND;VALUE=DATE:${next.toISOString().slice(0, 10).replace(/-/g, '')}`,
      `SUMMARY:${summary}`,
      'DESCRIPTION:Data guardada no calendário da empresa na sua conta Promo Brindes.',
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

/** Baixa o arquivo; nome estável para o navegador não criar duplicata a cada exportação. */
export function downloadMomentsIcs(moments: readonly RelationshipMoment[], now = new Date()): number {
  const included = moments.filter((moment) => /^\d{4}-\d{2}-\d{2}$/.test(moment.data));
  if (!included.length) return 0;
  const blob = new Blob([buildMomentsIcs(included, now)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'promo-brindes-calendario-da-empresa.ics';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return included.length;
}
