import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

interface BackLinkProps {
  /** Destino explícito — o pai claro da página. */
  to: string;
  label: string;
  /** Usado quando o visitante já esteve na lista de origem (N-001/N-002). */
  preferred?: string | null;
  preferredLabel?: string;
}

/**
 * N-003 — ponto único de retorno do site. Substitui as três posições e os três
 * vocabulários que conviviam: todo retorno fica como primeiro elemento do
 * conteúdo, com a seta antes do texto (N-010) e a mesma classe `.back-link`.
 * O destino é sempre explícito: nunca "uma posição atrás" sozinho, porque a
 * ficha de produto recebe tráfego direto de busca e de link compartilhado.
 */
export function BackLink({ to, label, preferred, preferredLabel }: BackLinkProps) {
  const href = preferred && preferred !== to ? preferred : to;
  return (
    <Link className="back-link" to={href}>
      <ArrowLeft size={17} aria-hidden="true" /> {preferred && preferred !== to ? (preferredLabel ?? label) : label}
    </Link>
  );
}
