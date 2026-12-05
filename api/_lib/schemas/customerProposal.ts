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
 * Campo que o cliente mandou no lugar de `proposalId` (ex.: `quoteId`). Só é
 * nomeado quando `proposalId` não veio: com o campo certo presente e inválido,
 * a resposta continua sendo a genérica "Proposta inválida".
 */
export function missingProposalField(body: unknown): string | undefined {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return undefined;
  const record = body as Record<string, unknown>;
  if ('proposalId' in record) return undefined;
  const [first] = Object.keys(record);
  return first;
}
