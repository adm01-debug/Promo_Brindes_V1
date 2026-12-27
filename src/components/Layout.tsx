import { Menu, MessageCircle, Phone, Search, ShoppingBag, UserRound, X } from 'lucide-react';
import { type FormEvent, type MouseEvent as ReactMouseEvent, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuoteCart } from '../context/quoteCart';
import { trackFunnelEvent, trackNavigationUsed, type OverlayCloseVia } from '../lib/analytics';
import { useCategories } from '../lib/hooks';
import { CUSTOMER_AREA_LABEL, NAV_TASKS, QUOTE_PAGE_LABEL, isCurrentNavPath, navItems, navSectionsForTask, navTaskByPath } from '../lib/navigation';
import { hasSiteAuthConfiguration } from '../lib/siteSupabaseConfig';
import { BackToTop } from './BackToTop';
import { GiftLoversSignature } from './GiftLoversSignature';
import { OverlayCloseButton } from './OverlayCloseButton';
import { PrefetchLink } from './PrefetchLink';
import { ProgressTrail } from './ProgressTrail';
import { QuoteDrawer } from './QuoteDrawer';
import { SearchAutocomplete } from './SearchAutocomplete';
import { buildDefaultWhatsAppHref } from '../lib/whatsappContact';
import { COMMERCIAL_HOURS, COMMERCIAL_PHONE_DISPLAY, commercialPhoneHref } from '../lib/contactChannels';
import { CONTACT_EMAIL, contactEmailHref } from '../lib/contactEmail';
import { useOnlineStatus } from '../lib/useOnlineStatus';
import { useOverlayHistory } from '../lib/useOverlayHistory';
import { useDialogLayer } from '../lib/dialogLayer';
import { useBackgroundInert } from '../lib/useBackgroundInert';
import { quoteLinkState } from '../lib/quoteOrigin';
import { SITE_MAP_PATH } from '../../shared/siteMap';

const socialLinks = [
  { network: 'instagram', label: 'Instagram', href: 'https://instagram.com/promobrindesBR' },
  { network: 'facebook', label: 'Facebook', href: 'https://facebook.com/PromoBrindesBR' },
  { network: 'pinterest', label: 'Pinterest', href: 'https://br.pinterest.com/ppromobrindes/' },
  { network: 'youtube', label: 'YouTube', href: 'https://youtube.com/channel/UCqITISXs4OioGbSEVVRGaMw' },
] as const;

function SocialIcon({ network }: { network: typeof socialLinks[number]['network'] }) {
  if (network === 'instagram') return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.7" r="1" className="footer-social__dot" /></svg>;
  if (network === 'facebook') return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 21v-8h2.8l.42-3H14V8.1c0-.87.25-1.46 1.5-1.46h1.6V3.95c-.28-.04-1.23-.12-2.34-.12-2.32 0-3.91 1.41-3.91 4.01V10H8.22v3h2.63v8H14Z" /></svg>;
  if (network === 'pinterest') return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5a8.5 8.5 0 0 0-3.1 16.42c-.07-1.4-.01-3.08.36-4.65l1.15-4.88s-.29-.58-.29-1.44c0-1.35.78-2.36 1.75-2.36.83 0 1.23.62 1.23 1.37 0 .84-.53 2.09-.8 3.25-.23.97.49 1.77 1.45 1.77 1.74 0 2.92-2.23 2.92-4.87 0-2.01-1.35-3.52-3.81-3.52-2.77 0-4.5 2.07-4.5 4.38 0 .8.24 1.37.61 1.81.17.2.19.29.13.53l-.19.76c-.06.24-.25.33-.46.24-1.7-.69-2.49-2.54-2.49-4.62 0-3.43 2.88-7.55 8.59-7.55 4.59 0 7.61 3.32 7.61 6.89 0 4.71-2.62 8.23-6.48 8.23-1.3 0-2.52-.7-2.94-1.48l-.79 3.12c-.47 1.72-1.37 3.44-2.2 4.78.66.19 1.35.3 2.07.3A8.5 8.5 0 0 0 12 3.5Z" /></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.6 7.2a3 3 0 0 0-2.1-2.12C17.65 4.58 12 4.58 12 4.58s-5.65 0-7.5.5A3 3 0 0 0 2.4 7.2C1.9 9.06 1.9 12 1.9 12s0 2.94.5 4.8a3 3 0 0 0 2.1 2.12c1.85.5 7.5.5 7.5.5s5.65 0 7.5-.5a3 3 0 0 0 2.1-2.12c.5-1.86.5-4.8.5-4.8s0-2.94-.5-4.8ZM9.95 15.1V8.9L15.4 12l-5.45 3.1Z" /></svg>;
}

