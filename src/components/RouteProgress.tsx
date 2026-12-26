import { useEffect, useState } from 'react';
import { subscribeRouteLoad } from '../lib/routeLoad';

/** Atraso antes de admitir que a troca de rota está demorando. */
export const ROUTE_PROGRESS_DELAY_MS = 150;

/**
 * N-075 — resposta visual imediata à troca de rota.
 *
 * As páginas são carregadas sob demanda: o clique no menu pode levar mais que o
 * tempo em que o visitante acha que o site travou. A barra só aparece depois de
 * `ROUTE_PROGRESS_DELAY_MS` — navegação rápida não pisca — e some quando a
 * página termina de carregar.
 */
export function RouteProgress() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    const unsubscribe = subscribeRouteLoad((loading) => {
      if (loading) {
        // O aviso de início chega durante o render da página: aqui só se agenda.
        timer ??= window.setTimeout(() => setVisible(true), ROUTE_PROGRESS_DELAY_MS);
        return;
      }
      window.clearTimeout(timer);
      timer = undefined;
      setVisible(false);
    });
    return () => {
      unsubscribe();
      window.clearTimeout(timer);
    };
  }, []);

  return visible ? <div className="route-progress" role="progressbar" aria-label="Carregando a próxima página" /> : null;
}
