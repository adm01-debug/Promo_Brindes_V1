import type { ServerFieldIssue } from './http';

/**
 * E-034/E-035: converte `fields[]` do contrato v2 nos erros por campo do formulário.
 * Só campos de `contact.*` que o formulário conhece viram erro de campo; os demais
 * continuam na mensagem geral do bloco de erro.
 */
export function contactFieldErrors<Key extends string>(fields: ServerFieldIssue[], knownFields: readonly Key[]): Partial<Record<Key, string>> {
  const errors: Partial<Record<Key, string>> = {};
  for (const issue of fields) {
    const match = /^contact\.([a-zA-Z]+)$/.exec(issue.field);
    const key = match?.[1] as Key | undefined;
    if (key && knownFields.includes(key) && !errors[key]) errors[key] = issue.message;
  }
  return errors;
}
