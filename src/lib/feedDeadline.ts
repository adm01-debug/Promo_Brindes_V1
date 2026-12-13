import type { DatedOccasion } from './commemorativeDates';
import { nextOccasion, saoPauloToday } from './commemorativeDates';

/** Z-056/Q03: o item de prazo só aparece quando a data está perto o bastante. */
export const DEADLINE_HORIZON_DAYS = 60;
const DAY_MS = 86_400_000;

export interface FeedDeadline {
  occasionName: string;
  /** dia/mês da data comemorativa */
  occasionDay: string;
  /** dia/mês da data-limite sugerida para pedir */
  deadlineDay: string;
  /** a janela editorial já passou, mas a data ainda não: o texto muda de tom */
  late: boolean;
  href: string;
}

export function formatDay(date: Date): string {
  return `${String(date.getUTCDate()).padStart(2, '0')}/${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

/**
 * Z-056/Q03: "para chegar até <data>, peça até <data limite>". Devolve `null`
 * quando a próxima data ainda está longe (mais de `DEADLINE_HORIZON_DAYS`) ou
 * já passou — o item some sozinho, sem guardar estado.
 */
export function feedDeadline(now = new Date(), occasion: DatedOccasion = nextOccasion(now)): FeedDeadline | null {
  const today = saoPauloToday(now);
  if (occasion.date < today) return null;
  const daysUntil = Math.round((occasion.date.getTime() - today.getTime()) / DAY_MS);
  if (daysUntil > DEADLINE_HORIZON_DAYS) return null;
  const deadline = new Date(occasion.date);
  deadline.setUTCDate(deadline.getUTCDate() - occasion.leadWeeks[1] * 7);
  return {
    occasionName: occasion.name,
    occasionDay: formatDay(occasion.date),
    deadlineDay: formatDay(deadline),
    late: deadline < today,
    href: `/datas-comemorativas?q=${encodeURIComponent(occasion.name)}`,
  };
}