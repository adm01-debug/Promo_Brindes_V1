import { FALLBACK_SITE_ORIGIN } from '../../shared/siteOrigin';

/** Origem pública do site no cliente; usada também por src/components/Seo.tsx. */
export function publicSiteOrigin(): string {
  return import.meta.env.VITE_PUBLIC_URL?.replace(/\/$/, '') || FALLBACK_SITE_ORIGIN;
}
