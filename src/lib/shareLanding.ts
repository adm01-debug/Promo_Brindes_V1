import { trackFunnelEvent, type ShareLandingOrigin } from './analytics';
import { STORAGE_KEYS } from './storageKeys';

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

/** Z-224: o que o link de entrada trouxe — origem e caminho, só na aba. */
export interface RememberedShareLanding {
  origin: ShareLandingOrigin;
  /** Caminho aberto com a origem (ex.: `/revista/<token>`), sem domínio. */
  path: string;
}

function safeLandingPath(pathname: string): string {
  return /^\/[\w\-./~%]*$/.test(pathname) && !pathname.startsWith('//') ? pathname : '';
}

/**
 * Z-224/H11: guarda a origem e o caminho do link compartilhado para o briefing
 * registrar "veio de:" e oferecer o link de volta ao vendedor. A URL manda:
 * a primeira abertura com `?o=` na sessão define o caminho.
 */
export function rememberShareOrigin(search: string, pathname = ''): RememberedShareLanding | null {
  const origin = shareOriginFromSearch(search);
  if (!origin) return null;
  const landing: RememberedShareLanding = { origin, path: safeLandingPath(pathname) };
  try {
    if (typeof window !== 'undefined' && !window.sessionStorage.getItem(STORAGE_KEYS.shareLandingOrigin.name)) {
      window.sessionStorage.setItem(STORAGE_KEYS.shareLandingOrigin.name, JSON.stringify(landing));
    }
  } catch {
    // sem armazenamento a origem vivia só na URL
  }
  return landing;
}

export function rememberedShareLanding(): RememberedShareLanding | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEYS.shareLandingOrigin.name);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const { origin, path } = parsed as { origin?: unknown; path?: unknown };
    if (typeof origin !== 'string' || !(ORIGINS as readonly string[]).includes(origin)) return null;
    return { origin: origin as ShareLandingOrigin, path: typeof path === 'string' ? safeLandingPath(path) : '' };
  } catch {
    return null;
  }
}
