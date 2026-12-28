/**
 * Fonte única das rotas que só existem com uma feature flag ligada.
 *
 * `src/App.tsx` monta a rota por aqui; rodapé, mapa do site, links soltos,
 * `api/sitemap.ts` e `api/site-page.ts` consultam a mesma tabela. Com a flag
 * desligada, o caminho não é oferecido nem responde como página publicada.
 */
export const FLAG_ROUTES = {
  '/quiz': 'VITE_QUIZ_V2',
  '/escolher': 'VITE_SWIPE',
  '/ideia': 'VITE_IDEAS_AI',
  '/estudio': 'VITE_BRAND_STUDIO',
} as const;

const TRUTHY = new Set(['on', 'true', '1', 'yes']);

/** `on`, `true`, `1` e `yes` ligam; qualquer outro valor (inclusive vazio) desliga. */
export function flagValueOn(value: unknown): boolean {
  return typeof value === 'string' && TRUTHY.has(value.trim().toLowerCase());
}

/**
 * O destino existe neste ambiente? Query e âncora não contam, e caminho fora da
 * tabela está sempre publicado. `env` é `import.meta.env` no navegador e
 * `process.env` no servidor.
 */
export function routePublished(to: string, env: Record<string, unknown>): boolean {
  const path = to.split(/[?#]/, 1)[0] ?? to;
  return !Object.hasOwn(FLAG_ROUTES, path) || flagValueOn(env[FLAG_ROUTES[path as keyof typeof FLAG_ROUTES]]);
}
