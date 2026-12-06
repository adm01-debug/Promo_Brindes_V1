import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { trackFunnelEvent } from '../lib/analytics';

// N-051/N-073: mede o uso da trilha; origem e destino saem redigidos pelo contrato.
function trackBreadcrumb(destination: string) {
  trackFunnelEvent('navigation_used', { surface: 'breadcrumb', destination, origin: window.location.pathname });
}

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export interface BreadcrumbsProps {
  /** Níveis depois de "Início". O último é a página atual e sai como texto. */
  items: BreadcrumbItem[];
  /** Retorno preferido do visitante (lista de onde veio), exibido antes dos níveis. */
  returnLink?: { to: string; label: string };
  label?: string;
  className?: string;
}

/**
 * N-051 — trilha de navegação única das páginas públicas.
 *
 * Lista ordenada (`ol`) com separadores decorativos (`aria-hidden`), o último
 * nível marcado como `aria-current="page"` e sem link: mesmo padrão que os
 * leitores de tela reconhecem no dado estruturado (N-053).
 */
export function Breadcrumbs({ items, returnLink, label = 'Navegação estrutural', className }: BreadcrumbsProps) {
  const levels: BreadcrumbItem[] = [{ label: 'Início', to: '/' }, ...items];
  return (
    <nav className={className ? `breadcrumbs ${className}` : 'breadcrumbs'} aria-label={label}>
      {returnLink && (
        <>
          <Link to={returnLink.to} className="breadcrumbs__return" onClick={() => trackBreadcrumb(returnLink.to)}>{returnLink.label}</Link>
          <span className="breadcrumbs__divider" aria-hidden="true">·</span>
        </>
      )}
      <ol className="breadcrumbs__list">
        {levels.map((item, index) => {
          const current = index === levels.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="breadcrumbs__item">
              {index > 0 && <ChevronRight size={14} aria-hidden="true" />}
              {current || !item.to
                ? <span aria-current={current ? 'page' : undefined}>{item.label}</span>
                : <Link to={item.to} onClick={() => trackBreadcrumb(item.to as string)}>{item.label}</Link>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
