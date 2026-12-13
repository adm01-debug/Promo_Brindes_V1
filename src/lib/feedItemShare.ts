import type { FeedItem } from '../components/feed/feedItems';

/** Webviews de Instagram, TikTok, LinkedIn e Facebook não expõem Web Share. */
const IN_APP_WEBVIEW = /instagram|fban|fbav|fb_iab|tiktok|musical_ly|linkedin|snapchat|line\//i;

export function isInAppWebview(userAgent = typeof navigator === 'undefined' ? '' : navigator.userAgent): boolean {
  return IN_APP_WEBVIEW.test(userAgent);
}

/** Abertura fora da webview: no Android o Intent escolhe o navegador do sistema. */
export function externalBrowserUrl(url: string, userAgent = typeof navigator === 'undefined' ? '' : navigator.userAgent): string {
  if (/android/i.test(userAgent)) {
    const target = url.replace(/^https?:\/\//i, '');
    return `intent://${target}#Intent;scheme=https;package=com.android.chrome;end`;
  }
  if (/iphone|ipad|ipod/i.test(userAgent)) return `x-safari-${url}`;
  return url;
}

export interface FeedItemTarget {
  href: string;
  title: string;
  text: string;
  openLabel: string;
}

/** Destino e texto de cada tipo; pergunta e conta não têm página própria. */
export function feedItemTarget(item: FeedItem): FeedItemTarget | null {
  switch (item.kind) {
    case 'produto':
      return {
        href: `/produto/${item.product.slug}`,
        title: item.product.name,
        text: item.product.shortDescription || 'Referência de brinde corporativo da Promo Brindes.',
        openLabel: 'Abrir o produto',
      };
    case 'ideia':
      return { href: item.href, title: item.title, text: item.summary, openLabel: 'Abrir a ideia' };
    case 'kit':
      return { href: item.href, title: item.name, text: item.description || 'Kit montado pela Promo Brindes.', openLabel: 'Abrir o kit' };
    case 'tendencia':
      return { href: item.href, title: item.title, text: item.summary, openLabel: 'Abrir a tendência' };
    case 'bastidores':
      return item.href ? { href: item.href, title: item.title, text: item.line, openLabel: 'Abrir os bastidores' } : null;
    default:
      return null;
  }
}