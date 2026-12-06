/**
 * N-007: o retorno do briefing volta para a tela de onde o visitante veio, mas
 * só para uma origem da lista conhecida — nunca para um caminho arbitrário
 * injetado no histórico do navegador.
 */
const QUOTE_ORIGINS: Record<string, string> = { '/montar-kit': 'Voltar ao kit' };

/** Lê `state.quoteOrigin` da navegação e devolve caminho e rótulo só quando o
 * caminho está na allowlist; qualquer outra entrada vira ausência de origem. */
export function readQuoteOrigin(state: unknown): { path: string; label: string } | null {
  if (!state || typeof state !== 'object') return null;
  const origin = (state as { quoteOrigin?: unknown }).quoteOrigin;
  if (!origin || typeof origin !== 'object') return null;
  const path = (origin as { path?: unknown }).path;
  if (typeof path !== 'string') return null;
  const label = QUOTE_ORIGINS[path];
  return label ? { path, label } : null;
}
