/**
 * Z-029 · Padrão de função Vercel com validação Zod, timeout e degradação
 *
 * `validatedHandler(schema, fn)` encapsula:
 *  - Parse do corpo JSON com Zod (422 em caso de falha)
 *  - Timeout de 20 s via AbortController (503 se a fn demorar mais)
 *  - Envelope de erro via ApiError / sendApiError
 *  - CORS básico (pré-vôo OPTIONS + cabeçalho de versão)
 */

import { z } from 'zod';
import type { ApiRequest, ApiResponse } from './apiTypes.js';
import { ApiError, sendApiError } from './apiError.js';
import { fieldsFromZodError } from './schemas/zodFields.js';
import { logServerError } from './observability.js';
import type { ContractVersion } from './contractVersion.js';

export const API_TIMEOUT_MS = 20_000;

export type ValidatedContext<T> = {
  body: T;
  req: ApiRequest;
  res: ApiResponse;
  signal: AbortSignal;
};

/**
 * Cria um handler de rota Vercel que valida o corpo com `schema`.
 *
 * @param schema  Schema Zod do corpo da requisição (POST ou PATCH).
 * @param version Versão do contrato de API (para cabeçalhos).
 * @param fn      Handler assíncrono que recebe `body` já tipado.
 */
export function validatedHandler<S extends z.ZodTypeAny>(
  schema: S,
  version: ContractVersion,
  fn: (ctx: ValidatedContext<z.infer<S>>) => Promise<void>,
) {
  return async (req: ApiRequest, res: ApiResponse): Promise<void> => {
    // Pré-vôo CORS — setHeader retorna void; não encadear com .status()
    if (req.method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-contract-version');
      // @ts-expect-error — Vercel VercelResponse.end() não está em ApiResponse
      res.status(204).end();
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

    try {
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        // `fieldsFromZodError` dá o código real de cada campo (required,
        // invalid_type, out_of_range...); antes todos saíam como `invalid_value`,
        // perdendo a distinção que o enum `FieldIssueCode` existe para fazer.
        throw new ApiError('Dados inválidos na requisição.', 422, 'validation_failed', fieldsFromZodError(parsed.error, req.body));
      }

      await fn({ body: parsed.data, req, res, signal: controller.signal });
    } catch (err) {
      if (err instanceof ApiError) {
        sendApiError(res, err, version);
        return;
      }
      if (err instanceof Error && err.name === 'AbortError') {
        sendApiError(res, new ApiError('Serviço indisponível no momento; tente em breve.', 503, 'timeout'), version);
        return;
      }
      // Erro inesperado — não vazar stack em produção
      logServerError('validated_handler_unhandled_error', { errorClass: err instanceof Error ? err.name : 'UnknownError' });
      sendApiError(res, new ApiError('Erro interno.', 500, 'internal_error'), version);
    } finally {
      clearTimeout(timer);
    }
  };
}