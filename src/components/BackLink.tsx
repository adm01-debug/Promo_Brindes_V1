import { ArrowLeft } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { trackFunnelEvent } from '../lib/analytics';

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
 * conteúdo, com a seta antes do texto (N-010, N-026) e a mesma classe
 * `.back-link` com 44 px de altura (N-025). N-024: o rótulo nomeia o destino
 * ("Voltar aos resultados", "Voltar ao kit"), nunca só "Voltar".
 * N-027: uso medido por `navigation_return_used`.
 * O destino é sempre explícito: nunca "uma posição atrás" sozinho, porque a
 * ficha de produto recebe tráfego direto de busca e de link compartilhado.
 */
export function BackLink({ to, label, preferred, preferredLabel }: BackLinkProps) {
  const location = useLocation();
  const href = preferred && preferred !== to ? preferred : to;
  const text = preferred && preferred !== to ? (preferredLabel ?? label) : label;
  // N-027: origem e destino passam pelo redutor de rota do analytics.
  const record = () => trackFunnelEvent('navigation_return_used', { origin: location.pathname, destination: href });
  return (
    <Link className="back-link" to={href} onClick={record}>
      <ArrowLeft size={17} aria-hidden="true" /> {text}
    </Link>
  );
}
