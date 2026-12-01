/**
 * Versão vigente do aviso de privacidade aceita no envio de orçamento e
 * contato (E-170). Front e funções importam daqui: trocar a versão é uma edição
 * só, e o tipo literal derivado impede um lado de enviar o que o outro recusa.
 */
export const PRIVACY_NOTICE_VERSION = '2026-09-08';
export type PrivacyNoticeVersion = typeof PRIVACY_NOTICE_VERSION;
