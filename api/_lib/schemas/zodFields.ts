import type { z } from 'zod';
import type { FieldIssue, FieldIssueCode } from '../apiError.js';

/**
 * Tradução única de falha do Zod para o envelope 422 `validation_failed`
 * (`api/_lib/apiError.ts`). Antes, cada endpoint que usava Zod inventava a sua:
 * `kit-ai` devolvia 400 com só a primeira mensagem, `briefing-assets` descartava
 * `issues` inteiro e `validatedHandler` achatava os nove códigos de
 * `FieldIssueCode` em `invalid_value`. O fluxo de lead já distingue
 * `required`/`invalid_type`/`out_of_range` em `api/_lib/contracts.ts`; isto dá a
 * mesma distinção a quem valida por schema.
 */

/** Caminho no payload no mesmo formato do fluxo de lead: `items[0].quantity`. */
export function zodFieldPath(path: ReadonlyArray<PropertyKey>): string {
  return path.reduce<string>((acc, segment) => {
    if (typeof segment === 'number') return `${acc}[${segment}]`;
    const name = String(segment);
    return acc ? `${acc}.${name}` : name;
  }, '');
}

/** Valor que o cliente mandou naquele caminho — `undefined` quando a chave não veio. */
function valueAtPath(input: unknown, path: ReadonlyArray<PropertyKey>): unknown {
  let current: unknown = input;
  for (const segment of path) {
    if (current === null || typeof current !== 'object') return undefined;
    current = (current as Record<PropertyKey, unknown>)[segment];
  }
  return current;
}

function isEmptyValue(value: unknown): boolean {
  if (value === null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

/**
 * O Zod 4 descreve chave ausente e chave com tipo errado com o mesmo
 * `code: 'invalid_type'` e não repete o valor recebido no objeto do issue — só
 * no texto da mensagem, que é tradução e não contrato. Por isso o código vem do
 * valor real no payload, não do texto.
 */
function codeForIssue(issue: z.core.$ZodIssue, received: unknown): FieldIssueCode {
  // Chave que não veio e valor vazio são decididos pelo payload, antes do código
  // do issue: `''` recusado por formato é `empty`, não `invalid_format`.
  if (received === undefined) return 'required';
  if (isEmptyValue(received)) return 'empty';
  switch (issue.code) {
    case 'invalid_type':
      return 'invalid_type';
    case 'too_small':
      return (issue as { origin?: string }).origin === 'number' ? 'below_minimum' : 'out_of_range';
    case 'too_big':
    case 'not_multiple_of':
      return 'out_of_range';
    case 'invalid_format':
      return 'invalid_format';
    default:
      // invalid_value, invalid_union, invalid_key, invalid_element,
      // unrecognized_keys, custom
      return 'invalid_value';
  }
}

/**
 * Converte o erro do Zod na lista de campos do envelope. `fallbackField` nomeia
 * o campo quando o issue aponta para a raiz do corpo (união sem discriminador,
 * refine de objeto inteiro), para que `fields[]` nunca saia com `field` vazio.
 */
export function fieldsFromZodError(error: z.ZodError, input: unknown, fallbackField = 'body'): FieldIssue[] {
  const seen = new Set<string>();
  const fields: FieldIssue[] = [];
  for (const issue of error.issues) {
    const field = zodFieldPath(issue.path) || fallbackField;
    const key = `${field}:${issue.code}`;
    if (seen.has(key)) continue;
    seen.add(key);
    fields.push({ field, code: codeForIssue(issue, valueAtPath(input, issue.path)), message: issue.message });
  }
  return fields;
}
