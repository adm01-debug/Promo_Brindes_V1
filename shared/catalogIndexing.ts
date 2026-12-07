/**
 * N-177: quarentena de indexação do catálogo com parâmetros.
 *
 * A política de E-143 (consolidar todo recorte em `/catalogo`) continua valendo
 * para busca, perfil, preço, ocasião e demais filtros. A exceção é a combinação
 * validada para tráfego — um único momento de campanha, sem outro parâmetro —
 * que ganha endereço próprio, canonical estável e um único parâmetro: o recorte
 * deixa de disputar indexação com o catálogo puro e não vira faceta ilimitada
 * (página 2, ordenação e pares de público não são indexados).
 */
const indexableParams = ['momento'] as const;

// Mesmos valores de `CAMPAIGN_MOMENTS` (src/lib/campaignPresets.ts), repetidos
// aqui porque `api/` compila sem `src/`.
const indexableMoments = new Set(['onboarding', 'evento', 'relacionamento', 'reconhecimento', 'sazonal']);

export interface CatalogIndexDecision {
  /** Caminho canônico publicado pela página. */
  canonicalPath: string;
  /** `true` quando o recorte não deve disputar indexação. */
  noIndex: boolean;
}

/** Caminho do catálogo puro, o único publicado no sitemap. */
export function catalogBaseline(): string {
  return '/catalogo';
}

export function catalogIndexDecision(search: string): CatalogIndexDecision {
  const params = new URLSearchParams(search);
  const names = [...new Set(params.keys())];
  const only = names[0];
  const value = only ? params.get(only)?.trim().toLowerCase() ?? '' : '';
  const uniqueValues = only ? params.getAll(only) : [];
  const allowed = only !== undefined && (indexableParams as readonly string[]).includes(only);
  if (allowed && names.length === 1 && uniqueValues.length === 1 && only === 'momento' && indexableMoments.has(value)) {
    return { canonicalPath: `${catalogBaseline()}?${only}=${encodeURIComponent(value)}`, noIndex: false };
  }
  return { canonicalPath: catalogBaseline(), noIndex: names.length > 0 };
}
