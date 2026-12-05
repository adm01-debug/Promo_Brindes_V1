import type { ApiResponse } from './leadHandler.js';
import { contractVersionHeaders, type ContractVersion } from './contractVersion.js';

/**
 * Envelope único de erro da API (bloco 1 do plano de 190 etapas, E-002/E-038/E-039).
 *
 * - v1 e v2 respondem 422 `validation_failed` com `fields[]` para erro de campo (E-004).
 * - Corpo ausente, JSON inválido, tipo raiz errado (`shape`) e `content-type` incompatível
 *   seguem 400/415 nas duas versões.
 * - O corpo de erro não muda entre versões: a diferença da v1 é anunciada só nos
 *   cabeçalhos de descontinuação (E-044). Clientes v1 antigos ignoram `fields`.
 */
export type FieldIssueCode =
  | 'required'
  | 'invalid_type'
  | 'invalid_format'
  | 'invalid_value'
  | 'out_of_range'
  | 'below_minimum'
  | 'duplicate'
  | 'empty'
  | 'consent_required';

export interface FieldIssue {
  field: string;
  code: FieldIssueCode;
  message: string;
}

export interface ApiErrorBody {
  error: string;
  message: string;
  fields?: FieldIssue[];
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status = 400,
    readonly code = 'invalid_request',
    readonly fields: FieldIssue[] = [],
    /** Erro de forma do corpo (JSON, tipo raiz): 400 também na v2. */
    readonly shape = false,
  ) {
    super(message);
  }
}

/**
 * E-004: 400 só para forma (JSON inválido, raiz errada) e `content-type`;
 * erro de campo em qualquer versão é 422 `validation_failed` com `fields[]`.
 */
export function toErrorPayload(error: ApiError, _version: ContractVersion): { status: number; body: ApiErrorBody } {
  if (error.shape || !error.fields.length) {
    return { status: error.status, body: { error: error.code, message: error.message } };
  }
  return { status: 422, body: { error: 'validation_failed', message: error.message, fields: error.fields } };
}

/** Resposta de erro no estilo Node da Vercel (POST públicos de `/api`). */
export function sendApiError(response: ApiResponse, error: ApiError, version: ContractVersion): void {
  const { status, body } = toErrorPayload(error, version);
  response.setHeader('Cache-Control', 'no-store');
  for (const [name, value] of Object.entries(contractVersionHeaders(version))) response.setHeader(name, value);
  response.status(status).json(body);
}

/** Variante para handlers no estilo Web API (webhooks). */
export function sendApiErrorResponse(error: ApiError, version: ContractVersion, headers: Record<string, string> = {}): Response {
  const { status, body } = toErrorPayload(error, version);
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...contractVersionHeaders(version), ...headers },
  });
}
