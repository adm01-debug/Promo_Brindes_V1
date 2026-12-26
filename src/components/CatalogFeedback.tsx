import { useEffect, useState } from 'react';
import { LoadingSurface } from './LoadingSurface';
import { Link } from 'react-router-dom';
import { AlertCircle, PackageSearch, RefreshCw } from 'lucide-react';
import { trackFunnelEvent, type LoadSurface } from '../lib/analytics';

// Sem `surface` explícita, deduz pela rota. Página com mais de um bloco que
// pode falhar (a home: destaques e categorias) precisa passar `surface`.
function loadSurfaceFor(pathname: string): LoadSurface {
  if (/^\/produto\//i.test(pathname)) return 'product';
  if (/^\/ideias\//i.test(pathname)) return 'idea';
  return 'catalog';
}

// N-085..N-087: esqueleto da ficha com as três colunas reais e a linha da trilha
// reservada. E-102: não é região viva — quem anuncia é a região fixa da ProductPage.
export function ProductDetailSkeleton() {
  return (
    <div className="container product-loading-wrap">
      <div className="skeleton product-loading__trail" aria-hidden="true" />
      <div className="product-loading" aria-busy="true">
        <div aria-hidden="true" className="loading-surface__frames">
          <div className="skeleton product-loading__heading" />
          <div className="skeleton product-loading__gallery" />
          <div className="skeleton product-loading__panel" />
        </div>
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <LoadingSurface label="Carregando produtos" className="product-grid product-grid--loading">
      {Array.from({ length: count }, (_, index) => (
        <div className="product-skeleton" key={index}>
          <div className="skeleton skeleton--image" />
          <div className="product-skeleton__body">
            <div className="skeleton skeleton--eyebrow" />
            <div className="skeleton skeleton--title" />
            <div className="skeleton skeleton--text" />
            <div className="skeleton skeleton--button" />
          </div>
        </div>
      ))}
    </LoadingSurface>
  );
}

export function CatalogError({ message, onRetry, surface, heading = 'O catálogo fez uma pausa.' }: { message: string; onRetry?: () => void; surface?: LoadSurface; heading?: string }) {
  // N-096/N-196: só falha recuperável (com nova tentativa) conta como falha de
  // carregamento; "produto não encontrado" usa o mesmo bloco sem `onRetry`.
  const [retrying, setRetrying] = useState(false);
  const recoverable = Boolean(onRetry);
  useEffect(() => {
    if (!recoverable) setRetrying(false);
  }, [recoverable, message]);
  useEffect(() => {
    if (!recoverable) return;
    const route = window.location.pathname;
    trackFunnelEvent('load_failed', { surface: surface ?? loadSurfaceFor(route), route });
  }, [recoverable, surface]);
  function retry() {
    const route = window.location.pathname;
    trackFunnelEvent('load_retried', { surface: surface ?? loadSurfaceFor(route), route });
    onRetry?.();
    // N-093: enquanto a nova consulta não termina, o bloco mostra que está
    // tentando — sem isso o visitante clica várias vezes na mesma ação.
    setRetrying(true);
  }
  return (
    <div className="catalog-message" role="alert" tabIndex={-1} data-catalog-outcome="error">
      <span className="catalog-message__icon"><AlertCircle size={26} /></span>
      <h2>{heading}</h2>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="button button--outline" onClick={retry} disabled={retrying} aria-busy={retrying || undefined}>
          <RefreshCw size={17} aria-hidden="true" />
          {retrying ? 'Tentando novamente…' : 'Tentar novamente'}
        </button>
      )}
      {retrying && <p role="status" aria-live="polite" className="sr-only">Tentando novamente…</p>}
    </div>
  );
}

export interface CatalogEmptyFilter {
  key: string;
  label: string;
  remove: () => void;
}

export function CatalogEmpty({ onClear, filters, suggestion, onApplySuggestion, similarSearches, onApplySimilar, describePath, skuQuery, onApplySkuQuery, briefingPath }: { onClear?: () => void; filters?: CatalogEmptyFilter[]; suggestion?: string | null; onApplySuggestion?: () => void; similarSearches?: string[]; onApplySimilar?: (label: string) => void; describePath?: string | null; skuQuery?: string | null; onApplySkuQuery?: () => void; briefingPath?: string | null }) {
  // Z-064: ate 3 intencoes parecidas em vez de uma so correcao de digitacao; a
  // primeira ja vem pela ordem de proximidade do corpus editorial.
  const similar = (similarSearches ?? []).filter((item) => item !== suggestion).slice(0, 3);
  return (
    // N-138: o bloco vazio recebe foco programático quando aparece.
    <div className="catalog-message" tabIndex={-1} data-catalog-outcome="empty">
      <span className="catalog-message__icon"><PackageSearch size={28} /></span>
      <h2>Nenhum produto por aqui.</h2>
      <p>Tente um termo mais amplo ou remova alguns filtros da busca.</p>
      {skuQuery && onApplySkuQuery && <button type="button" className="text-button" onClick={onApplySkuQuery}>Buscar pelo SKU exato “{skuQuery}”</button>}
      {suggestion && onApplySuggestion && <button type="button" className="text-button" onClick={onApplySuggestion}>Você quis dizer “{suggestion}”?</button>}
      {/* N-169: sem resultado dá para desfazer um filtro por vez, sem recomeçar a busca. */}
      {filters && filters.length > 0 && (
        <ul className="catalog-message__filters" aria-label="Remover um filtro por vez">
          {filters.map((item) => <li key={item.key}><button type="button" className="text-button" onClick={item.remove} aria-label={`Remover filtro ${item.label}`}>Remover {item.label}</button></li>)}
        </ul>
      )}
      {similar.length > 0 && onApplySimilar && (
        <ul className="catalog-message__filters" aria-label="Buscas parecidas">
          {similar.map((item) => <li key={item}><button type="button" className="text-button" onClick={() => onApplySimilar(item)}>Tente “{item}”</button></li>)}
        </ul>
      )}
      {describePath && <Link className="text-button" to={describePath}>Descrever o que procuro</Link>}
      {onClear && <button type="button" className="button button--outline" onClick={onClear}>Limpar filtros</button>}
      {briefingPath && <Link className="text-button" to={briefingPath}>Nao achou? Revise o seu briefing</Link>}
    </div>
  );
}
