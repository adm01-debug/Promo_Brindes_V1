import { logServerWarning } from './observability.js';

/**
 * Caixas internas que recebem avisos do site. O endereço vem da configuração; sem ela vale a
 * reserva, para nenhum pedido ficar sem aviso por esquecimento, e quem lê o alerta interno fica
 * sabendo que a reserva está em uso.
 */
const RESERVE_ADDRESS = 'adm01@promobrindes.com.br';
const NAMES = ['COMMERCIAL_TEAM_ALERT_EMAIL', 'OPERATIONS_ALERT_EMAIL'] as const;
export type InternalEmailName = (typeof NAMES)[number];

function configured(name: InternalEmailName): string {
  const value = process.env[name]?.trim() ?? '';
  return /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(value) ? value : '';
}

const reported = new Set<InternalEmailName>();

export function internalEmail(name: InternalEmailName): string {
  const address = configured(name);
  if (address) return address;
  if (!reported.has(name)) {
    reported.add(name);
    logServerWarning('internal_email_on_reserve_address', { name });
  }
  return RESERVE_ADDRESS;
}

/** Variáveis ausentes ou malformadas, para o alerta interno dizer que está na reserva. */
export function internalEmailsOnReserve(): InternalEmailName[] {
  return NAMES.filter((name) => !configured(name));
}
