import { isNationalHoliday } from '../../shared/holidays';
import { addBusinessDays, businessDay, localizedDate } from './quoteBriefing';

/** Dias úteis de produção: além do fim de semana, feriado nacional não conta. */
export function addProductionDays(dateKey: string, days: number): string {
  let cursor = dateKey;
  for (let remaining = Math.max(0, Math.trunc(days)); remaining > 0;) {
    cursor = addBusinessDays(cursor, 1);
    if (!isNationalHoliday(cursor)) remaining -= 1;
  }
  return cursor;
}

export interface LeadTimePromise {
  /** Pedindo hoje, o time confirma a produção até aqui. */
  pedirAte: string;
  /** Data em que a produção fica pronta, em dias úteis. */
  chegaAte: string;
  diasUteis: number;
  texto: string;
}

/**
 * Z-159: prazo dito como data, com a fonte ao lado. Sem `leadTimeDays` no
 * catálogo não existe promessa: inventar prazo seria pior que omitir.
 * Nunca contagem regressiva, nunca pressão de escassez.
 */
export function leadTimePromise(leadTimeDays: number | null | undefined, today = businessDay()): LeadTimePromise | null {
  if (typeof leadTimeDays !== 'number' || !Number.isFinite(leadTimeDays) || leadTimeDays < 1) return null;
  const diasUteis = Math.max(1, Math.trunc(leadTimeDays));
  const chegaAte = addProductionDays(today, diasUteis);
  const prazo = diasUteis === 1 ? '1 dia útil' : `${diasUteis} dias úteis`;
  return {
    pedirAte: today,
    chegaAte,
    diasUteis,
    texto: `Pedindo até ${localizedDate(today)}, a produção fica pronta em ${prazo} — por volta de ${localizedDate(chegaAte)}.`,
  };
}

export const LEAD_TIME_SOURCE = 'Prazo de produção publicado no catálogo deste item.';

/** Prazo impossível: informa e deixa pedir (P02). */
export const LEAD_TIME_IMPOSSIBLE = 'Se a sua data for antes disso, envie mesmo assim: o time confirma o que dá para fazer e sugere alternativa.';
