import { ApiError } from './apiError.js';

/**
 * Versão do contrato de entrada (E-036/E-037). Política em docs/CONTRATOS_API.md.
 * Sem cabeçalho = v1 (comportamento histórico). Valor desconhecido = 400.
 */
export type ContractVersion = 'v1' | 'v2';

export const CONTRACT_VERSION_HEADER = 'x-contract-version';

export function resolveContractVersion(headers: Record<string, string | string[] | undefined>): ContractVersion {
  const raw = headers[CONTRACT_VERSION_HEADER] ?? headers['X-Contract-Version'];
  const value = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase() || '';
  if (!value || value === 'v1' || value === '1') return 'v1';
  if (value === 'v2' || value === '2') return 'v2';
  throw new ApiError('Versão de contrato não suportada. Use v1 ou v2.', 400, 'unsupported_contract_version', [], true);
}
