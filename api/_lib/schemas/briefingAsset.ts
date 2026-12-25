import { z } from 'zod';
import type { FieldIssue } from '../apiError.js';
import { fieldsFromZodError } from './zodFields.js';

/**
 * E-009: corpo do pedido de ativo de briefing — `{ assetId: uuid }`, exatamente
 * o que a tela envia (`src/lib/briefingAssets.ts`) e o que o handler lê.
 * Tipo e tamanho do arquivo são outra camada (`api/_lib/fileSignatures.ts`);
 * o limite de corpo HTTP é decidido antes, em `declaresOversizedBody`.
 */
export const briefingAssetRequestSchema = z.looseObject({
  assetId: z.uuid(),
});

export type BriefingAssetRequest = z.infer<typeof briefingAssetRequestSchema>;

export type BriefingAssetRequestFailure = {
  status: 415 | 413 | 422;
  error: string;
  message: string;
  /** E-004: erro de campo vai com `fields[]`; 415 e 413 são de forma e não têm. */
  fields?: FieldIssue[];
};

/**
 * Traduz o corpo bruto no mesmo trio de falhas (415/413/422) que o handler já
 * devolvia, agora vindas do schema em vez de checagens soltas.
 */
export function parseBriefingAssetRequest(
  body: unknown,
  rawBody: string | undefined,
  maxBodyBytes: number,
): { assetId: string } | BriefingAssetRequestFailure {
  if (rawBody && Buffer.byteLength(rawBody) > maxBodyBytes) {
    return { status: 413, error: 'payload_too_large', message: 'A solicitação ultrapassa o limite permitido.' };
  }
  const parsed = briefingAssetRequestSchema.safeParse(body);
  if (!parsed.success) {
    // Antes, `parsed.error.issues` era descartado e a resposta saía sem `fields[]`.
    // O código segue `invalid_briefing_asset`: é ele que `src/lib/visitorErrors.ts`
    // traduz na frase da tela (um `validation_failed` genérico deixaria o
    // visitante sem mensagem). O que se unifica é a forma `{error, message, fields[]}`.
    return {
      status: 422,
      error: 'invalid_briefing_asset',
      message: 'Arquivo inválido.',
      fields: fieldsFromZodError(parsed.error, body, 'assetId'),
    };
  }
  return { assetId: parsed.data.assetId };
}
