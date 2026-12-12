/**
 * E-mail de contato comercial num unico lugar (D12/PF-126).
 *
 * Antes o endereco estava repetido em Layout, ContactPage, PrivacyPage, no
 * JSON-LD do index.html e como valor padrao dos construtores de link de
 * orcamento e contato. `VITE_CONTACT_EMAIL` continua sendo a fonte; sem a
 * variavel, o endereco publicado hoje no site e o padrao.
 */
function readContactEmailVar(): string {
  const raw = (import.meta.env as Record<string, unknown>)?.VITE_CONTACT_EMAIL;
  return typeof raw === 'string' ? raw.trim() : '';
}

export const CONTACT_EMAIL = readContactEmailVar() || 'adm01@promobrindes.com.br';

/** Link `mailto:` do e-mail comercial. */
export function contactEmailHref(): string {
  return `mailto:${CONTACT_EMAIL}`;
}
