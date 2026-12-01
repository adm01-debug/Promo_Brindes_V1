import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, PackageSearch, RefreshCw } from 'lucide-react';
import { trackFunnelEvent, type LoadSurface } from '../lib/analytics';

// Sem `surface` explícita, a rota já diz qual bloco falhou; a página pode
// refinar (destaques, categorias, relacionados) passando a própria superfície.
function loadSurfaceFor(pathname: string): LoadSurface {
  if (/^\/produto\//i.test(pathname)) return 'product';
  if (/^\/ideias\//i.test(pathname)) return 'idea';
  return 'catalog';
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="product-grid" role="status" aria-label="Carregando produtos" aria-busy="true">
      {Array.from({ length: count }, (_, index) => (
        <div className="product-skeleton" key={index} aria-hidden="true">
          <div className="skeleton skeleton--image" />
          <div className="product-skeleton__body">
            <div className="skeleton skeleton--eyebrow" />
            <div className="skeleton skeleton--title" />
            <div className="skeleton skeleton--text" />
            <div className="skeleton skeleton--button" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CatalogError({ message, onRetry, surface }: { message: string; onRetry?: () => void; surface?: LoadSurface }) {
  // N-096/N-196: só falha recuperável (com nova tentativa) conta como falha de
  // carregamento; "produto não encontrado" usa o mesmo bloco sem `onRetry`.
  const recoverable = Boolean(onRetry);
  useEffect(() => {
    if (!recoverable) return;
    const route = window.location.pathname;
    trackFunnelEvent('load_failed', { surface: surface ?? loadSurfaceFor(route), route });
  }, [recoverable, surface]);
  function retry() {
    const route = window.location.pathname;
    trackFunnelEvent('load_retried', { surface: surface ?? loadSurfaceFor(route), route });
    onRetry?.();
  }
  return (
    <div className="catalog-message" role="alert">
      <span className="catalog-message__icon"><AlertCircle size={26} /></span>
      <h2>O catálogo fez uma pausa.</h2>
      <p>{message}</p>
      {onRetry && <button type="button" className="button button--outline" onClick={retry}><RefreshCw size={17} /> Tentar novamente</button>}
    </div>
  );
}

export function CatalogEmpty({ onClear, suggestion, onApplySuggestion, skuQuery, onApplySkuQuery, briefingPath }: { onClear?: () => void; suggestion?: string | null; onApplySuggestion?: () => void; skuQuery?: string | null; onApplySkuQuery?: () => void; briefingPath?: string | null }) {
  return (
    <div className="catalog-message">
      <span className="catalog-message__icon"><PackageSearch size={28} /></span>
      <h2>Nenhum produto por aqui.</h2>
      <p>Tente um termo mais amplo ou remova alguns filtros da busca.</p>
      {skuQuery && onApplySkuQuery && <button type="button" className="text-button" onClick={onApplySkuQuery}>Buscar pelo SKU exato “{skuQuery}”</button>}
      {suggestion && onApplySuggestion && <button type="button" className="text-button" onClick={onApplySuggestion}>Você quis dizer “{suggestion}”?</button>}
      {onClear && <button type="button" className="button button--outline" onClick={onClear}>Limpar filtros</button>}
      {briefingPath && <Link className="text-button" to={briefingPath}>Nao achou? Revise o seu briefing</Link>}
    </div>
  );
}
