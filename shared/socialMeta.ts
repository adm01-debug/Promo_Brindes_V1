/**
 * Regras dos metadados de compartilhamento usadas pelo shell do servidor
 * (`api/_lib/pageShell.ts`) e pela hidratação (`src/components/Seo.tsx`), para
 * a mesma URL declarar o mesmo tipo e as mesmas dimensões de imagem (E-140).
 */
export const DEFAULT_SOCIAL_IMAGE = '/images/hero-gen-z-v2.webp';

export interface SocialImageSize {
  width: number;
  height: number;
}

const DEFAULT_SOCIAL_IMAGE_SIZE: SocialImageSize = { width: 1672, height: 941 };
// Cards gerados por scripts/generate-social-cards.mjs (ver shared/socialImages.ts).
const SOCIAL_CARD_SIZE: SocialImageSize = { width: 1200, height: 630 };

function pathOf(url: string): string {
  if (url.startsWith('/')) return url.split(/[?#]/)[0] || url;
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
}

/**
 * Dimensões conhecidas da imagem de compartilhamento do próprio site. Imagem
 * de produto vem do catálogo com tamanho variável: devolve null e as tags de
 * largura e altura não são publicadas, em vez de declarar um tamanho falso.
 */
export function socialImageSize(imageUrl: string): SocialImageSize | null {
  const path = pathOf(imageUrl);
  if (path === DEFAULT_SOCIAL_IMAGE) return DEFAULT_SOCIAL_IMAGE_SIZE;
  if (/^\/images\/og\/[a-z0-9-]+\.png$/.test(path)) return SOCIAL_CARD_SIZE;
  // Z-243: o cartao da campanha (`api/og-card.ts`) e SVG na mesma medida dos PNG.
  if (path === '/api/og-card') return SOCIAL_CARD_SIZE;
  return null;
}

/** Ficha de produto publica og:type "product"; o restante do site, "website". */
export function ogTypeForPath(pathOrUrl: string): 'product' | 'website' {
  return pathOf(pathOrUrl).startsWith('/produto/') ? 'product' : 'website';
}
