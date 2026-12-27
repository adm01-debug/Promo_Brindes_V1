import { lazy, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { featureFlagEnabled } from '../lib/featureFlags';
import { useIsMobileViewport } from '../lib/useIsMobileViewport';
import { resolveClassicMode } from '../lib/feedClassic';
import { trackRouteLoad } from '../lib/routeLoad';
// Lazy para o feed não entrar no chunk de entrada da home: só quem abre a porta paga.
const FeedPage = lazy(() => trackRouteLoad(import('../pages/FeedPage')));

/**
 * Z-055: a raiz é a home em qualquer tela; no celular, com `VITE_FEED_MOBILE`
 * ligada, é o feed. Duas leituras já existentes (Z-007 e Z-012), e a home
 * continua montando exatamente como antes quando a porta está fechada — por
 * isso o snapshot da home atual não muda.
 *
 * O feed da raiz emite o `Seo` da home (`asHome`): a Googlebot rastreia com
 * viewport de celular e não pode encontrar `noindex` na página inicial.
 */
export function MobileHomeGate({ children }: { children: ReactNode }) {
  const isMobile = useIsMobileViewport();
  const location = useLocation();
  // Z-080: `?classico=1` grava a escolha por 7 dias e a home classica volta para
  // quem pediu o site de sempre ? em qualquer celular, com a flag ligada.
  const classic = resolveClassicMode(location.search);
  if (classic || !featureFlagEnabled('feedMobile') || !isMobile) return <>{children}</>;
  return <FeedPage asHome />;
}
