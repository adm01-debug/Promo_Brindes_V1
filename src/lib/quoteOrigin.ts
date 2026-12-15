/**
 * N-007: o retorno do briefing volta para a tela de onde o visitante veio, mas
 * só para uma origem da lista conhecida — nunca para um caminho arbitrário
 * injetado no histórico do navegador.
 */
const PRODUCT_PATH = /^\/produto\/[A-Za-z0-9-]+(?:\?[^#]*)?$/;
const QUOTE_ORIGINS: Record<string, string> = { '/montar-kit': 'Voltar ao kit' };

function originLabel(path: string): string | undefined {
  if (QUOTE_ORIGINS[path]) return QUOTE_ORIGINS[path];
  // N-015: a ficha do produto é origem conhecida; o caminho já passou pela
  // allowlist de formato, então nada arbitrário chega ao botão de voltar.
  return PRODUCT_PATH.test(path) ? 'Voltar ao produto' : undefined;
}

/** N-015: estado do link para o briefing. Carrega a tela atual como origem,
 * para o "voltar" do briefing devolver o visitante ao ponto de onde saiu. */
export function quoteLinkState(location: { pathname: string; search?: string } | string): { quoteOrigin: { path: string } } | undefined {
  const path = typeof location === 'string' ? location : `${location.pathname}${location.search ?? ''}`;
  if (path.length > 600 || !path.startsWith('/') || path.startsWith('//') || path.startsWith('/orcamento')) return undefined;
  return { quoteOrigin: { path } };
}

/** Lê `state.quoteOrigin` da navegação e devolve caminho e rótulo só quando o
 * caminho está na allowlist; qualquer outra entrada vira ausência de origem. */
export function readQuoteOrigin(state: unknown): { path: string; label: string } | null {
  if (!state || typeof state !== 'object') return null;
  const origin = (state as { quoteOrigin?: unknown }).quoteOrigin;
  if (!origin || typeof origin !== 'object') return null;
  const path = (origin as { path?: unknown }).path;
  if (typeof path !== 'string') return null;
  const label = originLabel(path);
  return label ? { path, label } : null;
}
