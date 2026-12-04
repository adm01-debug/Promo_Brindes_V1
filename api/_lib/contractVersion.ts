import { ApiError } from './apiError.js';
import { logServerInfo } from './observability.js';

/**
 * Versão do contrato de entrada (E-036/E-037). Política em docs/CONTRATOS_API.md.
 * Sem cabeçalho = v1 (comportamento histórico). Valor desconhecido = 400.
 */
export type ContractVersion = 'v1' | 'v2';

export const CONTRACT_VERSION_HEADER = 'x-contract-version';

/**
 * E-044: cabeçalhos de descontinuação da v1. A v1 continua funcionando — isto só
 * avisa o cliente (RFC 9745 `Deprecation`, RFC 8594 `Sunset`) que há sucessora.
 * `Sunset` só sai quando há data de desligamento acordada (`CONTRACT_V1_SUNSET`,
 * ISO 8601); sem a variável, nenhum desligamento está prometido e o cabeçalho
 * não é inventado. Lido a cada requisição porque o ambiente pode mudar em teste.
 */
export function contractVersionHeaders(version: ContractVersion): Record<string, string> {
  // v2 é a versão corrente: nenhum aviso de descontinuação.
  if (version !== 'v1') return {};
  const sunset = (process.env.CONTRACT_V1_SUNSET ?? '').trim();
  return sunset ? { Deprecation: 'true', Sunset: sunset } : { Deprecation: 'true' };
}

/**
 * Contador de uso por versão. O log `site_contract_version_used` é a única
 * medida de quanto tráfego ainda depende da v1 (Vercel → Logs). Registra só a
 * versão e o endpoint — nunca payload, origem ou identificador de contato.
 */
export function resolveContractVersion(headers: Record<string, string | string[] | undefined>, endpoint: string): ContractVersion {
  const raw = headers[CONTRACT_VERSION_HEADER] ?? headers['X-Contract-Version'];
  const value = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase() || '';
  if (!value || value === 'v1' || value === '1') {
    logServerInfo('site_contract_version_used', { version: 'v1', endpoint });
    return 'v1';
  }
  if (value === 'v2' || value === '2') {
    logServerInfo('site_contract_version_used', { version: 'v2', endpoint });
    return 'v2';
  }
  throw new ApiError('Versão de contrato não suportada. Use v1 ou v2.', 400, 'unsupported_contract_version');
}
