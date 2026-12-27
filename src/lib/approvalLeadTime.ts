/**
 * Z-211 / ZD-11: o prazo da aprovação nunca é um número genérico. Ele sai do
 * prazo publicado de cada item (lead_time_days) e cobre o item mais lento; sem
 * prazo publicado na seleção, a página cala em vez de inventar data.
 */
import { addProductionDays } from './leadTime';
import { businessDay } from './quoteBriefing';

/** O produto hidratado (`QuoteItem`) ja carrega o prazo publicado. */
export interface ApprovalLeadItem {
  leadTimeDays?: number | null;
}

export interface ApprovalLeadTime {
  diasUteis: number;
  prazoLabel: string;
  /** Quantos itens da seleção publicam prazo. */
  itensComPrazo: number;
  itens: number;
  /** true quando a data pretendida cai antes do prazo publicado. */
  apertado: boolean;
}

export function approvalLeadTime(
  items: readonly ApprovalLeadItem[],
  deadline?: string,
  today = businessDay(),
): ApprovalLeadTime | null {
  if (!items.length) return null;
  const publicados = items
    .map((item) => item.leadTimeDays)
    .filter((days): days is number => typeof days === 'number' && Number.isFinite(days) && days >= 1);
  if (!publicados.length) return null;
  const diasUteis = Math.max(...publicados.map((days) => Math.trunc(days)));
  const chegada = addProductionDays(today, diasUteis);
  const apertado = /^\d{4}-\d{2}-\d{2}$/.test(deadline ?? '') && (deadline as string) < chegada;
  return {
    diasUteis,
    prazoLabel: new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'UTC' })
      .format(new Date(`${chegada}T12:00:00.000Z`)),
    itensComPrazo: publicados.length,
    itens: items.length,
    apertado,
  };
}

/** Frase de tela: prazo honesto, com a ressalva de quando só parte da seleção publica prazo. */
export function approvalLeadTimeSentence(lead: ApprovalLeadTime | null): string {
  if (!lead) return '';
  if (lead.apertado) {
    return `O prazo publicado desta seleção é de ${lead.diasUteis === 1 ? '1 dia útil' : `${lead.diasUteis} dias úteis`}; a data pretendida fica antes do prazo, então o time confirma a viabilidade ao responder.`;
  }
  return `Pedindo hoje, a produção publicada desta seleção chega por volta de ${lead.prazoLabel}.`;
}
