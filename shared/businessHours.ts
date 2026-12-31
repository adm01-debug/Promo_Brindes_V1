import { isNationalHoliday } from './holidays.js';

/**
 * Horas úteis do time comercial: segunda a sexta, 8h às 18h em São Paulo, o
 * expediente único do ecossistema (decisão de 27/12/2026; antes, 9h às 18h)
 * (mesmo expediente anunciado em `COMMERCIAL_HOURS`). Feriado nacional não
 * conta (Q07: feriado prolongado não vira atraso).
 */
export const BUSINESS_OPEN_HOUR = 8;
export const BUSINESS_CLOSE_HOUR = 18;
export const BUSINESS_TIME_ZONE = 'America/Sao_Paulo';
/** Primeira resposta a um pedido novo (D4, respondida pelo dono em 02/12/2026): 4 horas úteis. */
export const FIRST_REPLY_SLA_BUSINESS_HOURS = 4;

const MINUTE_MS = 60_000;
const HOUR_MS = 3_600_000;
/** Trava de segurança: uma criação há mais de 3 anos deixa de acumular. */
const MAX_DAYS = 1_200;

const partsFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: BUSINESS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

interface LocalParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

function localParts(ms: number): LocalParts {
  const parts = partsFormatter.formatToParts(new Date(ms));
  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour),
    minute: Number(map.minute),
  };
}

/** Deslocamento do fuso no instante dado, em minutos. */
function zoneOffsetMinutes(ms: number): number {
  const p = localParts(ms);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  return Math.round((asUtc - Math.floor(ms / MINUTE_MS) * MINUTE_MS) / MINUTE_MS);
}

/** Instante UTC da meia-noite local de um dia do fuso comercial. */
function localMidnightMs(year: number, month: number, day: number): number {
  const guess = Date.UTC(year, month - 1, day);
  let offset = zoneOffsetMinutes(guess);
  let resolved = guess - offset * MINUTE_MS;
  const refined = zoneOffsetMinutes(resolved);
  if (refined !== offset) {
    offset = refined;
    resolved = guess - offset * MINUTE_MS;
  }
  return resolved;
}

function dayKey(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** `true` quando o dia (chave `YYYY-MM-DD`) tem expediente comercial. */
export function isBusinessDay(dateKey: string): boolean {
  if (isNationalHoliday(dateKey)) return false;
  const weekday = new Date(`${dateKey}T12:00:00.000Z`).getUTCDay();
  return weekday !== 0 && weekday !== 6;
}

/** `true` quando o instante cai no expediente comercial (dia útil, das 8h às 18h). */
export function isBusinessTime(ms: number): boolean {
  const { year, month, day, hour } = localParts(ms);
  return isBusinessDay(dayKey(year, month, day)) && hour >= BUSINESS_OPEN_HOUR && hour < BUSINESS_CLOSE_HOUR;
}

/**
 * Instante em que o expediente abre de novo, contado do instante dado quando
 * ele esta fora do horario util. Dentro do expediente devolve o proprio
 * instante, porque nao ha espera pela abertura (Z-221/A15).
 */
export function nextBusinessOpening(ms: number): number {
  if (!Number.isFinite(ms) || isBusinessTime(ms)) return ms;
  const start = localParts(ms);
  const cursor = new Date(Date.UTC(start.year, start.month - 1, start.day));
  for (let guard = 0; guard < MAX_DAYS; guard += 1) {
    const year = cursor.getUTCFullYear();
    const month = cursor.getUTCMonth() + 1;
    const day = cursor.getUTCDate();
    const open = localMidnightMs(year, month, day) + BUSINESS_OPEN_HOUR * HOUR_MS;
    if (open > ms && isBusinessDay(dayKey(year, month, day))) return open;
    cursor.setUTCDate(day + 1);
  }
  return ms;
}

/**
 * Minutos úteis decorridos entre dois instantes, contando apenas o expediente
 * comercial. Criação fora do expediente começa a contar na próxima abertura.
 */
export function businessMinutesElapsed(fromMs: number, toMs: number): number {
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs) || toMs <= fromMs) return 0;
  const start = localParts(fromMs);
  const cursor = new Date(Date.UTC(start.year, start.month - 1, start.day));
  let total = 0;
  let guard = 0;
  while (guard < MAX_DAYS) {
    guard += 1;
    const year = cursor.getUTCFullYear();
    const month = cursor.getUTCMonth() + 1;
    const day = cursor.getUTCDate();
    const midnight = localMidnightMs(year, month, day);
    if (midnight > toMs) break;
    if (isBusinessDay(dayKey(year, month, day))) {
      const open = midnight + BUSINESS_OPEN_HOUR * HOUR_MS;
      const close = midnight + BUSINESS_CLOSE_HOUR * HOUR_MS;
      const from = Math.max(fromMs, open);
      const to = Math.min(toMs, close);
      if (to > from) total += (to - from) / MINUTE_MS;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return Math.round(total);
}

/** Horas úteis decorridas entre dois instantes (ver `businessMinutesElapsed`). */
export function businessHoursElapsed(fromMs: number, toMs: number): number {
  return businessMinutesElapsed(fromMs, toMs) / 60;
}

/**
 * Quando o SLA de primeira resposta vence, em ISO (Z-222). É o mesmo prazo das
 * 4 horas úteis do back-office, para o alerta e a tela não divergirem. Conta a
 * partir do instante de chegada e só dentro do expediente, então um pedido que
 * entra na véspera de feriado prolongado vence depois do feriado (Q07).
 */
export function firstReplyDueAt(fromMs: number): string {
  if (!Number.isFinite(fromMs)) return new Date(Number.NaN).toISOString();
  const alvoMinutos = FIRST_REPLY_SLA_BUSINESS_HOURS * 60;
  // Busca binária em 32 dias: cobre feriado prolongado e ponte sem depender de adivinhar quantos.
  let low = fromMs;
  let high = fromMs + (32 * 24 * HOUR_MS);
  for (let i = 0; i < 40 && high - low > MINUTE_MS; i += 1) {
    const middle = Math.floor((low + high) / 2);
    if (businessMinutesElapsed(fromMs, middle) >= alvoMinutos) high = middle;
    else low = middle;
  }
  return new Date(high).toISOString();
}
