import { StrictMode, type ReactNode, lazy as reactLazy, Suspense, useEffect, useRef } from "react";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Layout } from "./components/Layout";
import { isRoutePublished } from "./lib/featureFlags";
import { RouteProgress } from "./components/RouteProgress";
import { trackRouteLoad } from "./lib/routeLoad";
import { RouteTransition } from "./components/RouteTransition";
import { RouteSkeleton } from "./components/RouteSkeleton";
import { RouteAnnouncer } from "./components/RouteAnnouncer";
import { MobileHomeGate } from "./components/MobileHomeGate";
import { AppErrorBoundary } from "./components/AppErrorBoundary";
import { reportChunkFailure } from "./lib/chunkFailure";
import { QuoteCartProvider } from "./context/QuoteCartContext";
import { CustomerAuthProvider } from "./context/CustomerAuthContext";
import { BrandKitProvider } from "./context/BrandKitContext";
import { LocalStateImport } from "./components/account/LocalStateImport";
import { redactAnalyticsUrl, redactSpeedInsightsUrl } from "./lib/analytics";
import { markSessionActivity, trackSessionStartOnce } from "./lib/session";
import { flushClientErrorQueue } from "./lib/clientErrorReporter";
import { rememberShareOrigin, trackShareLandingOnce } from "./lib/shareLanding";
import {
  browserScrollRestorationAdapter,
  loadScrollPositions,
  restoreScrollPosition,
  saveScrollPositions,
} from "./lib/scrollRestoration";

// N-075: todo chunk de página avisa a barra de progresso enquanto baixa.
const lazy: typeof reactLazy = (load) => reactLazy(() => trackRouteLoad(load()));

