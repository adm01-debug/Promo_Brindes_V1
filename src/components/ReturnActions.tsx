import { ArrowLeft, Compass } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { trackFunnelEvent, trackNavigationUsed } from '../lib/analytics';

interface ReturnActionsProps {
  /** Saída fixa, sempre presente (ex.: catálogo). */
  fallbackTo: string;
  fallbackLabel: string;
  /** N-024: nomeia o destino do retorno; "Voltar" fica só para destino desconhecido. */
  backLabel?: string;
}

/**
 * N-009 — saída das telas de "não encontrado". O "voltar" aparece só quando
 * existe entrada anterior dentro do site (`location.key !== 'default'`): quem
 * chegou por link externo cai direto na saída fixa, em vez de sair do site.
 * N-010 — a seta à esquerda é sempre voltar; a bússola é sempre "ir para".
 * N-024 — o retorno diz para onde leva ("Voltar aos resultados"); quando o
 * destino de origem não é conhecido, o rótulo é só "Voltar".
 */
export function ReturnActions({ fallbackTo, fallbackLabel, backLabel }: ReturnActionsProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const canGoBack = location.key !== 'default';

  return (
    <nav className="return-actions" aria-label="Caminhos a partir daqui">
      {canGoBack && (
        <button
          className="button button--outline"
          type="button"
          onClick={() => {
            // N-027: o "voltar" aqui é o histórico do navegador, não um destino nomeado.
            trackNavigationUsed('back', fallbackTo);
            void navigate(-1);
          }}
        >
          <ArrowLeft size={17} aria-hidden="true" /> {backLabel ?? 'Voltar'}
        </button>
      )}
      <Link className="button button--dark" to={fallbackTo} onClick={() => trackFunnelEvent('navigation_return_used', { origin: location.pathname, destination: fallbackTo })}>
        <Compass size={17} aria-hidden="true" /> {fallbackLabel}
      </Link>
    </nav>
  );
}
