import { z } from 'zod';

/**
 * Corpo de `POST /api/search-intent`. O único Zod do endpoint validava a
 * **resposta do modelo** (`searchIntentSchema`, api/search-intent.ts:47); o corpo
 * do visitante entrava por `typeof raw.query === 'string'` e `Array.isArray`
 * soltos. Este schema declara a forma aceita, sem mudar o comportamento: busca
 * que não valida continua devolvendo 200 com o plano do dicionário — nunca 422,
 * porque a busca por palavra tem de seguir funcionando.
 *
 * `knownGroups` fica como lista de itens desconhecidos de propósito: quem filtra
 * item a item (texto sim, resto não) é `normalizeGroup`, e esse corte já é o
 * comportamento de hoje. `.catch([])` reproduz o `Array.isArray` antigo: valor
 * que não é lista vira lista vazia em vez de recusar o pedido inteiro.
 */
export const searchIntentRequestSchema = z.looseObject({
  /** Texto digitado. Fora deste tipo, o handler cai no plano do dicionário. */
  query: z.string(),
  /** Dicionário que o cliente já resolveu, um grupo por termo conhecido. */
  knownGroups: z.array(z.unknown()).catch([]).optional(),
});

export type SearchIntentRequestBody = z.infer<typeof searchIntentRequestSchema>;
