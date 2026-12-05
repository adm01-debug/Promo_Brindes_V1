// E-166: a validação de contato estava copiada entre o front e as funções, e as
// cópias já divergiam (o front exigia telefone sempre; a função aceitava vazio).
// A regra fica aqui, compartilhada pelas duas camadas.
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_MIN_DIGITS = 10;
export const PHONE_MAX_CHARS = 24;

export function emailIsValid(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

/** Telefone só com os dígitos, para comparar e contar. */
export function phoneDigits(value: string): string {
  return value.replace(/\D/g, '');
}

/** O telefone é opcional em si; quem exige é o canal de resposta escolhido. */
export function phoneIsValid(value: string): boolean {
  const digits = phoneDigits(value);
  return digits.length >= PHONE_MIN_DIGITS;
}

/** Cadência de exibição do telefone: (87) 99999-9999, parando em 11 dígitos. */
export function formatPhone(value: string): string {
  const digits = phoneDigits(value).slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}
