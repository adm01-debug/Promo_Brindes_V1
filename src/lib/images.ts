import type { SyntheticEvent } from 'react';

const PRODUCT_PLACEHOLDER = '/images/product-placeholder.svg';
const CONTENT_MEDIA_ORIGIN = 'https://promo-brindes-images.adm01.workers.dev';

/**
 * Z-068: a ficha em `content/` guarda caminho relativo ao proxy de mídia (o
 * verificador recusa caminho absoluto). URL completa ou caminho do próprio site
 * passam como estão.
 */
export function contentMediaUrl<T extends string | undefined>(path: T): T | string {
  if (!path?.trim() || /^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(path)) return path;
  return `${CONTENT_MEDIA_ORIGIN}/${path}`;
}

export function replaceBrokenProductImage(event: SyntheticEvent<HTMLImageElement>) {
  const image = event.currentTarget;
  // E-082 — seleção compartilhada e orçamento histórico também usam este tratador.
  if (image.src.endsWith(PRODUCT_PLACEHOLDER)) return;
  image.onerror = null;
  image.src = PRODUCT_PLACEHOLDER;
}
