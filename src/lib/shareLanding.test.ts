import { beforeEach, describe, expect, it } from 'vitest';
import { forgetShareLanding, rememberedShareLanding, rememberShareOrigin, shareOriginFromSearch, trackShareLandingOnce, withShareOrigin } from './shareLanding';

type Reported = { name: string; properties: Record<string, unknown> };

function capture(): Reported[] {
  const events: Reported[] = [];
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<Reported>).detail;
    if (detail) events.push(detail);
  };
  window.addEventListener('promo:analytics', listener);
  return events;
}

beforeEach(() => forgetShareLanding());

describe('shareLanding (Z-072)', () => {
  it('le so as origens conhecidas', () => {
    expect(shareOriginFromSearch('?o=feed')).toBe('feed');
    expect(shareOriginFromSearch('?utm_source=x&o=presente')).toBe('presente');
    expect(shareOriginFromSearch('?o=outro')).toBeNull();
    expect(shareOriginFromSearch('')).toBeNull();
    expect(shareOriginFromSearch('?o=aprovacao')).toBe('aprovacao');
  });

  // Z-292: link de video vertical (Reels/TikTok) precisa ser contavel sem UTM.
  it('aceita as origens de video vertical', () => {
    expect(shareOriginFromSearch('?o=reels')).toBe('reels');
    expect(shareOriginFromSearch('?o=tiktok')).toBe('tiktok');
    expect(withShareOrigin('/produto/caneca', 'reels')).toBe('/produto/caneca?o=reels');
  });

  it('acrescenta a origem no link sem quebrar a query existente', () => {
    expect(withShareOrigin('/produto/caneca', 'feed')).toBe('/produto/caneca?o=feed');
    expect(withShareOrigin('/ideias?momento=fim-de-ano', 'feed')).toBe('/ideias?momento=fim-de-ano&o=feed');
  });

  it('conta a abertura uma unica vez por sessao', () => {
    const events = capture();
    expect(trackShareLandingOnce('?o=feed')).toBe(true);
    expect(trackShareLandingOnce('?o=feed')).toBe(false);
    expect(events.map((event) => event.name)).toEqual(['share_landing']);
    expect(events[0]?.properties.origem).toBe('feed');
    window.removeEventListener('promo:analytics', events.length ? () => {} : () => {});
  });

  it('sem origem no link nao conta nada', () => {
    const events = capture();
    expect(trackShareLandingOnce('?utm_source=x')).toBe(false);
    expect(events).toEqual([]);
  });
});

describe('shareLanding (Z-224)', () => {
  beforeEach(() => {
    forgetShareLanding();
    window.sessionStorage.clear();
  });

  it('guarda origem e caminho do link que abriu a sessao', () => {
    expect(rememberShareOrigin('?o=revista', '/revista/abc123')).toEqual({ origin: 'revista', path: '/revista/abc123' });
    expect(rememberedShareLanding()).toEqual({ origin: 'revista', path: '/revista/abc123' });
  });

  it('mantem a primeira origem da sessao e descarta caminho suspeito', () => {
    rememberShareOrigin('?o=quiz', '/quiz');
    expect(rememberShareOrigin('?o=feed', '/feed')).toEqual({ origin: 'feed', path: '/feed' });
    expect(rememberedShareLanding()).toEqual({ origin: 'quiz', path: '/quiz' });
    window.sessionStorage.clear();
    expect(rememberShareOrigin('?o=quiz', '//evil.example')).toEqual({ origin: 'quiz', path: '' });
    expect(rememberedShareLanding()).toEqual({ origin: 'quiz', path: '' });
  });

  it('sem origem no link nao guarda nada e le lixo como ausencia', () => {
    expect(rememberShareOrigin('?utm_source=x', '/quiz')).toBeNull();
    expect(rememberedShareLanding()).toBeNull();
    window.sessionStorage.setItem('promo-brindes:share-landing-origin:v1', '{"origin":"forjado","path":"/x"}');
    expect(rememberedShareLanding()).toBeNull();
    window.sessionStorage.setItem('promo-brindes:share-landing-origin:v1', '{quebrado');
    expect(rememberedShareLanding()).toBeNull();
  });
});
