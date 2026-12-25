/**
 * Z-213: "Aprovo" e "pedir ajuste" nao gravam nada (D17/ZD-08) — a pessoa abre o
 * WhatsApp com a mensagem pronta e decide para quem mandar. Sem WhatsApp, a mesma
 * mensagem vai para a area de transferencia (G23).
 */
import { buildWhatsAppHref } from './whatsappContact';

export type ApprovalMarkAction = 'aprovo' | 'ajuste';

const MESSAGE_MAX = 600;

export interface ApprovalMarkInput {
  /** Nome da campanha, nunca nome de pessoa. */
  campaignName: string;
  items: ReadonlyArray<{ name: string; quantity: number }>;
  /** Link de volta para a pagina de aprovacao. */
  link?: string | null;
  /** O que precisa mudar; so entra no pedido de ajuste. */
  adjustment?: string | null;
}

function pieces(total: number): string {
  return total === 1 ? '1 peça' : `${total.toLocaleString('pt-BR')} peças`;
}

/** Mensagem da aprovacao: campanha, itens (com limite) e link de volta. */
export function approvalMarkMessage(action: ApprovalMarkAction, input: ApprovalMarkInput): string {
  const name = input.campaignName.trim() || 'a campanha';
  const names = input.items.slice(0, 6).map((item) => item.name.trim()).filter(Boolean);
  const total = input.items.reduce((sum, item) => sum + (Number.isFinite(item.quantity) ? item.quantity : 0), 0);
  const list = names.length
    ? `${names.join(', ')}${input.items.length > names.length ? ` e mais ${input.items.length - names.length}` : ''} (${pieces(total)})`
    : pieces(total);
  const head = action === 'aprovo'
    ? `Aprovei a campanha ${name} — itens: ${list}.`
    : `Quero ajustar a campanha ${name} — itens: ${list}.`;
  const ask = action === 'ajuste' && input.adjustment?.trim()
    ? ` O que precisa mudar: ${input.adjustment.trim()}.`
    : '';
  const back = input.link?.trim() ? ` A campanha: ${input.link.trim()}.` : '';
  return `${head}${ask}${back}`.replace(/\s+/g, ' ').trim().slice(0, MESSAGE_MAX);
}

/** Sem numero: o WhatsApp abre o seletor de contato e a pessoa escolhe. */
export function approvalWhatsAppHref(message: string): string {
  return buildWhatsAppHref(message, '');
}
