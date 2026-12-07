import {
  ArrowDown,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Boxes,
  BriefcaseBusiness,
  CalendarDays,
  CalendarHeart,
  ChevronRight,
  Gift,
  HeartHandshake,
  Laptop,
  Leaf,
  MessageCircleMore,
  Martini,
  MousePointer2,
  NotebookPen,
  Palette,
  Shapes,
  Shirt,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { type ReactNode, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CatalogError, ProductGridSkeleton } from '../components/CatalogFeedback';
import { ConversationForm } from '../components/ConversationForm';
import { CampaignFinder } from '../components/CampaignFinder';
import { FoldText } from '../components/FoldText';
import { GlitchText } from '../components/GlitchText';
import { GiftLoversSignature } from '../components/GiftLoversSignature';
import { ProductCard } from '../components/ProductCard';
import { SearchAutocomplete } from '../components/SearchAutocomplete';
import { Seo } from '../components/Seo';
import { trackFunnelEvent } from '../lib/analytics';
import { categoryQueryIds } from '../lib/catalogFilters';
import { useAllCategories, useCatalog, useCategories } from '../lib/hooks';
import { useNearViewport } from '../lib/useNearViewport';
import type { Category } from '../types';

const categoryIcons: Array<{ match: RegExp; icon: ReactNode; label: string }> = [
  { match: /tecnologia/i, icon: <Laptop />, label: 'Tecnologia' },
  { match: /bar|cozinha/i, icon: <Martini />, label: 'Bar & cozinha' },
  { match: /papelaria|escritório/i, icon: <NotebookPen />, label: 'Escritório' },
  { match: /roupas|acessórios/i, icon: <Shirt />, label: 'Vestuário' },
  { match: /saúde|beleza/i, icon: <HeartHandshake />, label: 'Bem-estar' },
  { match: /ecologia/i, icon: <Leaf />, label: 'Sustentáveis' },
  { match: /esportes|aventura/i, icon: <Trophy />, label: 'Esporte & viagem' },
  { match: /alimentos|bebidas/i, icon: <Gift />, label: 'Sabores' },
];

function curatedCategories(categories: Category[]) {
  return categoryIcons.flatMap((item) => {
    const category = categories.find((candidate) => candidate.parentId === null && item.match.test(candidate.name));
    return category ? [{ ...item, category }] : [];
  });
}

function CategoryPhotoCard({
  category,
  allCategories,
  icon,
  label,
  index,
}: {
  category: Category;
  allCategories: Category[];
  icon: ReactNode;
  label: string;
  index: number;
}) {
  // A imagem vem de um produto publicado da própria categoria; não é um banco
  // genérico de fotos nem uma promessa de disponibilidade daquele item.
  // E-110: só consulta quando o cartão chega perto da tela, com colunas mínimas.
  const [cardRef, nearViewport] = useNearViewport<HTMLAnchorElement>();
  const preview = useCatalog({
    pageSize: 1,
    categoryIds: categoryQueryIds(allCategories, [category.id]),
    sort: 'curated',
    preview: true,
  }, 0, allCategories.length > 0 && nearViewport);
  const product = preview.data.products[0];

  return (
    <Link
      ref={cardRef}
      className={`category-card category-card--photo category-card--${(index % 4) + 1}`}
      to={`/catalogo?categorias=${category.id}&nome=${encodeURIComponent(label)}`}
    >
      {product && <img className="category-card__photo" src={product.imageUrl} alt="" width="560" height="560" loading="lazy" decoding="async" referrerPolicy="no-referrer" />}
      <span className="category-card__photo-veil" aria-hidden="true" />
      <span className="category-card__number">0{index + 1}</span>
      <span className="category-card__icon">{icon}</span>
      <span className="category-card__label">{label}</span>
      <span className="category-card__caption">{product ? 'Ver produtos' : 'Explorar categoria'}</span>
      <ChevronRight className="category-card__arrow" />
    </Link>
  );
}

export default function HomePage() {
  const [search, setSearch] = useState('');
  const [categoryRetryKey, setCategoryRetryKey] = useState(0);
  const [featuredRetryKey, setFeaturedRetryKey] = useState(0);
  const navigate = useNavigate();
  const categories = useCategories(categoryRetryKey);
  const allCategories = useAllCategories(categoryRetryKey);
  const featured = useCatalog({ pageSize: 8, profile: 'featured', sort: 'curated' }, featuredRetryKey);
  const categoryNameById = useMemo(
    () => new Map(categories.data.map((category) => [category.id, category.name])),
    [categories.data],
  );
  const homepageCategories = curatedCategories(categories.data);

  const submitSearch = (query: string, suggestion = false) => {
    trackFunnelEvent('search_started', { source: 'home', query_length: query.length, suggestion });
    void navigate(query ? `/catalogo?q=${encodeURIComponent(query)}` : '/catalogo');
  };

  return (
    <>
      {/* E-139: o dado da organização é estático no documento (index.html), servido em toda rota. */}
      <Seo path="/" />

      <section className="hero" aria-labelledby="hero-title">
        <picture className="hero__media">
          <source
            srcSet="/images/hero-gen-z-v2-640.webp 640w, /images/hero-gen-z-v2-828.webp 828w, /images/hero-gen-z-v2-1024.webp 1024w, /images/hero-gen-z-v2.webp 1672w"
            sizes="100vw"
            type="image/webp"
          />
          <img
            src="/images/hero-gen-z-v2.webp"
            alt=""
            width="1672"
            height="941"
            decoding="async"
            fetchPriority="high"
          />
        </picture>
        <div className="hero__veil" />
        <div className="container hero__content">
          <p className="hero__eyebrow"><span>Feito para marketing</span> Do moodboard à proposta</p>
          <h1 id="hero-title" aria-label="Sua campanha merece um brinde que ninguém esquece.">
            <FoldText
              className="hero-fold-text"
              text="Sua campanha merece um brinde"
              splitBy="word"
              hinge="top"
              duration={0.76}
              stagger={0.07}
              perspective={900}
              creaseShading={0.42}
            />
            <em>
              <FoldText
                className="hero-fold-text"
                text="que ninguém esquece."
                splitBy="word"
                hinge="bottom"
                duration={0.82}
                stagger={0.09}
                perspective={850}
                creaseShading={0.5}
              />
            </em>
          </h1>
          <p className="hero__lead">Explore o que tem potencial, salve suas referências e compartilhe o briefing. A curadoria entra quando você quiser — sem checkout.</p>
          <div className="hero__actions">
            <Link className="button button--green button--large" to="/catalogo">Explorar o catálogo <ArrowRight size={19} /></Link>
            <a className="button button--glass button--large button--scroll" href="#tendencias-da-vez">Explorar tendências <ArrowDown size={18} aria-hidden="true" /></a>
          </div>
          <SearchAutocomplete
            variant="hero"
            inputId="hero-search"
            label="Buscar produtos"
            value={search}
            placeholder="Busque camiseta, kit, squeeze, tech…"
            categories={categories.data}
            onChange={setSearch}
            onSubmit={(query) => submitSearch(query)}
            onSelect={(suggestion) => {
              trackFunnelEvent('search_started', { source: 'home', query_length: suggestion.value.length, suggestion: true });
              void navigate(suggestion.kind === 'category' && suggestion.categoryId
                ? `/catalogo?categorias=${suggestion.categoryId}&nome=${encodeURIComponent(suggestion.label)}`
                : `/catalogo?q=${encodeURIComponent(suggestion.value)}`);
            }}
          />
          <nav className="hero__quick-links" aria-label="Sugestões de busca">
            <span>Sugestões:</span>
            <Link to="/ideias/onboarding">Ideias de onboarding</Link>
            {/* N-071: o rótulo é o termo buscado — "Wearables" mandava "camiseta" e o resultado não correspondia. */}
            <Link to="/catalogo?q=camiseta" onClick={() => trackFunnelEvent('search_started', { source: 'home', query_length: 8, suggestion: true })}>Camisetas</Link>
            <Link to="/catalogo?q=carregador" onClick={() => trackFunnelEvent('search_started', { source: 'home', query_length: 10, suggestion: true })}>Carregadores</Link>
            <Link to="/catalogo?q=reciclado" onClick={() => trackFunnelEvent('search_started', { source: 'home', query_length: 9, suggestion: true })}>Reciclados</Link>
          </nav>
        </div>
        <div className="hero__sticker" aria-hidden="true"><Zap /><strong>ideia</strong><span>vira impacto</span></div>
      </section>

      <section className="signal-strip" aria-label="Como a experiência funciona">
        <div className="container signal-strip__inner">
          <p><span>01</span> Explore no seu ritmo</p>
          <p><span>02</span> Salve em um clique</p>
          <p><span>03</span> Chame a curadoria</p>
          <p><span>04</span> Receba o orçamento</p>
        </div>
      </section>

      <section id="tendencias-da-vez" className="featured-section section" aria-labelledby="featured-title">
        <span id="drop-da-vez" className="sr-only" aria-hidden="true" />
        <div className="container">
          <div className="section-heading section-heading--split">
            <div>
              <span className="section-kicker">Curadoria viva · atualizada pelo catálogo</span>
              <h2 id="featured-title"><GlitchText>Tendências da vez.</GlitchText></h2>
            </div>
            <Link className="text-link" to="/catalogo?perfil=destaques">Abrir a seleção completa <ArrowRight size={17} /></Link>
          </div>
          {featured.loading && <ProductGridSkeleton />}
          {featured.error && <CatalogError surface="featured" message={featured.error} onRetry={() => setFeaturedRetryKey((key) => key + 1)} />}
          {!featured.loading && !featured.error && !featured.data.products.length && (
            <div className="catalog-empty">
              <h3>A curadoria de destaques está sendo atualizada.</h3>
              <p>Enquanto isso, o radar completo continua disponível para você filtrar por momento, público e contexto.</p>
              <div><Link className="button button--dark" to="/catalogo">Abrir o radar de produtos <ArrowRight size={18} /></Link></div>
            </div>
          )}
          {!featured.loading && !featured.error && featured.data.products.length > 0 && (
            <div className="product-grid" role="region" tabIndex={0} aria-label="Destaques do catálogo; deslize horizontalmente em telas pequenas">
              {featured.data.products.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  priority={index < 4}
                  categoryName={categoryNameById.get(product.mainCategoryId || '')}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <CampaignFinder />

      <section className="catalog-shelf-teaser section" aria-labelledby="catalog-shelf-title">
        <div className="container catalog-shelf-teaser__inner">
          <div className="catalog-shelf-teaser__copy">
            <span className="section-kicker">Biblioteca Promo</span>
            <h2 id="catalog-shelf-title">Sua próxima campanha pode começar por uma capa.</h2>
            <p>Explore coleções por ocasião, público e intenção. Compartilhe a direção com o time e avance para os produtos quando fizer sentido.</p>
            <Link className="button button--dark" to="/catalogos"><BookOpen size={18} aria-hidden="true" /> Abrir catálogos</Link>
          </div>
          <div className="catalog-shelf-teaser__covers" aria-hidden="true">
            <div><small>PB—01</small><strong>People<br />first</strong><span>Onboarding</span></div>
            <div><small>PB—04</small><strong>Brand<br />love</strong><span>Relacionamento</span></div>
            <div><small>PB—07</small><strong>Tech<br />útil</strong><span>Produtos</span></div>
          </div>
        </div>
      </section>

      <section className="brand-manifesto section" aria-labelledby="brand-manifesto-title">
        <div className="container brand-manifesto__frame">
          <div className="brand-manifesto__intro">
            <div className="brand-manifesto__meta">
              <span className="section-kicker">O jeito Promo</span>
              <span aria-hidden="true">Manifesto 01—04</span>
            </div>
            <h2 id="brand-manifesto-title">Entender <span>para atender</span></h2>
            <p>Antes de falar em produto, a gente escuta a ideia, lê o contexto e entende quem precisa ser conquistado.</p>
          </div>

          <div className="brand-manifesto__grid">
            <article className="brand-statement brand-statement--connection">
              <span className="brand-statement__number" aria-hidden="true">02</span>
              <p>Nosso propósito</p>
              <h3>Conectando <em>Marcas</em> e <em>Pessoas</em></h3>
              <small>Brindes são pontos de contato: precisam carregar significado, não apenas um logo.</small>
            </article>
            <article className="brand-statement brand-statement--detail">
              <span className="brand-statement__number" aria-hidden="true">03</span>
              <p>Nosso padrão</p>
              <h3>Excelência em cada detalhe</h3>
              <small>Da curadoria ao acabamento, cada escolha trabalha para valorizar a experiência inteira.</small>
            </article>
            <article className="brand-statement brand-statement--delight">
              <span className="brand-statement__number" aria-hidden="true">04</span>
              <div>
                <p>É isso que nos move</p>
                <h3>Encantar pessoas, <em>somos bons nisso!</em></h3>
              </div>
              <a className="button button--light button--large button--scroll" href="#conversa">Criar algo memorável <ArrowDown size={18} aria-hidden="true" /></a>
            </article>
          </div>
        </div>
        <div className="container brand-manifesto__signature">
          <GiftLoversSignature />
        </div>
      </section>

      <section className="category-section section">
        <div className="container">
          <div className="section-heading section-heading--split">
            <div>
              <span className="section-kicker">Encontre seu ponto de partida</span>
              <h2>Escolha pela vibe. A gente cuida da operação.</h2>
            </div>
            <p>Você pensa em público, contexto e impacto. Nós aproximamos isso de produtos que fazem sentido.</p>
          </div>
          <p className="sr-only" role="status" aria-live="polite" aria-busy={categories.loading || undefined}>{categories.loading ? 'Carregando categorias…' : ''}</p>
          <div className="category-grid" aria-busy={categories.loading || undefined}>
            {categories.error
              ? <CatalogError surface="categories" message={categories.error} onRetry={() => setCategoryRetryKey((key) => key + 1)} />
              : categories.loading
              ? Array.from({ length: 8 }, (_, index) => <div key={index} className="category-card category-card--loading" />)
              : homepageCategories.length
              ? homepageCategories.map(({ category, icon, label }, index) => (
                  <CategoryPhotoCard key={category.id} category={category} allCategories={allCategories.data} icon={icon} label={label} index={index} />
                ))
              : <div className="catalog-empty"><h3>As categorias estão sendo reorganizadas.</h3><p>Use a busca ou o radar completo para chegar aos produtos por momento e público.</p><div><Link className="button button--dark" to="/catalogo">Abrir o radar de produtos <ArrowRight size={18} /></Link></div></div>}
          </div>
        </div>
      </section>

      <section className="campaign-lab section" aria-labelledby="campaign-lab-title">
        <div className="container campaign-lab__layout">
          <div className="campaign-lab__intro">
            <span className="section-kicker">Promo Lab</span>
            <h2 id="campaign-lab-title">Seu briefing não deveria começar numa planilha.</h2>
            <p>Comece pelo que a ação precisa fazer as pessoas sentirem. Produto, técnica e quantidade entram depois — com repertório e contexto.</p>
            <Link className="button button--dark button--large" to="/sobre">Conhecer nosso processo <ArrowRight size={18} /></Link>
          </div>
          <div className="campaign-lab__cards">
            <article className="lab-card lab-card--blue"><span>01 / CULTURA</span><Shapes /><h3>Do moodboard ao produto</h3><p>Transformamos referências visuais em caminhos que cabem no mundo real.</p></article>
            <article className="lab-card lab-card--lime"><span>02 / CURADORIA</span><Palette /><h3>Menos ruído, mais direção</h3><p>Você compara uma seleção coerente em vez de abrir cinquenta abas iguais.</p></article>
            <article className="lab-card lab-card--coral"><span>03 / CONTEXTO</span><BadgeCheck /><h3>Bonito para usar. Claro para aprovar.</h3><p>Organize códigos, quantidades e intenção em um briefing pronto para circular.</p></article>
          </div>
        </div>
      </section>

      <section id="solucoes" className="occasion-section section" aria-labelledby="solutions-title">
        <div className="container occasion-layout">
          <div className="occasion-intro">
            <span className="section-kicker section-kicker--light">Marca para viver, não para guardar</span>
            <h2 id="solutions-title">Brinde também é mídia. Só que as pessoas levam.</h2>
            <p>Utilidade, acabamento e relevância cultural fazem a marca continuar presente quando a campanha já saiu do feed.</p>
            <Link className="button button--light" to="/contato">Trazer meu briefing <ArrowRight size={18} /></Link>
          </div>
          <div className="occasion-grid">
            <Link className="occasion-card" to="/ideias/onboarding"><span><BriefcaseBusiness /></span><div><p lang="en">01 / PEOPLE</p><h3>Onboarding sem kit genérico</h3><small>Boas-vindas que já apresentam a cultura da empresa.</small></div><ArrowRight aria-hidden="true" /></Link>
            <Link className="occasion-card" to="/ideias/eventos"><span><CalendarHeart /></span><div><p lang="en">02 / LIVE</p><h3>Evento que continua no feed</h3><small>Itens que rendem uso, conversa e memória depois do credenciamento.</small></div><ArrowRight aria-hidden="true" /></Link>
            <Link className="occasion-card" to="/catalogo?momento=reconhecimento&publico=colaboradores&clima=premium&origem=colecao"><span><Trophy /></span><div><p lang="en">03 / RECOGNITION</p><h3>Reconhecimento com desejo</h3><small>Presentes que parecem escolha — não obrigação corporativa.</small></div><ArrowRight aria-hidden="true" /></Link>
            <Link className="occasion-card" to="/ideias/clientes-vip"><span><HeartHandshake /></span><div><p lang="en">04 / COMMUNITY</p><h3>Merch que a comunidade quer usar</h3><small>Qualidade e estilo para a marca circular de verdade.</small></div><ArrowRight aria-hidden="true" /></Link>
            {/* N-063: datas comemorativas e montador de kits estão no menu, mas a
                home não levava a eles e a numeração saltava de 02 para 04. */}
            <Link className="occasion-card" to="/datas-comemorativas"><span><CalendarDays /></span><div><p lang="en">05 / CALENDAR</p><h3>Campanha que começa na data certa</h3><small>O calendário mostra o que presentear em cada ocasião, com antecedência.</small></div><ArrowRight aria-hidden="true" /></Link>
            <Link className="occasion-card" to="/montar-kit"><span><Boxes /></span><div><p lang="en">06 / COMBO</p><h3>Kit montado item por item</h3><small>Combine produtos do catálogo e envie a composição no mesmo briefing.</small></div><ArrowRight aria-hidden="true" /></Link>
          </div>
        </div>
      </section>

      <section className="process-section section" aria-labelledby="process-title">
        <div className="container">
          <div className="process-heading">
            <span className="section-kicker">Seu workflow, só que mais leve</span>
            <h2 id="process-title">Do insight à proposta em três movimentos.</h2>
          </div>
          <ol className="process-list">
            <li><span lang="en">01 / DISCOVERY</span><div><MousePointer2 /><h3>Salve referências</h3><p>Explore sem login, compare produtos e monte uma seleção visual no seu ritmo.</p></div></li>
            <li><span lang="en">02 / BRIEF</span><div><Sparkles /><h3>Dê o contexto</h3><p>Ajuste quantidades, prazo e objetivo da ação em um briefing curto.</p></div></li>
            <li><span lang="en">03 / HUMAN TOUCH</span><div><MessageCircleMore /><h3>Converse com quem entende</h3><p>Receba um orçamento consultivo, clara e pronta para levar ao time.</p></div></li>
          </ol>
        </div>
      </section>

      <ConversationForm />
    </>
  );
}
