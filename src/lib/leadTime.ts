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

export interface ShortDeadlineNotice {
  message: string;
  minimumDate: string;
  businessDays: number;
}

/**
 * Aviso de prazo curto: não bloqueia o pedido (a viabilidade é confirmada pelo time),
 * mas deixa claro que a data escolhida está abaixo do prazo de produção do item.
 *
 * UX63/ZD-11: o prazo vem do produto (lead_time_days), nunca de um número genérico.
 * Sem prazo publicado na seleção, não há aviso — inventar valor seria pior que calar.
 */
export function shortDeadlineNotice(
  dateKey: string | undefined,
  today = businessDay(),
  productionBusinessDays?: number | null,
): ShortDeadlineNotice | null {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  if (!productionBusinessDays || !Number.isFinite(productionBusinessDays) || productionBusinessDays < 1) return null;
  const minimumBusinessDays = Math.max(1, Math.trunc(productionBusinessDays));
  const minimumDate = addProductionDays(today, minimumBusinessDays);
  if (dateKey >= minimumDate) return null;
  const businessDays = minimumBusinessDays === 1 ? '1 dia útil' : `${minimumBusinessDays} dias úteis`;
  return {
    message: `Prazo curto: o prazo de produção desta seleção é de ${businessDays}, então o time confirma a viabilidade e pode sugerir alternativas. O envio da solicitação continua garantido.`,
    minimumDate,
    businessDays: minimumBusinessDays,
  };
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
