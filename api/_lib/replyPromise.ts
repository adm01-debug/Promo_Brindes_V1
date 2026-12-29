/**
 * Z-221 (A15): a confirmacao que o cliente recebe diz quanto tempo o time tem
 * para responder e, quando o pedido chega fora do expediente, a partir de
 * quando a contagem comeca. Antes, o e-mail so prometia "vamos conversar" sem
 * prazo e o WhatsApp repetia o mesmo template de dia util as 23h.
 *
 * Fonte unica do prazo: `shared/businessHours` (D4: 4 horas uteis) e o mesmo
 * expediente do site (D12: segunda a sexta, 8h as 18h em Sao Paulo).
 */
import {
  BUSINESS_TIME_ZONE,
  FIRST_REPLY_SLA_BUSINESS_HOURS,
  isBusinessTime,
  nextBusinessOpening,
} from '../../shared/businessHours.js';

const DAY_FORMATTER = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: '2-digit',
  month: '2-digit',
  timeZone: BUSINESS_TIME_ZONE,
});

function formatOpening(ms: number): string {
  const local = new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: BUSINESS_TIME_ZONE,
  }).format(new Date(ms));
  return `${DAY_FORMATTER.format(new Date(ms))}, as ${local}`;
}

/**
 * Frase de prazo. Dentro do expediente: "respondemos em ate 4 horas uteis".
 * Fora: acrescenta quando a contagem comeca, para o cliente nao esperar uma
 * resposta de madrugada (A15).
 */
export function firstReplyPromise(nowMs: number): string {
  const hours = `${FIRST_REPLY_SLA_BUSINESS_HOURS} horas uteis`;
  if (isBusinessTime(nowMs)) return `Respondemos em ate ${hours}, no horario comercial.`;
  return `Respondemos em ate ${hours} contadas a partir de ${formatOpening(nextBusinessOpening(nowMs))}, quando o time volta ao horario comercial.`;
}