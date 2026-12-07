// N-083: importações das rotas públicas do menu. Cada entrada devolve a mesma
// importação usada pelo `lazy()` de `src/App.tsx`, então o módulo já fica no
// cache do empacotador quando a navegação acontece.
const ROUTE_IMPORTS: Record<string, () => Promise<unknown>> = {
  '/': () => import('../pages/HomePage'),
  '/catalogo': () => import('../pages/CatalogPage'),
  '/catalogos': () => import('../pages/CatalogsPage'),
  '/montar-kit': () => import('../pages/KitBuilderPage'),
  '/datas-comemorativas': () => import('../pages/CommemorativeDatesPage'),
  '/ideias': () => import('../pages/IdeaIndexPage'),
  '/sobre': () => import('../pages/AboutPage'),
  '/contato': () => import('../pages/ContactPage'),
  '/orcamento': () => import('../pages/QuotePage'),
};

type NetworkInformation = { saveData?: boolean; effectiveType?: string };

function shouldHoldDownload(): boolean {
  if (typeof navigator === 'undefined') return false;
  const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection;
  // Economia de dados ou rede lenta: o download só começa no clique.
  return Boolean(connection?.saveData) || /(^|-)2g$/.test(connection?.effectiveType ?? '');
}

export function prefetchRoute(pathname: string) {
  if (shouldHoldDownload()) return;
  const rota = pathname.replace(/\/+$/, '') || '/';
  const carregar = ROUTE_IMPORTS[rota];
  if (!carregar) return;
  // Falha aqui é silenciosa: o clique refaz a importação e o erro aparece na rota.
  void carregar().catch(() => undefined);
}

export function prefetchableRoutes() {
  return Object.keys(ROUTE_IMPORTS);
}
