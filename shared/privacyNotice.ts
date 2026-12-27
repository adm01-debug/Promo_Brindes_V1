/**
 * Versão vigente do aviso de privacidade aceita no envio de orçamento e
 * contato (E-170). Front e funções importam daqui: trocar a versão é uma edição
 * só, e o tipo literal derivado impede um lado de enviar o que o outro recusa.
 */
export const PRIVACY_NOTICE_VERSION = '2026-12-28';
export type PrivacyNoticeVersion = typeof PRIVACY_NOTICE_VERSION;

/**
 * D8: cada versão anterior continua aceita por até 30 dias após o merge que a
 * substituiu, para não recusar o pedido de quem já tinha a página antiga aberta.
 * Duas trocas próximas convivem: a data-limite é de cada versão, a mesma que
 * `site_private.privacy_notice_versions` guarda do lado do banco.
 */
export const PREVIOUS_PRIVACY_NOTICE_VERSIONS = {
  '2026-12-27': '2027-01-29T00:00:00.000Z',
  '2026-12-12': '2027-01-28T00:00:00.000Z',
  '2026-12-09': '2027-01-11T00:00:00.000Z',
} as const;
export type PreviousPrivacyNoticeVersion = keyof typeof PREVIOUS_PRIVACY_NOTICE_VERSIONS;
export type AcceptedPrivacyNoticeVersion = PrivacyNoticeVersion | PreviousPrivacyNoticeVersion;

/** `true` para a versão vigente e para a anterior que ainda está dentro da data-limite. */
export function acceptsPrivacyNoticeVersion(version: unknown, now = Date.now()): version is AcceptedPrivacyNoticeVersion {
  if (version === PRIVACY_NOTICE_VERSION) return true;
  return typeof version === 'string' && Object.hasOwn(PREVIOUS_PRIVACY_NOTICE_VERSIONS, version)
    && now < Date.parse(PREVIOUS_PRIVACY_NOTICE_VERSIONS[version as PreviousPrivacyNoticeVersion]);
}
