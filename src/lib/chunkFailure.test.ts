import { describe, expect, it, vi } from 'vitest';

const track = vi.hoisted(() => vi.fn());
vi.mock('./analytics', () => ({ trackFunnelEvent: track, redactAnalyticsUrl: (u: string) => u, redactTelemetryUrl: (u: string) => u }));
vi.mock('./clientObservability', () => ({ reportClientError: vi.fn() }));

import { reportChunkFailure } from '../lib/chunkFailure';

// N-096: falha ao baixar pedaço de código é o que caracteriza erro de rede na
// troca de rota; erro de render da própria página não entra nesse evento.
describe('falha de carregamento de pedaço de código (N-096)', () => {
  it('registra a falha de rede com a superfície e a rota', () => {
    track.mockClear();
    reportChunkFailure(new TypeError('Failed to fetch dynamically imported module: /assets/CatalogPage.js'), new Set());
    expect(track).toHaveBeenCalledWith('load_failed', {
      surface: 'chunk',
      route: window.location.pathname,
      reason: 'unknown',
    });
  });

  it('não repete o mesmo erro dentro da mesma página', () => {
    track.mockClear();
    const reported = new Set<string>();
    const erro = new Error('Failed to fetch dynamically imported module: /assets/ProductPage.js');
    reportChunkFailure(erro, reported);
    reportChunkFailure(erro, reported);
    expect(track).toHaveBeenCalledTimes(1);
  });

  it('ignora erro que não é de carregamento', () => {
    track.mockClear();
    reportChunkFailure(new Error('Cannot read properties of undefined'), new Set());
    expect(track).not.toHaveBeenCalled();
  });
});
