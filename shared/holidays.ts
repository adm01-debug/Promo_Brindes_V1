/**
 * Feriados nacionais brasileiros usados para contar horas e dias úteis
 * (Z-222, Z-227, Q07). A fonte é a lei: datas fixas abaixo, mais os feriados
 * móveis derivados da Páscoa. Feriados estaduais e municipais ficam fora —
 * o site promete "segunda a sexta, das 9h às 18h (feriados à parte)" com o
 * calendário nacional.
 */

/** Datas fixas: [mês, dia]. 20/11 (Consciência Negra) é nacional desde a Lei 14.759/2023. */
const FIXED_HOLIDAYS: ReadonlyArray<readonly [number, number]> = [
  [1, 1], // Confraternização Universal
  [4, 21], // Tiradentes
  [5, 1], // Dia do Trabalho
  [9, 7], // Independência
  [10, 12], // Nossa Senhora Aparecida
  [11, 2], // Finados
  [11, 15], // Proclamação da República
  [11, 20], // Consciência Negra
  [12, 25], // Natal
];

/** Meeus/Jones/Butcher: domingo de Páscoa no calendário gregoriano. */
function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function shift(date: Date, days: number): string {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return isoDay(copy);
}

const cache = new Map<number, ReadonlySet<string>>();

/** Chaves `YYYY-MM-DD` dos feriados nacionais do ano, incluindo os móveis. */
export function nationalHolidays(year: number): ReadonlySet<string> {
  const cached = cache.get(year);
  if (cached) return cached;
  const easter = easterSunday(year);
  const keys = new Set<string>(FIXED_HOLIDAYS.map(([month, day]) => (
    `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  )));
  keys.add(isoDay(easter)); // Páscoa
  keys.add(shift(easter, -48)); // Carnaval, segunda
  keys.add(shift(easter, -47)); // Carnaval, terça
  keys.add(shift(easter, -2)); // Sexta-feira Santa
  keys.add(shift(easter, 60)); // Corpus Christi
  cache.set(year, keys);
  return keys;
}

/** `true` quando a chave `YYYY-MM-DD` é feriado nacional. */
export function isNationalHoliday(dateKey: string): boolean {
  const year = Number(dateKey.slice(0, 4));
  if (!Number.isInteger(year) || dateKey.length !== 10) return false;
  return nationalHolidays(year).has(dateKey);
}