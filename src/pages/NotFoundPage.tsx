import { Search } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ReturnActions } from '../components/ReturnActions';
import { Seo } from '../components/Seo';

export default function NotFoundPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    const term = search.trim();
    void navigate(term ? `/catalogo?q=${encodeURIComponent(term)}` : '/catalogo');
  }

  return (
    <div className="not-found container">
      <Seo title="Página não encontrada" path="/404" noIndex />
      <span>404</span>
      <h1>Esta ideia não está por aqui.</h1>
      <p>O endereço pode ter mudado. Busque o que procurava ou escolha um caminho abaixo.</p>
      <form className="mobile-search not-found__search" role="search" onSubmit={submitSearch}>
        <label className="sr-only" htmlFor="not-found-search">Buscar no catálogo</label>
        <Search size={18} aria-hidden="true" />
        <input id="not-found-search" type="search" enterKeyHint="search" autoCorrect="off" autoCapitalize="off" spellCheck={false} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Qual é a ideia?" />
        <button type="submit">Buscar</button>
      </form>
      {/* N-024 */}<ReturnActions fallbackTo="/catalogo" fallbackLabel="Ir para o catálogo" backLabel="Voltar à página anterior" />
      {/* N-067: a 404 precisa ter para onde ir além do catálogo — as seções
          que mais recebem links antigos e quem chegou por um endereço colado. */}
      <nav className="not-found__shortcuts" aria-label="Atalhos">
        <Link to="/">Página inicial</Link>
        <Link to="/datas-comemorativas">Datas comemorativas</Link>
        <Link to="/ideias">Ideias por contexto</Link>
        <Link to="/montar-kit">Montar um kit</Link>
        <Link to="/contato">Falar com a Promo</Link>
      </nav>
    </div>
  );
}