export function Layout({ children }: { children: ReactNode }) {
  const cart = useQuoteCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  // A limpeza total parte do painel de seleção; o foco volta para o botão que a
  // disparou (onde quer que ele esteja) ao desfazer ou fechar o aviso.
  const clearTriggerRef = useRef<HTMLButtonElement | null>(null);
  const clearNoticeActionRef = useRef<HTMLButtonElement>(null);
  const [menuMaxHeight, setMenuMaxHeight] = useState('');
  // N-036/N-050: o painel do menu para exatamente no fim da janela, medido, para os últimos links rolarem dentro dele em tela baixa; abrir o menu fecha o painel de seleção.
  const [search, setSearch] = useState('');
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileNavRef = useRef<HTMLDivElement>(null);
  // N-125: o fechar do painel é a primeira parada de tabulação dentro do diálogo.
  const menuCloseRef = useRef<HTMLButtonElement>(null);
  const catalogProfileNavigationRef = useRef<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const categories = useCategories();
  const customerAreaEnabled = hasSiteAuthConfiguration();
  const online = useOnlineStatus();
  const catalogParams = new URLSearchParams(location.search);

  function isNavItemActive(item: typeof navItems[number]) {
    if (item.to === '/catalogo') return location.pathname === '/catalogo' && !catalogParams.get('perfil');
    if (item.catalogQuery) return location.pathname === '/catalogo' && catalogParams.get('perfil') === item.to.split('perfil=')[1];
    return location.pathname === item.to;
  }

  // N-052: o item de menu marca a seção inteira, não só a rota raiz — a ficha de produto
  // conta como Produtos, o detalhe do orçamento como área do cliente e as landings
  // de ideias como o caminho de ideias.
  function navSectionFor(pathname: string) {
    if (pathname === '/catalogo' || pathname.startsWith('/produto/')) return '/catalogo';
    if (pathname.startsWith('/catalogos')) return '/catalogos';
    if (pathname.startsWith('/datas-comemorativas')) return '/datas-comemorativas';
    if (pathname.startsWith('/tendencias')) return '/tendencias';
    if (pathname.startsWith('/quiz')) return '/quiz';
    if (pathname.startsWith('/escolher')) return '/escolher';
    if (pathname.startsWith('/montar-kit')) return '/montar-kit';
    // N-065: o índice e as landings são a mesma seção do menu.
    if (pathname === '/ideias' || pathname.startsWith('/ideias/')) return '/ideias';
    if (pathname.startsWith('/sobre')) return '/sobre';
    if (pathname.startsWith('/contato')) return '/contato';
    return null;
  }

  const activeSection = navSectionFor(location.pathname);

  function isSectionActive(item: typeof navItems[number]) {
    if (isNavItemActive(item)) return true;
    if (item.to === '/catalogo' && !catalogParams.get('perfil')) return activeSection === '/catalogo';
    if (item.catalogQuery || item.to === '/catalogo') return false;
    return activeSection === item.to;
  }

  function rememberCatalogProfileNavigation(event: ReactMouseEvent<HTMLAnchorElement>, catalogQuery?: boolean) {
    // `onClick` cobre ativações primárias (mouse, toque e teclado). Aqui
    // excluímos somente os modificadores/targets que o React Router deixa o
    // navegador abrir fora da aba atual.
    const opensInCurrentTab = !event.metaKey
      && !event.ctrlKey
      && !event.shiftKey
      && !event.altKey
      && event.currentTarget.target !== '_blank';
    catalogProfileNavigationRef.current = catalogQuery && opensInCurrentTab
      ? `${event.currentTarget.pathname}${event.currentTarget.search}`
      : null;
  }

  // N-034: nunca duas sobreposições modais ao mesmo tempo. Abrir o painel de
  // seleção (por exemplo, ao adicionar um item) fecha o menu do celular.
  // O fechamento acontece durante a renderização, e não num efeito, para cair
  // no mesmo commit em que o painel abre: o React roda todas as limpezas antes
  // dos efeitos novos, então a trava de rolagem do menu é desfeita antes de o
  // painel guardar o overflow. Num efeito, o painel guardaria o 'hidden' do
  // menu e a página ficaria sem rolagem depois de fechá-lo.
  const [drawerWasOpen, setDrawerWasOpen] = useState(cart.drawerOpen);
  if (cart.drawerOpen !== drawerWasOpen) {
    setDrawerWasOpen(cart.drawerOpen);
    if (cart.drawerOpen) setMenuOpen(false);
  }

  useEffect(() => {
    setMenuOpen(false);
    setSearch(catalogParams.get('q') || '');
    let resultsFrame = 0;
    const expectedDestination = catalogProfileNavigationRef.current;
    const currentDestination = `${location.pathname}${location.search}`;
    if (expectedDestination === currentDestination && location.pathname === '/catalogo' && catalogParams.get('perfil')) {
      // A navegação por perfil pode acontecer dentro da própria rota do
      // catálogo. Nesse caso o navegador preserva a posição anterior (até o
      // rodapé no menu móvel), então reposicionamos explicitamente o começo
      // dos resultados depois que a nova query foi renderizada.
      resultsFrame = window.requestAnimationFrame(() => {
        // O primeiro frame consolida o fechamento do menu (e a restauração do
        // overflow do body); o segundo evita que essa restauração reverta o
        // reposicionamento em navegadores móveis.
        resultsFrame = window.requestAnimationFrame(() => {
          document.getElementById('catalog-results-title')?.scrollIntoView({ block: 'start', behavior: 'auto' });
        });
      });
    }
    catalogProfileNavigationRef.current = null;
    // catalogParams é recomputado a cada render (new URLSearchParams nunca é
    // referencialmente estável); location.search é a string da qual ele deriva
    // por completo, e já está na lista. Incluir catalogParams faria este efeito
    // rodar a cada render do Layout, fechando o menu e resetando a busca sem
    // relação com navegação real.
    return () => window.cancelAnimationFrame(resultsFrame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, location.search]);

  // N-128/N-028: a altura do cabeçalho no CSS é uma estimativa; em zoom ou com
  // texto maior ela não bate com a barra fixa, e a âncora deixa de parar no lugar
  // certo. Publicamos a medida real em `--header-measured`, usada pelo deslocamento
  // de rolagem e pelas colunas fixas.
  useEffect(() => {
    const header = headerRef.current;
    if (!header || typeof ResizeObserver === 'undefined') return;
    const publish = () => {
      const height = Math.round(header.getBoundingClientRect().height);
      if (height > 0) document.documentElement.style.setProperty('--header-measured', `${height}px`);
    };
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(header);
    window.addEventListener('resize', publish);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', publish);
    };
  }, []);

  // N-182: o teclado virtual não encolhe a janela de layout no iOS nem no Android, então
  // o rodapé do painel de seleção saía da tela. Publicamos a altura da janela visual em
  // `--app-viewport-height`, usada pelo fundo e pelo painel; sem `visualViewport` o estilo
  // continua caindo em `100dvh`.
  useEffect(() => {
    const root = document.documentElement;
    const measure = () => {
      const height = Math.round(window.visualViewport?.height ?? window.innerHeight);
      if (height > 0) root.style.setProperty('--app-viewport-height', `${height}px`);
    };
    measure();
    window.addEventListener('resize', measure);
    window.visualViewport?.addEventListener('resize', measure);
    window.visualViewport?.addEventListener('scroll', measure);
    return () => {
      window.removeEventListener('resize', measure);
      window.visualViewport?.removeEventListener('resize', measure);
      window.visualViewport?.removeEventListener('scroll', measure);
    };
  }, []);

  useEffect(() => {
    const remember = (event: FocusEvent) => {      const trigger = (event.target as Element | null)?.closest?.('button');
      if (trigger) clearTriggerRef.current = trigger as HTMLButtonElement;
    };
    document.addEventListener('focusin', remember);
    return () => document.removeEventListener('focusin', remember);
  }, []);

  // N-129 (WCAG 2.2.1, equivalente a N-039): o aviso só tem ação de desfazer, então a
  // limpeza total não se descarta sozinha nem em silêncio para o teclado. Os outros
  // avisos seguem expirando depois do piso de 10 s.
  useEffect(() => {
    if (!cart.canUndoClear) return;
    const frame = window.requestAnimationFrame(() => clearNoticeActionRef.current?.focus({ preventScroll: true }));
    return () => window.cancelAnimationFrame(frame);
  }, [cart.canUndoClear]);
  useEffect(() => {
    if (cart.canUndoClear) return;
    clearTriggerRef.current?.focus?.({ preventScroll: true });
  }, [cart.canUndoClear]);

  // N-029: no celular, o gesto de voltar fecha o menu em vez de sair da página.
  useOverlayHistory(menuOpen, () => closeMobileNav('navigation'));
  useBackgroundInert(menuOpen || cart.drawerOpen);

  // N-035: fechar pelo fundo devolve o foco ao botão do menu, como Escape.
  // N-192: o menu do celular é sobreposição; a via de fechamento vem do clique.
  const closeMobileNav = useCallback((via: OverlayCloseVia = 'close_button') => {
    if (menuOpen) trackFunnelEvent('overlay_closed', { overlay: 'mobile_menu', via });
    setMenuOpen(false);
    menuButtonRef.current?.focus();
  }, [menuOpen]);
  const toggleMobileNav = useCallback(() => {
    if (menuOpen) return closeMobileNav('close_button');
    setMenuOpen(true);
    trackFunnelEvent('overlay_opened', { overlay: 'mobile_menu', trigger: 'header' });
  }, [closeMobileNav, menuOpen]);

  // N-128: a altura máxima do painel acompanha a barra do navegador e o teclado.
  useEffect(() => {
    if (!menuOpen) return;
    const measure = () => {
      const bar = headerRef.current?.firstElementChild as HTMLElement | null;
      const top = (bar ?? headerRef.current)?.getBoundingClientRect().bottom ?? 0;
      setMenuMaxHeight(`${Math.max(0, Math.round(window.innerHeight - top))}px`);
    };
    measure();
    window.addEventListener('resize', measure);
    window.visualViewport?.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('resize', measure);
      window.visualViewport?.removeEventListener('resize', measure);
    };
  }, [menuOpen]);

  // N-032: escape, trava de rolagem e armadilha de foco vêm do mesmo lugar para
  // todas as sobreposições; o menu só diz o que é dele (foco no campo de busca e
  // o fechamento por escape com a via certa).
  useDialogLayer({
    open: menuOpen,
    layerRef: mobileNavRef,
    onEscape: () => closeMobileNav('escape'),
    focusOnOpen: () => window.requestAnimationFrame(() => mobileNavRef.current?.querySelector<HTMLInputElement>('input')?.focus()),
    focusable: 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    // O foco volta pelo `closeMobileNav` (botão do cabeçalho); devolver de novo
    // aqui competiria com ele na troca de rota.
    onClosedFocus: () => undefined,
  });

  // N-195: o rodapé é a navegação de quem já leu a página; sem isto o clique
  // saía sem superfície e o funil não distinguia topo de rodapé.
  const footerNav = (to: string) => ({ onClick: () => trackNavigationUsed('footer', to) });

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    closeMobileNav();
    const value = search.trim();
    trackFunnelEvent('search_started', { source: 'header', query_length: value.length, suggestion: false });
    void navigate(value ? `/catalogo?q=${encodeURIComponent(value)}` : '/catalogo');
  };

  return (
    <div className={`site-shell${cart.drawerOpen ? ' is-drawer-open' : ''}`}>
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      {!online && (
        <div className="offline-banner" role="status" aria-live="polite">
          <strong>Você está sem conexão.</strong> A seleção e o rascunho do orçamento continuam salvos neste navegador; envie quando a internet voltar.
        </div>
      )}
      <aside className="utility-bar" aria-label="Atendimento rápido">
        <div className="container utility-bar__inner">
          <span><i aria-hidden="true" /> Estratégia de marca em forma de presente</span>
          <div className="utility-bar__actions">{customerAreaEnabled && <Link to="/minha-conta"><UserRound size={14} /> {CUSTOMER_AREA_LABEL}</Link>}<a className="utility-bar__urgent" href={commercialPhoneHref()} title={`Briefing urgente? ${COMMERCIAL_HOURS.charAt(0).toUpperCase()}${COMMERCIAL_HOURS.slice(1)}`}>Briefing urgente? {COMMERCIAL_PHONE_DISPLAY} · seg–sex, 9h–18h</a><a href={buildDefaultWhatsAppHref()} target="_blank" rel="noopener noreferrer" onClick={() => trackFunnelEvent('whatsapp_opened', { placement: 'utility' })}>WhatsApp</a></div>
        </div>
      </aside>
      <header ref={headerRef} className="site-header">
        <div className="container site-header__inner">
          <Link to="/" className="brand" aria-label="Promo Brindes — início">
            <img src="/brand/promo-brindes-logo-v2-800.webp" srcSet="/brand/promo-brindes-logo-v2-400.webp 400w, /brand/promo-brindes-logo-v2-800.webp 800w" sizes="132px" width="800" height="420" alt="Promo Brindes" decoding="async" />
          </Link>
          <nav className="desktop-nav" aria-label="Navegação principal">
            {navItems.map((item) => {
              const active = isSectionActive(item);
              // N-065: `data-short-label` é o rótulo usado abaixo de 1360px, onde o
              // cabeçalho não caberia com o nome completo. O nome acessível não
              // muda: o texto completo continua no DOM, acessível a leitor de tela.
              return <PrefetchLink key={item.to} to={item.to} className={`nav-link ${active ? 'nav-link--active' : ''}`} aria-current={active ? 'page' : undefined} data-short-label={item.shortLabel} onClick={(event) => { rememberCatalogProfileNavigation(event, item.catalogQuery); trackNavigationUsed('header', item.to); }}><span>{item.label}</span></PrefetchLink>;
            })}
          </nav>
          <SearchAutocomplete
            variant="header"
            inputId="header-search"
            label="Buscar no catálogo"
            value={search}
            placeholder="Camiseta, kit, squeeze, tech…"
            categories={categories.data}
            onChange={setSearch}
            onSubmit={(value) => { trackFunnelEvent('search_started', { source: 'header', query_length: value.length, suggestion: false }); void navigate(value ? `/catalogo?q=${encodeURIComponent(value)}` : '/catalogo'); }}
            onSelect={(suggestion) => {
              trackFunnelEvent('search_started', { source: 'header', query_length: suggestion.value.length, suggestion: true });
              void navigate(suggestion.kind === 'category' && suggestion.categoryId ? `/catalogo?categorias=${suggestion.categoryId}&nome=${encodeURIComponent(suggestion.label)}` : `/catalogo?q=${encodeURIComponent(suggestion.value)}`);
            }}
          />
          {/* N-107: no celular o botão fica sempre visível; sem itens entra em estado educativo e reduzido. */}
          <button className={`selection-button${cart.itemCount === 0 ? ' selection-button--empty' : ''}`} type="button" aria-haspopup="dialog" onClick={() => cart.setDrawerOpen(true, 'header')}>
            <ShoppingBag size={20} />
            <span className="selection-button__label">Minha seleção</span>
            <span className="selection-button__count" aria-hidden="true">{cart.itemCount}</span>
            <span className="sr-only">{cart.itemCount} {cart.itemCount === 1 ? 'produto' : 'produtos'} · Abrir seleção</span>
          </button>
          <button ref={menuButtonRef} className="menu-button" type="button" aria-haspopup="dialog" onClick={toggleMobileNav} aria-expanded={menuOpen} aria-controls="mobile-navigation" aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}>
            {menuOpen ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
        {menuOpen && (
          <>
            {/* N-035: fundo escurecido com o mesmo gesto das outras sobreposições — toque fora fecha. */}
            <div className="mobile-nav-backdrop" aria-hidden="true" onClick={() => closeMobileNav('backdrop')} />
            <div ref={mobileNavRef} id="mobile-navigation" className="mobile-nav" style={menuMaxHeight ? { ['--menu-max' as string]: menuMaxHeight } : undefined} role="dialog" aria-modal="true" aria-labelledby="mobile-nav-title">
              {/* N-125: o painel se declara modal, então tem título (nome do diálogo) e botão de fechar como
                  primeira parada do teclado, em vez de depender do botão do cabeçalho, que fica fora da armadilha. */}
              <div className="mobile-nav__header">
                <h2 id="mobile-nav-title">Menu de navegação</h2>
                <OverlayCloseButton ref={menuCloseRef} onClick={() => closeMobileNav('close_button')} aria-label="Fechar menu" />
              </div>
              <form className="mobile-search" role="search" onSubmit={submitSearch}>
                <label className="sr-only" htmlFor="mobile-search">Buscar no catálogo</label>
                <Search size={18} />
                <input id="mobile-search" type="search" enterKeyHint="search" autoCorrect="off" autoCapitalize="off" spellCheck={false} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Qual é a ideia?" />
                <button type="submit">Buscar</button>
              </form>
              <nav aria-label="Navegação móvel">
                {/* Z-104: no celular o menu tambem agrupa por tarefa. Os destinos sao
                    os mesmos do cabecalho; o titulo de cada grupo diz para que serve. */}
                {NAV_TASKS.map((task) => {
                  const itens = navItems.filter((item) => navTaskByPath[item.to] === task.id);
                  if (itens.length === 0) return null;
                  return (
                    <div key={task.id} className="mobile-nav__task">
                      <p className="mobile-nav__task-label">{task.label}</p>
                      {itens.map((item) => {
                        const active = isSectionActive(item);
                        // N-060: o item ativo do menu de celular e marcado por aria-current (regra em styles.css).
                        // N-104: mesma expressao de estado ativo do desktop, com a classe base
                        // para o indicador vertical da lista (barra a esquerda).
                        return <PrefetchLink key={item.to} to={item.to} className={`nav-link ${active ? 'nav-link--active' : ''}`} aria-current={active ? 'page' : undefined} onClick={(event) => { rememberCatalogProfileNavigation(event, item.catalogQuery); trackNavigationUsed('mobile_menu', item.to); closeMobileNav('action'); }}>{item.label}</PrefetchLink>;
                      })}
                    </div>
                  );
                })}
                <Link to="/orcamento" state={quoteLinkState(location)} aria-current={location.pathname.startsWith('/orcamento') ? 'page' : undefined} onClick={() => closeMobileNav('action')}>{QUOTE_PAGE_LABEL}</Link>
                {customerAreaEnabled && <Link to="/minha-conta" aria-current={location.pathname.startsWith('/minha-conta') ? 'page' : undefined} onClick={() => closeMobileNav('action')}>{CUSTOMER_AREA_LABEL}</Link>}
              </nav>
              {/* N-113: telefone e WhatsApp continuam acessíveis no celular, no fim do menu. */}
              <div className="mobile-nav-contact">
                <a href={commercialPhoneHref()} title={`Briefing urgente? ${COMMERCIAL_HOURS}`} onClick={() => closeMobileNav('action')}><Phone size={18} aria-hidden="true" /> {COMMERCIAL_PHONE_DISPLAY}</a>
                <a href={buildDefaultWhatsAppHref()} target="_blank" rel="noopener noreferrer" onClick={() => { trackFunnelEvent('whatsapp_opened', { placement: 'mobile_menu' }); closeMobileNav('action'); }}><MessageCircle size={18} aria-hidden="true" /> WhatsApp</a>
              </div>
            </div>
          </>
        )}
      </header>

      {/* Z-108: progresso ideia → seleção → kit → briefing, com frase calculada das categorias reais. */}
      {/* Z-290: quem abre o QR do presente não está comprando; a barra do orçamento fica fora. */}
      {location.pathname.startsWith('/presente/') ? null : <ProgressTrail items={cart.items} campaign={cart.campaign} categories={categories.data} />}

      <main id="conteudo" tabIndex={-1}>{children}</main>
      {/* N-064: atalho de volta ao topo, fora do fluxo para não deslocar a leitura. */}
      <BackToTop />

      <footer className="site-footer">
        <div className="container footer-grid">
          <div className="footer-brand">
            <img src="/brand/promo-brindes-logo-v2-800.webp" srcSet="/brand/promo-brindes-logo-v2-400.webp 400w, /brand/promo-brindes-logo-v2-800.webp 800w" sizes="180px" width="800" height="420" alt="Promo Brindes" loading="lazy" decoding="async" />
            <p>Brindes que viram parte da cultura — não mais um item esquecido na gaveta.</p>
            <GiftLoversSignature variant="footer" />
          </div>
          {/* Z-104: o rodape agrupa por tarefa, nao por estrutura. Todo destino
              que ja existia continua aqui; muda so o cabecalho que o explica. */}
          {NAV_TASKS.filter((task) => task.id !== 'falar').map((task) => (
            <div key={task.id}>
              <h2>{task.label}</h2>
              {navSectionsForTask(task.id).map((section) => <Link key={section.to} to={section.to} aria-current={isCurrentNavPath(location.pathname, section.to) ? 'page' : undefined} {...footerNav(section.to)}>{section.label}</Link>)}
              {task.id === 'apresentar' && <>
                <Link to="/ideias/onboarding" aria-current={isCurrentNavPath(location.pathname, '/ideias/onboarding') ? 'page' : undefined} {...footerNav('/ideias/onboarding')}>Onboarding</Link>
                <Link to="/ideias/eventos" aria-current={isCurrentNavPath(location.pathname, '/ideias/eventos') ? 'page' : undefined} {...footerNav('/ideias/eventos')}>Eventos</Link>
                <Link to="/ideias/clientes-vip" aria-current={isCurrentNavPath(location.pathname, '/ideias/clientes-vip') ? 'page' : undefined} {...footerNav('/ideias/clientes-vip')}>Clientes e parceiros</Link>
                <Link to="/ideias/sustentaveis" aria-current={isCurrentNavPath(location.pathname, '/ideias/sustentaveis') ? 'page' : undefined} {...footerNav('/ideias/sustentaveis')}>Menor impacto</Link>
              </>}
            </div>
          ))}
          <div>
            <h2>Falar com a gente</h2>
            {/* N-106: institucionais vivem so aqui agora que sairam do topo. */}
            <Link to="/orcamento" state={quoteLinkState(location)} aria-current={isCurrentNavPath(location.pathname, '/orcamento') ? 'page' : undefined} {...footerNav('/orcamento')}>{QUOTE_PAGE_LABEL}</Link>
            {customerAreaEnabled && <Link to="/minha-conta" aria-current={isCurrentNavPath(location.pathname, '/minha-conta') ? 'page' : undefined} {...footerNav('/minha-conta')}>{CUSTOMER_AREA_LABEL}</Link>}
            <Link to="/sobre" aria-current={isCurrentNavPath(location.pathname, '/sobre') ? 'page' : undefined} {...footerNav('/sobre')}>Como funciona</Link>
            <Link to="/contato" aria-current={isCurrentNavPath(location.pathname, '/contato') ? 'page' : undefined} {...footerNav('/contato')}>Contato</Link>
            <Link to="/privacidade" aria-current={isCurrentNavPath(location.pathname, '/privacidade') ? 'page' : undefined} {...footerNav('/privacidade')}>Privacidade</Link>
          </div>
          <div>
            <h2>Vamos conversar?</h2>
            <a href={commercialPhoneHref()}>{COMMERCIAL_PHONE_DISPLAY}</a>
            <a href={contactEmailHref()}>{CONTACT_EMAIL}</a>
            <a href={buildDefaultWhatsAppHref()} target="_blank" rel="noopener noreferrer" onClick={() => trackFunnelEvent('whatsapp_opened', { placement: 'footer' })}>WhatsApp</a>
            <span>São Paulo · SP</span>
          </div>
        </div>
        <div className="footer-social">
          <div className="container footer-social__inner">
            <p><strong>Acompanhe a Promo.</strong><span>Ideias, bastidores e tendências para a sua próxima campanha.</span></p>
            <nav aria-label="Redes sociais da Promo Brindes">
              {socialLinks.map((social) => <a key={social.network} href={social.href} target="_blank" rel="noopener noreferrer" aria-label={`Promo Brindes no ${social.label}`} onClick={() => trackFunnelEvent('social_link_opened', { network: social.network })}><SocialIcon network={social.network} /><span className="sr-only">{social.label}</span></a>)}
            </nav>
          </div>
        </div>
        <div className="container footer-bottom">
          <span>© {new Date().getFullYear()} Promo Brindes.</span>
          {/* N-068: mapa do site no rodapé, ao lado do copyright. */}
          <span>Explore, monte sua seleção e envie o briefing · Sem venda online · <Link to={SITE_MAP_PATH} {...footerNav(SITE_MAP_PATH)}>Mapa do site</Link></span>
        </div>
      </footer>

      {cart.itemCount > 0 && location.pathname !== '/orcamento' && (
        <button className="mobile-selection-fab" type="button" aria-haspopup="dialog" onClick={() => cart.setDrawerOpen(true, 'floating')}>
          <ShoppingBag size={18} /> Minha seleção <span>{cart.itemCount}</span>
        </button>
      )}
      <QuoteDrawer />
      {/* E-097: região de aviso sempre montada; só o texto muda, para o leitor de tela anunciar.
          */}
      <p className="sr-only" role="status" aria-live="polite">{cart.canUndoClear ? 'Seleção limpa.' : cart.canUndoRemoval ? 'Produto removido.' : cart.lastAdded ? `${cart.lastAdded.name} na seleção.` : ''}</p>
      {/* N-031: adicionar produto confirma no rodapé sem abrir o painel; o painel só interrompe no primeiro item e no limite.
          Fica na região que já agrupa os avisos de ação; fora dela o leitor de tela acusava conteúdo solto.
          N-037/N-050: com o painel aberto (classe `is-drawer-open` no shell) o aviso desce acima do rodapé dele. */}
      {cart.lastAdded && !cart.canUndoClear && !cart.canUndoRemoval && !cart.selectionLimitReached && (
        <div className="selection-undo selection-undo--added" role="region" aria-label="Produto adicionado" data-catalog={location.pathname === '/catalogo' ? 'yes' : undefined} onMouseEnter={() => cart.setNoticesPaused(true)} onMouseLeave={() => cart.setNoticesPaused(false)} onFocus={() => cart.setNoticesPaused(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) cart.setNoticesPaused(false); }}>
          <span><strong>{cart.lastAdded.name}</strong> na seleção · {cart.lastAdded.count}</span>
          <button type="button" onClick={() => { cart.setDrawerOpen(true, 'button'); cart.dismissLastAdded(); }}>Ver seleção</button>
          <OverlayCloseButton size={16} aria-label="Fechar aviso" onClick={cart.dismissLastAdded} />
        </div>
      )}
      {cart.canUndoClear && (
        <div className="selection-undo" role="region" aria-label="Seleção limpa" onFocus={() => cart.setNoticesPaused(true)} onBlur={() => cart.setNoticesPaused(false)}>
          <span>Seleção limpa.</span>
          <button ref={clearNoticeActionRef} type="button" onClick={cart.restoreLastClear}>Desfazer</button>
          <OverlayCloseButton size={16} aria-label="Fechar aviso" onClick={cart.dismissLastClear} />
        </div>
      )}
      {cart.canUndoRemoval && !cart.canUndoClear && (
        <div className="selection-undo" onMouseEnter={() => cart.setNoticesPaused(true)} onMouseLeave={() => cart.setNoticesPaused(false)} onFocus={() => cart.setNoticesPaused(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) cart.setNoticesPaused(false); }}>
          <span>Produto removido.</span>
          <button type="button" onClick={cart.restoreLastRemoval}>Desfazer</button>
          <OverlayCloseButton size={16} aria-label="Fechar aviso" onClick={cart.dismissLastRemoval} />
        </div>
      )}
    </div>
  );
}
