/**
 * E-mail de contato comercial num unico lugar (D12/PF-126).
 *
 * Antes o endereco estava repetido em Layout, ContactPage, PrivacyPage, no
 * JSON-LD do index.html e como valor padrao dos construtores de link de
 * orcamento e contato. `VITE_CONTACT_EMAIL` continua sendo a fonte; sem a
 * variavel, o endereco publicado hoje no site e o padrao.
 */
import { publicSiteOrigin } from './siteOrigin';

function readContactEmailVar(): string {
  const raw = (import.meta.env as Record<string, unknown>)?.VITE_CONTACT_EMAIL;
  return typeof raw === 'string' ? raw.trim() : '';
}

export const CONTACT_EMAIL = readContactEmailVar() || 'adm01@promobrindes.com.br';

/** Link `mailto:` do e-mail comercial. */
export function contactEmailHref(): string {
  return `mailto:${CONTACT_EMAIL}`;
}

/**
 * Z-194/T07: quem recebe uma revista pública e vê uma marca que não é de quem
 * compartilhou precisa de um canal direto. O e-mail já vai com o link da revista
 * (o token identifica a seleção que o time revoga), sem pedir nada de volta.
 */
export function misuseReportHref(token: string, origin = publicSiteOrigin()): string {
  const subject = 'Uso indevido de marca em uma revista compartilhada';
  const body = [
    'Vi uma marca em uma revista pública da Promo e quero denunciar o uso.',
    '',
    `Revista: ${origin}/revista/${token}`,
    '',
    'Conte o que está errado e, se puder, responda a este e-mail com um print.',
  ].join('\n');
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