// Etapa 1 do plano de 20260917: HomePage era a única rota carregada de forma
// estática (import direto), arrastando QuoteDrawer/ConversationForm/
// CampaignFinder/lógica de catálogo para o chunk de entrada e estourando o
// orçamento de performance. Alinhada ao padrão lazy() de todas as outras rotas.
const FeedPage = lazy(() => import("./pages/FeedPage"));
const HomePage = lazy(() => import("./pages/HomePage"));
const CatalogPage = lazy(() => import("./pages/CatalogPage"));
const CatalogsPage = lazy(() => import("./pages/CatalogsPage"));
const CommemorativeDatesPage = lazy(() => import("./pages/CommemorativeDatesPage"));
const TrendsPage = lazy(() => import("./pages/TrendsPage"));
const QuizPage = lazy(() => import("./pages/QuizPage"));
const SwipePage = lazy(() => import("./pages/SwipePage"));
const DuelPage = lazy(() => import("./pages/DuelPage"));
const CampaignResultPage = lazy(() => import("./pages/CampaignResultPage"));
const ProductPage = lazy(() => import("./pages/ProductPage"));
const QuotePage = lazy(() => import("./pages/QuotePage"));
const QuoteSentPage = lazy(() => import("./pages/QuoteSentPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const ContactPage = lazy(() => import("./pages/ContactPage"));
const PrivacyPage = lazy(() => import("./pages/PrivacyPage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));
const CustomerLoginPage = lazy(() => import("./pages/CustomerLoginPage"));
const CustomerAccountPage = lazy(() => import("./pages/CustomerAccountPage"));
const CustomerQuotePage = lazy(() => import("./pages/CustomerQuotePage"));
const StudioPage = lazy(() => import("./pages/StudioPage"));
const AuthConfirmPage = lazy(() => import("./pages/AuthConfirmPage"));
const SetPasswordPage = lazy(() => import("./pages/SetPasswordPage"));
const SharedSelectionPage = lazy(() => import("./pages/SharedSelectionPage"));
const IdeaLandingPage = lazy(() => import("./pages/IdeaLandingPage"));
const IdeaIndexPage = lazy(() => import("./pages/IdeaIndexPage"));
// Z-270: tela de ideias com IA (backend em api/ideas.ts).
const IdeaAiPage = lazy(() => import("./pages/IdeaAiPage"));
const SiteMapPage = lazy(() => import("./pages/SiteMapPage"));
const KitBuilderPage = lazy(() => import("./pages/KitBuilderPage"));
const BackofficePage = lazy(() => import("./pages/BackofficePage"));
const ContactBackofficePage = lazy(() => import("./pages/ContactBackofficePage"));
// Mural 10049: com o cadastro livre fechado, o administrador cria o acesso do cliente.
const CustomerInvitesPage = lazy(() => import("./pages/CustomerInvitesPage"));
// Z-162: ferramenta interna de marcacao da area do logo, protegida por login.
const AreaMarkerPage = lazy(() => import("./pages/admin/AreaMarkerPage"));
// Z-189: leitor público e versão de impressão da revista compartilhada.
const MagazinePage = lazy(() => import("./pages/MagazinePage"));
const ApprovalPage = lazy(() => import("./pages/ApprovalPage"));
const ApprovalPrintPage = lazy(() => import("./pages/ApprovalPrintPage"));
const PresentPage = lazy(() => import("./pages/PresentPage"));
const MagazinePrintPage = lazy(() => import("./pages/MagazinePrintPage"));

function ScrollManager() {
  const { key, pathname } = useLocation();
  const initialRender = useRef(true);
  const previousPathname = useRef<string | null>(null);
  // N-019: parte do mapa gravado no armazenamento da sessão, para a posição
  // sobreviver a recarregar a página e a uma volta de fora do site.
  const positions = useRef(loadScrollPositions());
  useEffect(() => {
    // positions.current nunca é reatribuído (só mutado com set/delete), então
    // capturá-lo aqui é equivalente a lê-lo no cleanup — mas satisfaz a regra,
    // que não distingue esse Map estável de um ref de nó DOM reatribuível.
    const positionsMap = positions.current;
    const savedPosition = positionsMap.get(key);
    const pathChanged = previousPathname.current !== null && previousPathname.current !== pathname;
    // Atualizações locais de busca/filtro mudam a URL, mas não devem roubar foco
    // nem devolver a pessoa ao topo da mesma página.
    let cancelRestoration: (() => void) | undefined;
    if (previousPathname.current === null || pathChanged) {
      // 'instant': com html { scroll-behavior: smooth }, 'auto' anima, e qualquer focus() no meio interrompe a ida ao topo.
      if (savedPosition === undefined) window.scrollTo({ top: 0, behavior: "instant" });
      else
        cancelRestoration = restoreScrollPosition(savedPosition, browserScrollRestorationAdapter());
    }
    const cancelOnIntent = () => cancelRestoration?.();
    if (cancelRestoration) {
      window.addEventListener("wheel", cancelOnIntent, { passive: true, once: true });
      window.addEventListener("touchstart", cancelOnIntent, { passive: true, once: true });
      window.addEventListener("pointerdown", cancelOnIntent, { passive: true, once: true });
      window.addEventListener("keydown", cancelOnIntent, { once: true });
    }
    let frame: number | undefined;
    if (initialRender.current) {
      initialRender.current = false;
    } else if (pathChanged) {
      frame = window.requestAnimationFrame(() => {
        document.getElementById("conteudo")?.focus({ preventScroll: true });
      });
    }
    previousPathname.current = pathname;
    return () => {
      cancelRestoration?.();
      window.removeEventListener("wheel", cancelOnIntent);
      window.removeEventListener("touchstart", cancelOnIntent);
      window.removeEventListener("pointerdown", cancelOnIntent);
      window.removeEventListener("keydown", cancelOnIntent);
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      positionsMap.set(key, window.scrollY);
      // Mantém a memória de navegação curta sem crescer durante longas sessões.
      if (positionsMap.size > 40) positionsMap.delete(positionsMap.keys().next().value as string);
      saveScrollPositions(positionsMap);
    };
  }, [key, pathname]);
  return null;
}

// Exportado para o teste do contrato de acessibilidade (N-088): a região viva
// precisa ter texto, e isso se confere renderizando só este pedaço.
export function RouteFallback() {
  // N-088: a região tinha role="status" e três quadros vazios. `aria-label` em
  // elemento não interativo não é anunciado de forma confiável como conteúdo da
  // região viva, então o leitor de tela ouvia a troca de rota e não recebia
  // texto nenhum. O texto passa a existir de verdade, invisível; os três
  // quadros são decoração e saem da árvore de acessibilidade.
  return (
    <div className="route-fallback" role="status">
      <span className="sr-only">Carregando página…</span>
      <span aria-hidden="true" />
      <span aria-hidden="true" />
      <span aria-hidden="true" />
    </div>
  );
}

// Reseta o error boundary a cada troca de rota: se um lazy chunk falhar ao
// carregar, navegar para outra rota mostra a nova página em vez de manter
// a tela de erro global.
// N-077: a silhueta da espera segue a rota de destino; a localização é lida
// fora do roteador porque o fallback do Suspense fica acima de <Routes>.
function RouteSkeletonForLocation() {
  const { pathname } = useLocation();
  // N-078: a tela da rota anterior fica visível e esmaecida até a próxima estar
  // pronta; a silhueta surge por cima dela em vez de substituí-la.
  return (
    <RouteTransition pathname={pathname}>
      <RouteSkeleton pathname={pathname} />
    </RouteTransition>
  );
}

function RouteBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <AppErrorBoundary key={pathname} onError={reportChunkFailure}>
      {children}
    </AppErrorBoundary>
  );
}

// Z-019: `session_start` sai uma vez por sessão de aba (nova aba ou 30 min sem
// interação) e a atividade apenas alimenta o relógio da sessão — gravar a cada
// toque encheria o storage sem mudar o resultado.
function SessionStartTracker() {
  useEffect(() => {
    trackSessionStartOnce();
    // E140: erro capturado na visita anterior que n?o conseguiu sair (rede
    // fora) sai agora, e de novo quando a conex?o voltar.
    void flushClientErrorQueue();
    const onOnline = () => void flushClientErrorQueue();
    window.addEventListener("online", onOnline);
    const onActivity = () => markSessionActivity();
    document.addEventListener("pointerdown", onActivity, { passive: true });
    document.addEventListener("keydown", onActivity);
    return () => {
      document.removeEventListener("pointerdown", onActivity);
      document.removeEventListener("keydown", onActivity);
      window.removeEventListener("online", onOnline);
    };
  }, []);
  return null;
}

// Z-072: quem chega por link compartilhado conta a origem uma vez por sessão;
// o painel de UTM do Vercel s? existe no plano add-on.
function ShareLandingTracker() {
  const { search, pathname } = useLocation();
  useEffect(() => {
    // Z-224: a origem e o caminho do link ficam guardados para a nota do briefing.
    rememberShareOrigin(search, pathname);
    trackShareLandingOnce(search);
  }, [search, pathname]);
  return null;
}

export default function App() {
  return (
    <StrictMode>
      <BrowserRouter>
        <QuoteCartProvider>
          <CustomerAuthProvider>
            <BrandKitProvider>
              {/* Z-238: estado montado sem conta vira dado da conta no primeiro login. */}
              <LocalStateImport />
              <SessionStartTracker />
              <Analytics beforeSend={redactAnalyticsUrl} debug={false} />
              <SpeedInsights beforeSend={redactSpeedInsightsUrl} />
              <ShareLandingTracker />
              <ScrollManager />
              <RouteAnnouncer />
              {/* E-172: a barreira da rota fica dentro do layout, para que um erro
                de página não derrube menu e rodapé. */}
              <Layout>
                {/* N-075: barra no topo quando a troca de rota passa do limiar. */}
                <RouteProgress />
                {/* N-077: a espera mostra a silhueta da rota de destino. */}
                <Suspense fallback={<RouteSkeletonForLocation />}>
                  <RouteBoundary>
                    <Routes>
                      {/* Z-055: no celular com a flag ligada, a raiz é o feed. */}
                      <Route
                        path="/"
                        element={
                          <MobileHomeGate>
                            <HomePage />
                          </MobileHomeGate>
                        }
                      />
                      {/* Z-051: feed de tela cheia, um brinde por tela. */}
                      <Route path="/feed" element={<FeedPage />} />
                      <Route path="/catalogo" element={<CatalogPage />} />
                      <Route path="/catalogos" element={<CatalogsPage />} />
                      <Route path="/montar-kit" element={<KitBuilderPage />} />
                      <Route path="/datas-comemorativas" element={<CommemorativeDatesPage />} />
                      <Route path="/tendencias" element={<TrendsPage />} />
                      {isRoutePublished("/quiz") ? (
                        <Route path="/quiz" element={<QuizPage />} />
                      ) : null}
                      {isRoutePublished("/escolher") ? (
                        <Route path="/escolher" element={<SwipePage />} />
                      ) : null}
                      {/* Z-093: resultado da campanha compartilhado por link assinado. */}
                      <Route path="/campanha/:token" element={<CampaignResultPage />} />
                      <Route path="/duelo" element={<DuelPage />} />
                      <Route path="/produto/:identifier" element={<ProductPage />} />
                      <Route path="/orcamento" element={<QuotePage />} />
                      {/* N-014: confirmação do briefing com endereço próprio. */}
                      <Route path="/orcamento/enviado/:protocol" element={<QuoteSentPage />} />
                      <Route path="/selecoes/compartilhada" element={<SharedSelectionPage />} />
                      {/* Z-206: o token da aprovacao e o mesmo da selecao compartilhada. */}
                      <Route path="/aprovar/:token" element={<ApprovalPage />} />
                      <Route path="/aprovar/:token/imprimir" element={<ApprovalPrintPage />} />
                      <Route path="/revista/:token" element={<MagazinePage />} />
                      <Route path="/revista/:token/imprimir" element={<MagazinePrintPage />} />
                      {/* Z-290: pagina do presente aberta pelo QR do kit. */}
                      <Route path="/presente/:token" element={<PresentPage />} />
                      <Route path="/ideias" element={<IdeaIndexPage />} />
                      <Route path="/ideias/:topic" element={<IdeaLandingPage />} />
                      {isRoutePublished("/ideia") ? (
                        <Route path="/ideia" element={<IdeaAiPage />} />
                      ) : null}
                      <Route path="/sobre" element={<AboutPage />} />
                      <Route path="/contato" element={<ContactPage />} />
                      <Route path="/privacidade" element={<PrivacyPage />} />
                      <Route path="/mapa-do-site" element={<SiteMapPage />} />
                      <Route path="/entrar" element={<CustomerLoginPage />} />
                      <Route path="/auth/confirm" element={<AuthConfirmPage />} />
                      <Route path="/definir-senha" element={<SetPasswordPage />} />
                      <Route path="/minha-conta" element={<CustomerAccountPage />} />
                      <Route path="/minha-conta/orcamentos/:id" element={<CustomerQuotePage />} />
                      {/* Z-240: estúdio da marca — logo, fundo branco e paleta sem sair do navegador. */}
                      {isRoutePublished("/estudio") ? (
                        <Route path="/estudio" element={<StudioPage />} />
                      ) : null}
                      <Route path="/admin/orcamentos" element={<BackofficePage />} />
                      <Route path="/admin/contatos" element={<ContactBackofficePage />} />
                      <Route path="/admin/convites" element={<CustomerInvitesPage />} />
                      {/* Z-162: marca a area do logo sobre a foto; noindex + login de cliente (mesma guarda do backoffice). */}
                      <Route path="/admin/marcar-area" element={<AreaMarkerPage />} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                  </RouteBoundary>
                </Suspense>
              </Layout>
            </BrandKitProvider>
          </CustomerAuthProvider>
        </QuoteCartProvider>
      </BrowserRouter>
    </StrictMode>
  );
}
