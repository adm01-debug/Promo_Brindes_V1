/**
 * Z-214: quem recebe o link de aprovação também pode virar quem pede preço.
 * A seleção já vista na página vira a seleção da pessoa; o destino é o mesmo
 * `/orcamento` (nome interno da rota não muda, G01).
 */
import { buildSelectionWhatsAppHref } from './whatsappContact';

export interface ApprovalRequestInput {
  campaignName: string;
  items: ReadonlyArray<{ name: string; quantity: number; sku?: string | null }>;
  link?: string | null;
  /** Versão do catálogo vista na aprovação; vai na conversa para o time conferir. */
  version?: number;
}

/** "Pedir preço" com o contexto da campanha para o WhatsApp da Promo. */
export function approvalRequestHref(input: ApprovalRequestInput): string {
  return buildSelectionWhatsAppHref({
    campaignName: input.campaignName || 'Campanha aprovada',
    briefing: input.version ? [`versão ${input.version} da campanha`] : [],
    items: input.items.map((item) => ({ name: item.name, quantity: item.quantity, sku: item.sku ?? null })),
    selectionUrl: input.link ?? null,
  });
}

/** Rótulo visível (G01); o nome interno e os eventos seguem "quote". */
export const APPROVAL_REQUEST_LABEL = 'Pedir preço';
export const APPROVAL_MERGE_LABEL = 'Juntar com a minha seleção';
