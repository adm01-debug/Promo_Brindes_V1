import { z } from 'zod';

/**
 * Corpo de `POST /api/campaign-token` (Z-093). Até aqui o handler entregava o
 * `JSON.parse` cru para `signCampaignToken`, e a única conferência era o
 * `sanitizePayload` de `shared/campaignToken.ts`, que descarta em silêncio todo
 * campo com tipo errado e só recusa quando falta o nome — o cliente recebia
 * 201 com um link sem os dados que mandou.
 *
 * O schema confere **o tipo** de cada chave que o sanitizador lê, nada além:
 * limite de tamanho, termo proibido, corte de lista e normalização de SKU
 * continuam em `sanitizePayload`, que é quem o verificador do link usa.
 * `z.looseObject` mantém chave desconhecida passando, como antes.
 */
export const campaignTokenRequestSchema = z.looseObject({
  /** Nome da campanha: único campo obrigatório, como em `sanitizePayload`. */
  n: z.string().trim().min(1),
  /** Rótulos da capa. */
  r: z.array(z.string()).optional(),
  /** Ideia/estilo. */
  s: z.string().optional(),
  /** SKUs do catálogo. */
  k: z.array(z.string()).optional(),
  /** Prazo em AAAA-MM-DD. */
  d: z.string().optional(),
  /** Motivos, um por SKU aceito. */
  e: z.array(z.string()).optional(),
  /** Marca de quem compartilha. */
  m: z.string().optional(),
  /** Cor da marca em hexadecimal. */
  c: z.string().optional(),
  /** Instante de emissão; o servidor decide quando ausente. */
  t: z.number().optional(),
});

export type CampaignTokenRequest = z.infer<typeof campaignTokenRequestSchema>;
