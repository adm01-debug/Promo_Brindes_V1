import { LoadingSurface } from './CatalogFeedback';
import { routeSkeletonKind } from '../lib/routeSkeletonKind';

// N-077: a espera de rota mostra a silhueta da tela de destino em vez de um
// bloco genérico. Cada forma reusa o contrato de anúncio do LoadingSurface, com
// texto real para o leitor de tela e quadros decorativos fora da árvore.
export function RouteSkeleton({ pathname }: { pathname: string }) {
  const kind = routeSkeletonKind(pathname);
  if (kind === 'grid') {
    return (
      <div className="container route-skeleton route-skeleton--grid">
        <LoadingSurface label="Carregando resultados" className="route-skeleton__surface">
          <div className="route-skeleton__bar" />
          <div className="route-skeleton__cards">
            {Array.from({ length: 8 }, (_, index) => <div key={index} className="route-skeleton__card" />)}
          </div>
        </LoadingSurface>
      </div>
    );
  }
  if (kind === 'detail') {
    return (
      <div className="container route-skeleton route-skeleton--detail">
        <LoadingSurface label="Carregando produto" className="route-skeleton__surface">
          <div className="route-skeleton__bar" />
          <div className="route-skeleton__columns">
            <div className="route-skeleton__photo" />
            <div className="route-skeleton__panel" />
          </div>
        </LoadingSurface>
      </div>
    );
  }
  if (kind === 'form') {
    return (
      <div className="container route-skeleton route-skeleton--form">
        <LoadingSurface label="Carregando formulário" className="route-skeleton__surface">
          <div className="route-skeleton__bar" />
          <div className="route-skeleton__fields">
            {Array.from({ length: 6 }, (_, index) => <div key={index} className="route-skeleton__field" />)}
          </div>
        </LoadingSurface>
      </div>
    );
  }
  return (
    <div className="container route-skeleton route-skeleton--list">
      <LoadingSurface label="Carregando página" className="route-skeleton__surface">
        <div className="route-skeleton__bar" />
        <div className="route-skeleton__lines">
          {Array.from({ length: 5 }, (_, index) => <div key={index} className="route-skeleton__line" />)}
        </div>
      </LoadingSurface>
    </div>
  );
}
