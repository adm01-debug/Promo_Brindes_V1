import { trackFunnelEvent, type ShareLandingOrigin } from './analytics';

/** Z-072: o link compartilhado carrega a origem; o painel de UTM do Vercel e add-on. */
export const SHARE_ORIGIN_PARAM = 'o';

// Z-292: link publicado em Reels/TikTok entra por aqui (`?o=reels` / `?o=tiktok`);
// o painel de UTM do Vercel e add-on e nao serve para essa contagem.
const ORIGINS: readonly ShareLandingOrigin[] = ['feed', 'quiz', 'swipe', 'revista', 'aprovacao', 'presente', 'reels', 'tiktok'];

export function shareOriginFromSearch(search: string): ShareLandingOrigin | null {
  const value = new URLSearchParams(search).get(SHARE_ORIGIN_PARAM);
  if (!value) return null;
  return (ORIGINS as readonly string[]).includes(value) ? (value as ShareLandingOrigin) : null;
}

/** Acrescenta `?o=` sem quebrar query que ja exista no destino. */
export function withShareOrigin(href: string, origin: ShareLandingOrigin): string {
  return `${href}${href.includes('?') ? '&' : '?'}${SHARE_ORIGIN_PARAM}=${origin}`;
}

let reported = false;

/**
 * Uma vez por sessao: abrir dez links compartilhados nao infla o evento, e
 * navegar dentro do site nao conta de novo.
 */
export function trackShareLandingOnce(search: string): boolean {
  if (reported) return false;
  const origem = shareOriginFromSearch(search);
  if (!origem) return false;
  reported = true;
  trackFunnelEvent('share_landing', { origem });
  return true;
}

export function forgetShareLanding(): void {
  reported = false;
}
