// N-077: forma da silhueta de espera para cada rota de destino.
export type RouteSkeletonKind = 'grid' | 'detail' | 'form' | 'list';

export function routeSkeletonKind(pathname: string): RouteSkeletonKind {
  if (/^\/produto\//i.test(pathname)) return 'detail';
  if (/^(?:\/orcamento|\/entrar|\/conta|\/minha-conta|\/contato|\/briefing)/i.test(pathname)) return 'form';
  if (/^(?:\/catalogo|\/ideias|\/categorias|\/colecoes|\/novidades|\/kits)/i.test(pathname)) return 'grid';
  return 'list';
}
