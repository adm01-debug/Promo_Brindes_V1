import { z } from 'zod';

/**
 * Corpo de `POST /api/approval-token` (Z-206). Mesmo desenho do gêmeo
 * `campaignToken.ts`: o handler assinava o `JSON.parse` cru e só
 * `approvalTokenPayload` (`shared/approvalToken.ts`) olhava a forma, descartando
 * em silêncio campo com tipo errado.
 *
 * O schema confere o tipo das chaves que o normalizador lê; limite de tamanho,
 * termo proibido e corte de lista seguem em `approvalTokenPayload`, usado também
 * por quem lê o link. `v` aceita qualquer número finito: o normalizador é quem
 * prende em 1..999.
 */
export const approvalTokenRequestSchema = z.looseObject({
  /** Nome da campanha: único obrigatório, como em `approvalTokenPayload`. */
  n: z.string().trim().min(1),
  /** Rótulos da capa. */
  r: z.array(z.string()).optional(),
  /** Ideia da campanha. */
  s: z.string().optional(),
  /** SKUs do catálogo. */
  k: z.array(z.string()).optional(),
  /** Prazo em AAAA-MM-DD. */
  d: z.string().optional(),
  /** Motivos, um por SKU aceito. */
  e: z.array(z.string()).optional(),
  /** Primeiro nome de quem montou. */
  a: z.string().optional(),
  /** Versão local da campanha. */
  v: z.number().optional(),
});

export type ApprovalTokenRequest = z.infer<typeof approvalTokenRequestSchema>;
