import { Bookmark, House, Info, Monitor, Search, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCustomerAuth } from '../../context/customerAuth';
import { useQuoteCart } from '../../context/quoteCart';
import { trackFunnelEvent } from '../../lib/analytics';
import { setClassicPreference } from '../../lib/feedClassic';
import { MAX_QUOTE_ITEMS } from '../../lib/quoteItems';

/**
 * Z-053/Z-055: barra inferior fixa do feed — Início, Buscar, Salvar, Sobre e
 * Conta. Ela só existe nas rotas de feed; a área de toque respeita 44 px e a
 * safe-area. `Sobre` é a porta do conteúdo institucional para quem entra pelo
 * celular, onde a raiz é o feed.
 */
export function FeedBar() {
  const cart = useQuoteCart();
  const auth = useCustomerAuth();
  const accountTo = auth.user ? '/minha-conta' : '/entrar';

  return (
    <nav className="feed-bar" aria-label="Navegação do feed">
      <Link className="feed-bar__action" to="/">
        <House size={22} aria-hidden="true" />
        <span>Início</span>
      </Link>
      <Link className="feed-bar__action" to="/catalogo">
        <Search size={22} aria-hidden="true" />
        <span>Buscar</span>
      </Link>
      <button
        type="button"
        className="feed-bar__action"
        onClick={() => cart.setDrawerOpen(true, 'button')}
        aria-describedby="feed-bar-save-count"
      >
        <Bookmark size={22} aria-hidden="true" />
        <span>Salvar</span>
        <span id="feed-bar-save-count" className="feed-bar__count">
          {cart.itemCount} de {MAX_QUOTE_ITEMS}
        </span>
      </button>
      <Link className="feed-bar__action" to="/sobre">
        <Info size={22} aria-hidden="true" />
        <span>Sobre</span>
      </Link>
      <Link className="feed-bar__action" to={accountTo}>
        <UserRound size={22} aria-hidden="true" />
        <span>{auth.user ? 'Conta' : 'Entrar'}</span>
      </Link>
      {/* Z-080: quem quer a pagina classica no celular tem por onde sair do feed;
          a escolha fica gravada por 7 dias e `?classico=0` desfaz. */}
      <Link
        className="feed-bar__action"
        to="/?classico=1"
        aria-label="Ver a versão completa do site"
        onClick={() => {
          setClassicPreference();
          trackFunnelEvent('feed_classic_open', { origem: 'feed' });
        }}
      >
        <Monitor size={22} aria-hidden="true" />
        <span>Completo</span>
      </Link>
    </nav>
  );
}
