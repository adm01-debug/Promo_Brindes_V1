import { ApiError } from './apiError.js';

/**
 * Versão do contrato de entrada (E-036/E-037). Política em docs/CONTRATOS_API.md.
 * Sem cabeçalho = v1 (comportamento histórico). Valor desconhecido = 400.
 */
export type ContractVersion = 'v1' | 'v2';

export const CONTRACT_VERSION_HEADER = 'x-contract-version';

/**
 * D26 (docs/decisoes/2026-12-01-decisoes-delegadas.md): cabeçalhos fixos de
 * descontinuação da v1. A v1 continua funcionando — isto só avisa quem ainda a
 * usa que há sucessora e uma data de desligamento acordada.
 * `@1796083200` (RFC 9745) = 2026-12-01T00:00:00Z, data desta decisão.
 * `Sunset` (RFC 8594) só muda em PR própria depois de 01/03/2027, conforme as
 * 4 amostragens semanais de log previstas na decisão (+90 dias se ainda houver
 * v1 de origem permitida).
 */
const V1_DEPRECATION = '@1796083200';
const V1_SUNSET = 'Mon, 01 Mar 2027 00:00:00 GMT';

export function contractVersionHeaders(version: ContractVersion): Record<string, string> {
  // v2 é a versão corrente: nenhum aviso de descontinuação.
  if (version !== 'v1') return {};
  return { Deprecation: V1_DEPRECATION, Sunset: V1_SUNSET };
}

/**
 * Resolve a versão pedida pelo cliente. Não registra uso: o contador
 * `site_contract_version_used` só deve contar requisição de origem permitida
 * (D26), então quem chama registra isso depois de checar a origem.
 */
export function resolveContractVersion(headers: Record<string, string | string[] | undefined>): ContractVersion {
  const raw = headers[CONTRACT_VERSION_HEADER] ?? headers['X-Contract-Version'];
  const value = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase() || '';
  if (!value || value === 'v1' || value === '1') return 'v1';
  if (value === 'v2' || value === '2') return 'v2';
  throw new ApiError('Versão de contrato não suportada. Use v1 ou v2.', 400, 'unsupported_contract_version');
}
