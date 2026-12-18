import type { SharedSelectionBranding } from './sharedSelection';

/**
 * Z-243: nome, cor e logo de quem enviou o link, prontos para a tela.
 * Aprovação (na tela e no papel) usa o mesmo recorte da revista: acento
 * escurecido até passar AA contra o papel e logo só quando o link trouxe um.
 */
export interface LinkBrand {
  /** Nome da marca; vazio cai no padrão do site. */
  name: string | null;
  /** Acento legível para texto sobre papel claro (minúsculas) ou null. */
  accent: string | null;
  /** URL assinada do logo, quando viajou com o link. */
  logoUrl: string | null;
}

export function linkBrand(
  branding: SharedSelectionBranding | null | undefined,
  logoUrl: string | null | undefined,
): LinkBrand | null {
  const name = (branding?.marca ?? '').trim();
  const accent = (branding?.principal ?? branding?.paleta?.[0] ?? '').trim();
  const logo = (logoUrl ?? '').trim();
  if (!name && !accent && !logo) return null;
  return { name: name || null, accent: accent || null, logoUrl: logo || null };
}
