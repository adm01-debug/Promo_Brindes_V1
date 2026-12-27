import { businessHoursElapsed, FIRST_REPLY_SLA_BUSINESS_HOURS } from '../../shared/businessHours';
import type { SiteQuoteStatus } from './commercialBackofficeContract';

/**
 * Primeira resposta a um pedido novo (D4 respondida em 02/12/2026, ZD-11):
 * 4 horas úteis. O alerta no back-office aparece em 3 horas úteis.
 */
export { FIRST_REPLY_SLA_BUSINESS_HOURS };
export const FIRST_REPLY_WARNING_BUSINESS_HOURS = 3;

export type QueueWaitTone = 'ok' | 'warning' | 'late';

export interface QueueWaitState {
  businessHours: number;
  tone: QueueWaitTone;
  label: string;
}

/** O prazo de primeira resposta vale até alguém assumir o pedido. */
const PENDING_STATUSES: readonly SiteQuoteStatus[] = ['new', 'triaged'];

function hoursLabel(hours: number): string {
  if (hours < 1) return 'menos de 1 h útil';
  const whole = Math.floor(hours);
  return `${whole} h ${whole === 1 ? 'útil' : 'úteis'}`;
}

/**
 * Idade do pedido em horas úteis e o tom do aviso. Devolve `null` fora dos
 * estágios que esperam primeira resposta ("new" e "triaged"), quando a data é
 * inválida ou quando o prazo já foi cumprido.
 */
export function queueWaitState(
  createdAt: string | null | undefined,
  status: SiteQuoteStatus,
  now: number = Date.now(),
): QueueWaitState | null {
  if (!PENDING_STATUSES.includes(status) || !createdAt) return null;
  const created = Date.parse(createdAt);
  if (Number.isNaN(created)) return null;
  const businessHours = businessHoursElapsed(created, now);
  const tone: QueueWaitTone = businessHours >= FIRST_REPLY_SLA_BUSINESS_HOURS
    ? 'late'
    : businessHours >= FIRST_REPLY_WARNING_BUSINESS_HOURS ? 'warning' : 'ok';
  return {
    businessHours,
    tone,
    label: `Aguardando há ${hoursLabel(businessHours)} · prazo de ${FIRST_REPLY_SLA_BUSINESS_HOURS} h úteis`,
  };
}