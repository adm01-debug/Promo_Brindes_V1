/** Origem pública do site no cliente; mesma regra de src/components/Seo.tsx. */
export function publicSiteOrigin(): string {
  return import.meta.env.VITE_PUBLIC_URL?.replace(/\/$/, '') || 'https://promo-brindes-v1.vercel.app';
}
