/**
 * Versão vigente do aviso de privacidade aceita no envio de orçamento e
 * contato (E-170). Front e funções importam daqui: trocar a versão é uma edição
 * só, e o tipo literal derivado impede um lado de enviar o que o outro recusa.
 */
export const PRIVACY_NOTICE_VERSION = '2026-12-09';
export type PrivacyNoticeVersion = typeof PRIVACY_NOTICE_VERSION;

/**
 * D8: a versão anterior continua aceita pelas RPCs por até 30 dias após o
 * merge que trocou `PRIVACY_NOTICE_VERSION`, para não recusar quem já tinha a
 * página antiga aberta. `site_private.privacy_notice_versions` guarda a mesma
 * data-limite do lado do banco (migration 20261209180000).
 */
export const PREVIOUS_PRIVACY_NOTICE_VERSION = '2026-09-08';
export const PREVIOUS_PRIVACY_NOTICE_VERSION_ACCEPTED_UNTIL = '2027-01-08T00:00:00.000Z';
export type AcceptedPrivacyNoticeVersion = typeof PRIVACY_NOTICE_VERSION | typeof PREVIOUS_PRIVACY_NOTICE_VERSION;
