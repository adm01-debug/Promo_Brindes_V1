import { z } from 'zod';
import type { FieldIssue, FieldIssueCode } from '../apiError.js';

/**
 * E-004: schema do envelope de `POST /api/shared-selections`, o último endpoint
 * com corpo que validava só por `typeof` e respondia 422 sem `fields[]`.
 *
 * O schema cobre **apenas** o que o handler lê no topo do corpo. A validação
 * profunda de cada referência (id, variante, composição de kit, repetição)
 * continua em `api/_lib/sharedSelections.ts`, que já recusa com os mesmos
 * códigos e os mesmos status — este arquivo não os reimplementa nem os aperta.
 * Status é contrato: `token` e `managementToken` recusados seguem em **400**
 * (declarado em tests/api/contracts/validation-matrix.contract.test.ts:284).
 */

/** As ações aceitas, na ordem em que o handler as despacha. */
export const SHARED_SELECTION_ACTIONS = ['create', 'read', 'revoke', 'approval-response', 'approval-responses', 'link-request', 'present'] as const;

export type SharedSelectionAction = (typeof SHARED_SELECTION_ACTIONS)[number];

/** Mesmo teto de `MAX_SHARED_SELECTION_ITEMS` em api/_lib/sharedSelections.ts:10. */
const MAX_ITEMS = 50;

export const sharedSelectionActionSchema = z.looseObject({
  action: z.enum(SHARED_SELECTION_ACTIONS),
});

/**
 * Só a forma da lista: existe, é lista, tem de 1 a 50 posições. O conteúdo de
 * cada posição é de `normalizeSharedSelectionReferences`.
 */
export const sharedSelectionCreateSchema = z.looseObject({
  items: z.array(z.unknown()).min(1).max(MAX_ITEMS),
});

/**
 * Campo responsável por cada código de recusa que vem de
 * `api/_lib/sharedSelections.ts` e do próprio handler. Sem esta tabela o 422/400
 * sairia sem `fields[]`, que é justamente o que o formato único exige — e
 * derivar o campo da mensagem seria frágil (a mensagem muda, o código não).
 */
const FIELD_BY_ERROR: Readonly<Record<string, { field: string; code: FieldIssueCode }>> = {
  invalid_shared_selection_action: { field: 'action', code: 'invalid_value' },
  invalid_shared_selection_management_token: { field: 'managementToken', code: 'invalid_format' },
  invalid_present_payload: { field: 'items', code: 'invalid_value' },
  invalid_approval_action: { field: 'acao', code: 'invalid_value' },
};

/** `invalid_shared_selection` fala de `items` na criação e de `token` no resto. */
const FIELD_BY_ACTION: Readonly<Record<SharedSelectionAction, { field: string; code: FieldIssueCode }>> = {
  create: { field: 'items', code: 'invalid_value' },
  read: { field: 'token', code: 'invalid_format' },
  revoke: { field: 'token', code: 'invalid_format' },
  'approval-response': { field: 'token', code: 'invalid_format' },
  'approval-responses': { field: 'token', code: 'invalid_format' },
  'link-request': { field: 'links', code: 'invalid_value' },
  present: { field: 'items', code: 'invalid_value' },
};

/**
 * `fields[]` para uma recusa que não veio do Zod: o campo sai da tabela acima, a
 * mensagem é a que o visitante já recebia. Devolve `undefined` para erro que não
 * é de campo (origem, limite de corpo, indisponibilidade) — esses mantêm o
 * envelope de duas chaves, como nos demais endpoints.
 */
export function sharedSelectionFields(
  errorCode: string,
  message: string,
  action: SharedSelectionAction | null,
): FieldIssue[] | undefined {
  const direct = Object.hasOwn(FIELD_BY_ERROR, errorCode) ? FIELD_BY_ERROR[errorCode] : undefined;
  if (direct) return [{ ...direct, message }];
  if (errorCode !== 'invalid_shared_selection' || !action) {
    // Sem ação resolvida a recusa é de **forma** do corpo (JSON inválido, raiz
    // que não é objeto) ou de transporte (origem, content-type, limite). Essas
    // mantêm o envelope de duas chaves, como manda docs/CONTRATOS_API.md — só
    // erro de campo leva `fields[]`.
    return undefined;
  }
  return [{ ...FIELD_BY_ACTION[action], message }];
}
