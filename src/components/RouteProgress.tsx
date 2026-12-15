import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

/** Atraso antes de admitir que a troca de rota está demorando. */
export const ROUTE_PROGRESS_DELAY_MS = 150;

/**
 * N-075 — resposta visual imediata à troca de rota.
 *
 * As páginas são carregadas sob demanda: o clique no menu pode levar mais que o
 * tempo em que o visitante acha que o site travou. A barra só aparece depois de
 * `ROUTE_PROGRESS_DELAY_MS` — navegação rápida não pisca — e some ao trocar a rota.
 */
export function RouteProgress() {
  const { pathname } = useLocation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(false);
    const timer = window.setTimeout(() => setVisible(true), ROUTE_PROGRESS_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return visible ? <div className="route-progress" role="progressbar" aria-label="Carregando a próxima página" /> : null;
}
