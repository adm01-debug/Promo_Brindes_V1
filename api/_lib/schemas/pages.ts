import { z } from 'zod';

/**
 * E-013: parâmetros das rotas de HTML que o shell pré-renderiza.
 *
 * Antes desta camada o valor ia direto para o mapa de páginas: `page=constructor`
 * e `topic=__proto__` chegavam a membros herdados de `Object` e o handler
 * respondia 200 com canonical quebrado. O schema recusa o formato antes de
 * qualquer consulta, e o handler cai no 404 com `noindex`.
 */

/** Identificador curto: o mesmo padrão de slug do produto, sem espaços nem caminho. */
export const pageIdentifierSchema = z.string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i);

/** `page` é um enum fechado de telas estáticas; o resto não existe no contrato. */
export const staticPageSchema = z.string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[a-z][a-zA-Z]*$/);

export const sitePageQuerySchema = z.looseObject({
  page: staticPageSchema.optional(),
  topic: pageIdentifierSchema.optional(),
  colecao: pageIdentifierSchema.optional(),
  data: pageIdentifierSchema.optional(),
  /** Ano é `YYYY`; a normalização para o ano publicado continua em `normalizeCampaignYear`. */
  ano: z.string().regex(/^\d{4}$/).optional(),
  /** Identificador de produto: UUID ou slug, nunca caminho. */
  identifier: z.union([
    z.uuid(),
    z.string().trim().min(1).max(199).regex(/^[a-z0-9](?:[a-z0-9-]{0,197}[a-z0-9])?$/i),
  ]).optional(),
  /**
   * Z-176: token base64url do link de selecao compartilhada. O shell le o kit
   * de dentro dele para o preview; o limite e o mesmo do cliente.
   */
  s: z.string().trim().min(1).max(8000).regex(/^[A-Za-z0-9_-]+$/).optional(),
  /**
   * Z-243: token da campanha em `/api/og-card?token=`. Mesmo formato base64url
   * do link (`corpo.assinatura`, duas partes); o tamanho acompanha
   * `CAMPAIGN_TOKEN_MAX_LENGTH`.
   */
  token: z.string().trim().min(1).max(2000).regex(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/).optional(),
  /**
   * Z-206: capa assinada da pagina de aprovacao (base64url + assinatura, com
   * ponto no meio). O verbo de leitura e o mesmo do token da campanha.
   */
  c: z.string().trim().min(1).max(2000).regex(/^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)?$/).optional(),
});

export type SitePageQuery = z.infer<typeof sitePageQuerySchema>;

/**
 * Lê um parâmetro da query e devolve `''` quando ele não passa no schema — o
 * mesmo contrato que `pageFrom` já esperava, agora decidido num lugar só.
 */
export function pageParam(query: unknown, key: keyof SitePageQuery): string {
  const raw = (query as Record<string, unknown> | undefined)?.[key];
  if (typeof raw !== 'string') return '';
  const shape: Record<string, z.ZodType<string | undefined>> = sitePageQuerySchema.shape;
  const schema = shape[key];
  if (!schema) return '';
  const parsed = schema.safeParse(raw);
  return parsed.success && parsed.data ? parsed.data : '';
}

/** Ano no formato publicado; `ano=99999` vira `''` e a página usa o ano corrente. */
export function yearParam(query: unknown): string {
  return pageParam(query, 'ano');
}
