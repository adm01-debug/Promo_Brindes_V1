import { z } from 'zod';

/**
 * E-010: corpo do pedido de proposta — `{ proposalId: uuid }`, exatamente o que
 * a tela envia (`src/pages/CustomerQuotePage.tsx`) e o que o handler valida.
 * O código `invalid_proposal` continua sendo o único erro de forma.
 */
export const customerProposalRequestSchema = z.looseObject({
  proposalId: z.uuid(),
});

export type CustomerProposalRequest = z.infer<typeof customerProposalRequestSchema>;

/** Devolve o `proposalId` normalizado ou `undefined` quando o corpo não é do contrato. */
export function proposalIdFromBody(body: unknown): string | undefined {
  const parsed = customerProposalRequestSchema.safeParse(body);
  return parsed.success ? parsed.data.proposalId : undefined;
}

/**
 * Nome do campo que deveria estar no lugar (ex.: `quoteId` em vez de
 * `proposalId`), para a resposta 422 dizer o que está errado em vez de "inválido".
 */
export function missingProposalField(body: unknown): string | undefined {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return undefined;
  return Object.keys(body).find((key) => key !== 'proposalId') ?? undefined;
}
