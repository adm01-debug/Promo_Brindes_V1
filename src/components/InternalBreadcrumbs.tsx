import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbStep {
  label: string;
  to?: string;
}

/** Trilha nomeada das páginas internas (NOVO-UX-02). A última etapa é a página
 * atual: sai como texto, sem link, para o leitor não clicar em si mesmo. */
export function InternalBreadcrumbs({ steps, label = 'Navegação estrutural' }: { steps: BreadcrumbStep[]; label?: string }) {
  return (
    <nav className="breadcrumbs" aria-label={label}>
      <Link to="/">Início</Link>
      {steps.map((step, index) => (
        <span key={`${step.label}-${index}`} className="breadcrumbs__step">
          <ChevronRight size={14} aria-hidden="true" />
          {step.to && index < steps.length - 1 ? <Link to={step.to}>{step.label}</Link> : <span aria-current={index === steps.length - 1 ? 'page' : undefined}>{step.label}</span>}
        </span>
      ))}
    </nav>
  );
}
