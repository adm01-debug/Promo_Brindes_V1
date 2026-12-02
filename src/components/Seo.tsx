import { useEffect } from 'react';
import { SITE_NAME } from '../../shared/siteName';
import { ogTypeForPath, socialImageSize } from '../../shared/socialMeta';
import { TITLE_APPLIED_EVENT } from '../lib/routeAnnouncement';
import { publicSiteOrigin } from '../lib/siteOrigin';

const DEFAULT_DESCRIPTION =
  'Brindes corporativos personalizados para campanhas, eventos, reconhecimento e relacionamento.';

interface SeoProps {
  title?: string;
  description?: string;
  path?: string;
  image?: string;
  noIndex?: boolean;
  jsonLd?: Record<string, unknown>;
}

/** Com `null`, remove a tag: a página não declara o campo. */
function upsertMeta(attribute: 'name' | 'property', key: string, content: string | null) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (content === null) {
    element?.remove();
    return;
  }
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.content = content;
}

export function Seo({
  title,
  description = DEFAULT_DESCRIPTION,
  path = '/',
  image = '/images/hero-gen-z-v2.webp',
  noIndex = false,
  jsonLd,
}: SeoProps) {
  useEffect(() => {
    // E-167: a regra de origem é uma só, em src/lib/siteOrigin.ts.
    const baseUrl = publicSiteOrigin();
    const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} | Brindes corporativos personalizados`;
    const canonicalUrl = `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
    const imageUrl = image.startsWith('http') ? image : `${baseUrl}${image}`;
    document.title = fullTitle;
    // N-055: o anunciador de rota só pode ler o título depois de ele existir.
    window.dispatchEvent(new CustomEvent(TITLE_APPLIED_EVENT, { detail: { title: fullTitle } }));
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', noIndex ? 'noindex,nofollow' : 'index,follow,max-image-preview:large');
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:type', ogTypeForPath(path));
    upsertMeta('property', 'og:locale', 'pt_BR');
    upsertMeta('property', 'og:image', imageUrl);
    // E-140: mesmas dimensões, texto alternativo e campos do X/Twitter que o shell do servidor.
    const imageSize = socialImageSize(imageUrl);
    upsertMeta('property', 'og:image:width', imageSize ? String(imageSize.width) : null);
    upsertMeta('property', 'og:image:height', imageSize ? String(imageSize.height) : null);
    upsertMeta('property', 'og:image:alt', fullTitle);
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', imageUrl);
    upsertMeta('name', 'twitter:image:alt', fullTitle);

    // E-141: página não indexável não publica canonical nem URL de compartilhamento para si mesma.
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (noIndex) {
      canonical?.remove();
      upsertMeta('property', 'og:url', null);
    } else {
      upsertMeta('property', 'og:url', canonicalUrl);
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.appendChild(canonical);
      }
      canonical.href = canonicalUrl;
    }

    const schemaId = 'page-json-ld';
    document.getElementById(schemaId)?.remove();
    if (jsonLd) {
      const script = document.createElement('script');
      script.id = schemaId;
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
    return () => document.getElementById(schemaId)?.remove();
  }, [description, image, jsonLd, noIndex, path, title]);
  return null;
}
