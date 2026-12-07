import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * N-078 — continuidade entre telas.
 *
 * Enquanto a próxima rota carrega, a silhueta da página aparece por cima do
 * conteúdo anterior, que continua no lugar e só esmaece. Sem trocar a tela por
 * um vazio, a navegação deixa de ter salto de layout a cada clique no menu.
 * A classe e a animação ficam no CSS, que respeita `prefers-reduced-motion`.
 */
export function RouteTransition({ children, pathname }: { children: ReactNode; pathname?: string }) {
  const location = useLocation();
  return (
    <div className="route-transition" aria-busy="true" data-route={pathname ?? location.pathname}>
      {children}
    </div>
  );
}
