import { trackFunnelEvent } from './analytics';

/** N-096: `lazy()` relança o mesmo erro a cada tentativa de render; agrupar por
 * mensagem evita contar a mesma falha de rede várias vezes na mesma pagina. */
const chunkFailuresReported = new Set<string>();

/** N-096: só falha ao baixar pedaço de código é falha de carregamento; erro de
 * render da página continua sendo erro de página, com o id de incidente. */
export function reportChunkFailure(error: unknown, reported: Set<string> = chunkFailuresReported) {
  const message = error instanceof Error ? error.message : String(error ?? '');
  if (!/dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk/i.test(message)) return;
  if (reported.has(message)) return;
  reported.add(message);
  const online = typeof navigator === 'undefined' || navigator.onLine !== false;
  trackFunnelEvent('load_failed', { surface: 'chunk', route: window.location.pathname, reason: online ? 'unknown' : 'network' });
}
