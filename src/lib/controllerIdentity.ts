/**
 * Identidade do controlador de dados do site, em um único lugar.
 * A razão social, o nome fantasia e o número de inscrição fiscal entram pelas
 * variáveis VITE_SITE_CONTROLLER_*, preenchidas no ambiente do deploy: dado
 * cadastral da empresa não fica versionado no código. Sem a variável, a página
 * de privacidade não inventa dado nenhum — mostra o nome do site e a pendência.
 */
import { CONTACT_EMAIL } from './contactEmail';

const siteName = 'Promo Brindes';

function readEnv(name: string): string {
  const raw = (import.meta.env as Record<string, unknown>)[name];
  return typeof raw === 'string' ? raw.trim() : '';
}

export const DATA_CONTROLLER_NAME = readEnv('VITE_SITE_CONTROLLER_NAME') || siteName;
export const DATA_CONTROLLER_LEGAL_NAME = readEnv('VITE_SITE_CONTROLLER_LEGAL_NAME');
export const DATA_CONTROLLER_TAX_ID = readEnv('VITE_SITE_CONTROLLER_TAX_ID');
export const DATA_CONTROLLER_ADDRESS = readEnv('VITE_SITE_CONTROLLER_ADDRESS');

export const PRIVACY_CONTACT_EMAIL = CONTACT_EMAIL;

export const DPO_NAME = readEnv('VITE_SITE_DPO_NAME');
export const DPO_EMAIL = readEnv('VITE_SITE_DPO_EMAIL') || PRIVACY_CONTACT_EMAIL;

/**
 * O que o encerramento da conta de fato faz. O site apaga o que guarda; o aviso de pedido que o
 * comercial já recebeu por e-mail não volta, e a frase diz isso em vez de prometer apagamento total.
 */
export const ACCOUNT_CLOSED_MESSAGE = `Seus dados foram apagados deste site e esta conta foi encerrada. As mensagens que nossa equipe comercial já recebeu não são apagadas por aqui: para tratar delas, escreva para ${DPO_EMAIL}.`;

export const DATA_PROTECTION_AUTHORITY = 'Autoridade Nacional de Proteção de Dados (ANPD)';

/** Descreve o controlador no texto corrido: razão social e inscrição fiscal quando configuradas. */
export function describeDataController(): string {
  const parts: string[] = [];
  if (DATA_CONTROLLER_LEGAL_NAME && DATA_CONTROLLER_LEGAL_NAME !== DATA_CONTROLLER_NAME) {
    parts.push(`${DATA_CONTROLLER_LEGAL_NAME} (${DATA_CONTROLLER_NAME})`);
  } else {
    parts.push(DATA_CONTROLLER_NAME);
  }
  if (DATA_CONTROLLER_TAX_ID) parts.push(`inscrição fiscal ${DATA_CONTROLLER_TAX_ID}`);
  if (DATA_CONTROLLER_ADDRESS) parts.push(DATA_CONTROLLER_ADDRESS);
  return parts.join(', ');
}

/** Nome pelo qual o encarregado é apresentado; cai no e-mail quando não há pessoa nomeada. */
export function describeDataProtectionOfficer(): string {
  return DPO_NAME ? DPO_NAME : 'Encarregado de dados';
}

/** Quais campos cadastrais já foram configurados no ambiente do deploy. */
export function isControllerIdentityComplete(): { legalName: boolean; taxId: boolean; dpoName: boolean } {
  return {
    legalName: Boolean(DATA_CONTROLLER_LEGAL_NAME),
    taxId: Boolean(DATA_CONTROLLER_TAX_ID),
    dpoName: Boolean(DPO_NAME),
  };
}
