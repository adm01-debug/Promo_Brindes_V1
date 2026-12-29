import { ArrowLeft, Check, ChevronLeft, ChevronRight, Filter, Share2, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { CatalogComparisonTray } from '../components/CatalogComparisonTray';
import { CatalogFilterPanel } from '../components/CatalogFilterPanel';
import { FilterChips } from '../components/feed/FilterChips';
import { CatalogEmpty, CatalogError, ProductGridSkeleton } from '../components/CatalogFeedback';
import { ContextualFaq } from '../components/ContextualFaq';
import { ProductCard } from '../components/ProductCard';
import { SearchAutocomplete } from '../components/SearchAutocomplete';
import { Seo } from '../components/Seo';
import { catalogIndexDecision } from '../../shared/catalogIndexing';
import { publicPageMeta } from '../../shared/pageMeta';
import { trackFunnelEvent } from '../lib/analytics';
import { catalogResultsSummary, useCatalogPageState } from '../lib/useCatalogPageState';
import { buildIntentSuggestions, buildSimilarIntentSuggestions } from '../lib/searchIntent';
import type { CampaignSelection } from '../lib/campaignPresets';
import { backdropDismissProps } from '../lib/overlayDismiss';
import { rememberListLocation } from '../lib/catalogReturn';
import { useBackgroundInert } from '../lib/useBackgroundInert';
import { useEffect, useMemo, useCallback, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { RefCallback } from 'react';
import type { CatalogProduct } from '../types';
import { navLabelFor } from '../lib/navigation';
import { useSlowLoadingNotice } from '../lib/useSlowLoadingNotice';
import { featureFlagEnabled } from '../lib/featureFlags';
import { useIsMobileViewport } from '../lib/useIsMobileViewport';

const quickSearches = ['camiseta', 'kit', 'squeeze', 'carregador', 'reciclado'];
/**
 * Z-103: atalhos por objetivo. Cada chip aplica o preset de campanha que o
 * catalogo ja sabe ler (momento, publico, clima), em vez de um termo solto que
 * perderia o recorte. "Clientes VIP" e "sustentaveis" sao recorte de publico e
 * de clima; "onboarding" e "evento" sao de momento.
 */
const intentShortcuts: Array<{ label: string; campaign: CampaignSelection }> = [
  { label: 'Onboarding', campaign: { moment: 'onboarding' } },
  { label: 'Evento', campaign: { moment: 'evento' } },
  { label: 'Clientes VIP', campaign: { audience: 'lideranca' } },
  { label: 'Sustent\u00e1veis', campaign: { mood: 'sustentavel' } },
];

export default function CatalogPage() {
  // Z-060/Z-061: no celular a grade rola em lista continua atras da flag; o
  // desktop mantem a paginacao numerada. A decisao vem antes do estado porque
  // no modo continuo a lista e montada pelo cursor, nao pela pagina da URL.
  const isMobileViewport = useIsMobileViewport();
  const catalogoContinuo = featureFlagEnabled('catalogoContinuo') && isMobileViewport;
  const state = useCatalogPageState({ catalogoContinuo });
  const location = useLocation();
  // N-192: abrir/fechar o superfiltro é sobreposição como as demais; a via de
  // fechamento vem do ponto do clique.
  function openFilters() {
    state.setMobileFiltersOpen(true);
    trackFunnelEvent('overlay_opened', { overlay: 'filters', trigger: 'button' });
  }
  function closeFilters(via: 'close_button' | 'backdrop' | 'escape' | 'navigation' | 'action') {
    if (state.mobileFiltersOpen) trackFunnelEvent('overlay_closed', { overlay: 'filters', via });
    state.setMobileFiltersOpen(false);
  }
  // N-163: compra B2B é coletiva — o link do recorte filtrado precisa ser enviável.
  const [shareState, setShareState] = useState<'idle' | 'shared' | 'copied' | 'error'>('idle');
  const [shareStatus, setShareStatus] = useState('');
  const catalogIndex = catalogIndexDecision(location.search);
  async function shareResults() {
    const url = `${window.location.origin}${location.pathname}${location.search}`;
    const count = state.catalog.data.total;
    let usedNativeShare = false;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Catálogo Promo Brindes', text: count === 1 ? '1 produto encontrado no catálogo.' : `${count} produtos encontrados no catálogo.`, url });
        usedNativeShare = true;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        usedNativeShare = false;
      }
    }
    if (!usedNativeShare) {
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        setShareState('error');
        setShareStatus('Não foi possível compartilhar agora.');
        return;
      }
    }
    setShareState(usedNativeShare ? 'shared' : 'copied');
    setShareStatus(usedNativeShare ? 'Recorte compartilhado.' : 'Link do recorte copiado.');
    trackFunnelEvent('catalog_shared', { result_count: count, active_filters: activeFilterCount, has_query: Boolean(query) });
  }
  // N-043: com o diálogo de filtros aberto, conteúdo e cabeçalho ficam inertes.
  // N-006: memória da última lista vista, para o retorno de quem chega à ficha sem estado.
  useEffect(() => { rememberListLocation(`${location.pathname}${location.search}`); }, [location.pathname, location.search]);
  const {
    activeFilterCount, activeFilters, campaignCount, campaignSignals, catalog, catalogError, catalogLoading, categoryNameById, clearAll, clearComparison, comparison,
    comparisonControlRefs, comparisonExpanded, comparisonNotice, comparisonNoticeAttempt, exactSku, filterPanelProfile, filterPanelProps,
    origin, isSkuQueryActive, mobileCloseRef, mobileDialogRef, mobileFiltersOpen, mobileTriggerRef, page,
    query, removeComparison, searchCorrection, searchInput, selectedCategoryIds, selectedCategoryName, setComparisonExpanded,
    setSearchInput, setRetryKey, skuQueryActive, sort, submitSearch, submitSkuExact, toggleComparison, totalPages, updateParams,
  } = state;
  useBackgroundInert(mobileFiltersOpen);

  const listProducts = catalog.data.products;
  const catalogMore = state.catalogMore;
  // onItemVisible e estavel (useCallback); o objeto catalogMore nao e, e o
  // observador nao pode ser recriado a cada render.
  const onCatalogItemVisible = catalogMore.onItemVisible;
  const resultsGridRef = useRef<HTMLDivElement>(null);
  // Z-061: o proximo recorte entra sozinho quando a pessoa chega a quatro itens
  // do fim; o botao continua ali para quem preferir pedir na mao.
  useEffect(() => {
    if (!catalogoContinuo) return;
    const grid = resultsGridRef.current;
    if (!grid || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const index = Array.from(grid.children).indexOf(entry.target as Element);
        if (index >= 0) onCatalogItemVisible(index);
      }
    }, { rootMargin: '0px 0px 200px 0px' });
    Array.from(grid.children).forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [catalogoContinuo, listProducts.length, onCatalogItemVisible]);

  // N-172: quem usa leitor de tela ouve o total e quantos filtros o explicam.
  const resultsSummary = catalogResultsSummary({ loading: catalogLoading, error: catalogError, total: catalog.data.total, activeFilterCount });
  // Z-063: sugestoes de intencao montadas dos presets de campanha, so aqui (o
  // modulo pesado nao entra na carga inicial nem no cabecalho).
  const intentSuggestions = useMemo(() => buildIntentSuggestions(searchInput), [searchInput]);
  // Z-064: no estado vazio o corpus editorial vira saida; sem busca nao ha o
  // que comparar, entao a lista so e calculada quando existe termo ativo.
  const similarSuggestions = useMemo(() => buildSimilarIntentSuggestions(query), [query]);
  // Z-063/Z-064: a intencao vira o recorte de campanha que o catalogo ja aplica,
  // em vez de uma busca textual que perderia momento e publico.
  const applyCampaign = (campaign: CampaignSelection) => {
    const { moment, audience, scale, mood } = campaign;
    setSearchInput('');
    updateParams({ q: null, sku: null, categorias: null, categoria: null, nome: null, momento: moment ?? null, publico: audience ?? null, escala: scale ?? null, clima: mood ?? null }, true);
  };

  // N-064: trocar de página devolve o foco ao título dos resultados; sem isso o
  // teclado continuava no "Próxima" que acabou de perder a posição na lista.
  // N-092: espera longa deixa de ser silenciosa.
  const slowCatalog = useSlowLoadingNotice(catalogLoading);
  const resultsTitleRef = useRef<HTMLHeadingElement>(null);
  const resultsPageRef = useRef(page);
  useEffect(() => {
    if (resultsPageRef.current === page) return;
    resultsPageRef.current = page;
    // Z-060: na lista continua a proxima pagina entra abaixo do que ja estava
    // na tela; puxar foco e scroll para o titulo faria a pessoa perder o lugar.
    if (catalogoContinuo) return;
    // N-173: rola até o título dos resultados (não até o topo absoluto), então o
    // cabeçalho e os filtros saem da tela e a pessoa continua onde estava lendo.
    resultsTitleRef.current?.focus({ preventScroll: true });
    resultsTitleRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [catalogoContinuo, page]);

  // N-138: nova busca ou nova consulta leva o foco ao título dos resultados, mesmo que a
  // paginação não tenha mudado — quem usa leitor de tela precisa saber que a lista mudou.
  // Z-060: a referencia guarda so a consulta (q/sku). Antes ela incluia o
  // estado de carregamento, entao "ver mais produtos" na lista continua
  // devolvia o foco ao titulo depois de cada pagina.
  const resultsQueryRef = useRef(`${query}|${exactSku}`);
  useEffect(() => {
    const key = `${query}|${exactSku}`;
    if (catalogLoading) return;
    if (resultsQueryRef.current === key) return;
    resultsQueryRef.current = key;
    const title = resultsTitleRef.current;
    if (!title) return;
    // N-138: quando a busca termina vazia ou com erro, o foco vai para o bloco que
    // explica o resultado, não para um título de lista que não existe.
    const container = title.closest('.catalog-results') ?? title.parentElement;
    const outcome = container?.querySelector<HTMLElement>('[data-catalog-outcome]');
    (outcome ?? title).focus({ preventScroll: true });
  }, [query, exactSku, catalogLoading]);

  // E-125: identidade estável para o que o cartão recebe, senão o `memo` nunca acerta.
  const selectedComparisonIds = useMemo(() => new Set(comparison.map((item) => item.id)), [comparison]);
  const comparisonLimitReached = comparison.length >= 3;
  const controlRefsByProduct = useMemo(() => new Map<string, RefCallback<HTMLButtonElement>>(), []);
  const comparisonProps = useCallback((product: CatalogProduct) => {
    let controlRef = controlRefsByProduct.get(product.id);
    if (!controlRef) {
      controlRef = (element: HTMLButtonElement | null) => {
        if (element) comparisonControlRefs.current.set(product.id, element); else comparisonControlRefs.current.delete(product.id);
      };
      controlRefsByProduct.set(product.id, controlRef);
    }
    return { selected: selectedComparisonIds.has(product.id), disabled: comparisonLimitReached, onToggle: toggleComparison, controlId: `compare-${product.id}`, controlRef };
  }, [comparisonControlRefs, comparisonLimitReached, controlRefsByProduct, selectedComparisonIds, toggleComparison]);

  return (
    <>
      {/* N-177: só a combinação validada para tráfego tem canonical próprio; o resto consolida e não indexa. */}
      <Seo title={publicPageMeta.catalogo.title} description={publicPageMeta.catalogo.description} path={catalogIndex.canonicalPath} noIndex={catalogIndex.noIndex} />
      <div className="catalog-hero"><div className="container">
        <span className="section-kicker">{navLabelFor('/catalogo')}</span>
        {/* N-056: quem chega da ideia, da coleção, do kit ou da home volta pelo nome do que trouxe; sem origem, nada é afirmado. */}
        {origin && <Link className="catalog-origin" to={origin.to}><ArrowLeft size={15} aria-hidden="true" /> {origin.label}</Link>}
        <h1>Sua seleção começa aqui.</h1>
        <p>Explore sem login, adicione o que conversa com a campanha e deixe valores, personalização e prazo para a proposta.</p>
        <SearchAutocomplete
          variant="catalog" inputId="catalog-search" label="Buscar no catálogo" value={searchInput} placeholder="Camiseta, kit, squeeze, tech ou código…"
          categories={filterPanelProps.categories} onChange={setSearchInput} onSubmit={(value) => submitSearch(value)}
          extraSuggestions={intentSuggestions}
          onClear={() => { setSearchInput(''); updateParams({ q: null, sku: null }); }}
          onSelect={(suggestion) => {
            trackFunnelEvent('search_started', { source: 'catalog', query_length: suggestion.value.length, suggestion: true });
            if (suggestion.kind === 'category' && suggestion.categoryId) { setSearchInput(''); updateParams({ q: null, sku: null, categorias: suggestion.categoryId, categoria: null, nome: suggestion.label }, true); }
            else if (suggestion.kind === 'campaign' && suggestion.campaign) applyCampaign(suggestion.campaign);
            else { setSearchInput(suggestion.value); updateParams({ q: suggestion.value, sku: null }, true); }
          }}
        />
        <div className="catalog-quick-searches" role="group" aria-label="Sugestões rápidas"><span>Sugestões rápidas:</span>{quickSearches.map((term) => <button key={term} type="button" onClick={() => { setSearchInput(term); submitSearch(term); }}>{term}</button>)}</div>
        {/* Z-103: atalho por objetivo aplica o preset da campanha no catalogo. */}
        <div className="catalog-quick-searches catalog-intent-shortcuts" role="group" aria-label="Entradas por objetivo">
          <span>Ir direto ao ponto:</span>
          {intentShortcuts.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                trackFunnelEvent('catalog_intent_shortcut', { objective: item.label });
                applyCampaign(item.campaign);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
        {campaignCount > 0 && <div className="campaign-context"><Sparkles aria-hidden="true" /><p><strong>Filtros sugeridos pelas suas respostas.</strong> Aplicamos só os sinais que o catálogo informa. Você pode remover ou combinar qualquer filtro abaixo.</p>{campaignSignals.length > 0 && <ul className="campaign-signals">{campaignSignals.map((signal) => <li key={`${signal.source}-${signal.target}`}>{signal.source} <span aria-hidden="true">→</span> {signal.target}</li>)}</ul>}</div>}
      </div></div>

      {/* N-066: WCAG 2.4.1 — pular o cabeçalho e a busca e cair direto nos filtros ou nos resultados. */}
      <nav className="section-skip-links" aria-label="Atalhos desta página">
        <a href="#catalog-filters">Pular para os filtros</a>
        <a href="#catalog-results">Pular para os resultados</a>
      </nav>
      <div className="container catalog-layout">
        {/* N-126: `aside` não aceita `role="group"`; o "Região" que o axe exige já vem de role="region" com nome. */}
        <aside className="catalog-filters" id="catalog-filters" role="region" aria-label="Filtros do catálogo">
          <div className="catalog-filters__title"><SlidersHorizontal size={18} /><strong className="catalog-filters__label">Filtros</strong>{activeFilterCount > 0 && <button type="button" onClick={clearAll}>Limpar filtros</button>}</div>
          <CatalogFilterPanel instanceId="desktop" {...filterPanelProps} />
        </aside>
        <section className="catalog-results" id="catalog-results" aria-labelledby="catalog-results-title">
          <button ref={mobileTriggerRef} className="mobile-filter-trigger" type="button" aria-haspopup="dialog" onClick={openFilters}><Filter size={18} /> Filtros{activeFilterCount > 0 && <span>{activeFilterCount}</span>}</button>
          {mobileFiltersOpen && <div className="filter-drawer-backdrop" role="presentation" {...backdropDismissProps(() => closeFilters('backdrop'))}>
            <div ref={mobileDialogRef} className="filter-drawer" role="dialog" aria-modal="true" aria-labelledby="mobile-filter-title">
              <div className="filter-drawer__header"><div><span>Superfiltro</span><h2 id="mobile-filter-title">Filtros</h2></div><button ref={mobileCloseRef} type="button" aria-label="Fechar filtros" onClick={() => closeFilters('close_button')}><X /></button></div>
              <div className="filter-drawer__body"><CatalogFilterPanel instanceId="mobile" {...filterPanelProps} /></div>
              <div className="filter-drawer__footer">{activeFilterCount > 0 && <button className="filter-drawer__clear" type="button" onClick={clearAll}>Limpar filtros</button>}<button className="filter-drawer__apply" type="button" onClick={() => closeFilters('action')}>{catalogMore.loadingMore ? 'Atualizando produtos…' : `Ver ${catalog.data.total.toLocaleString('pt-BR')} ${catalog.data.total === 1 ? 'produto' : 'produtos'}`}</button></div>
            </div>
          </div>}
          {/* Z-062: no celular os filtros aplicados ficam no topo, em uma faixa que
              rola, e cada chip remove so o que aplicou sem sair da lista. */}
          {catalogoContinuo && <FilterChips filters={activeFilters} count={activeFilterCount} onOpenFilters={openFilters} onClear={clearAll} />}
          <div className="catalog-toolbar"><div>
            <h2 id="catalog-results-title" ref={resultsTitleRef} tabIndex={-1}>{skuQueryActive ? `SKU “${exactSku}”` : query ? `Resultados para “${query}”` : campaignCount > 0 ? 'Sugestões para a sua campanha' : selectedCategoryIds.length > 1 ? 'Seu recorte de campanha' : selectedCategoryName || (filterPanelProfile === 'kits' ? 'Kits & combos' : filterPanelProfile === 'novos' ? 'Novidades' : filterPanelProfile === 'destaques' ? 'Destaques' : 'Todos os produtos')}</h2>
            <p aria-live="polite" aria-atomic="true">{resultsSummary}</p>
          </div><div className="sort-control"><label htmlFor="catalog-sort">Ordenar por</label><select id="catalog-sort" aria-describedby="catalog-sort-hint" value={sort} onChange={(event) => updateParams({ ordem: event.target.value === 'curadoria' ? null : event.target.value }, true)}><option value="curadoria">Relevância</option><option value="recentes">Mais recentes</option><option value="nome">Nome A–Z</option></select><span id="catalog-sort-hint" className="sort-control__hint">Relevância considera sua busca, as respostas da campanha, as marcações do catálogo (destaque, mais vendido, novidade, kit) e a variedade dentro da página carregada, sem usar preço ou estoque.</span></div>
            {!catalogLoading && !catalogError && catalog.data.total > 0 && (
              <button type="button" className="catalog-share" onClick={() => void shareResults()}>
                {shareState === 'shared' || shareState === 'copied' ? <Check size={16} aria-hidden="true" /> : <Share2 size={16} aria-hidden="true" />}
                {shareState === 'shared' ? 'Compartilhado' : shareState === 'copied' ? 'Link copiado' : shareState === 'error' ? 'Tente novamente' : 'Compartilhar busca'}
              </button>
            )}
          </div>
          <span className="sr-only" role="status" aria-live="polite">{shareStatus}</span>
          {activeFilterCount > 0 && !catalogoContinuo && <div className="active-filters" role="group" aria-label="Filtros aplicados">
            <span>Filtros:</span>
            {/* N-164: cada chip diz de onde veio e remove exatamente o que aplicou. */}
            {activeFilters.map((item, index) => (
              <button
                key={item.key}
                type="button"
                aria-label={`Remover filtro ${item.label}`}
                onClick={() => {
                  // N-167: sem isso, quem filtra pelo teclado era jogado ao início da página.
                  const chips = Array.from(document.querySelectorAll<HTMLElement>('.active-filters button[data-chip]'));
                  const position = chips.indexOf(document.activeElement as HTMLElement);
                  item.remove();
                  // Depois da remoção, a posição já guarda o chip que era o próximo; sobrando
                  // só o anterior, a posição passa do fim e o código cai no último.
                  (chips[position] || chips[position - 1] || document.querySelector<HTMLElement>('.active-filters__clear'))?.focus();
                }}
                data-chip={index}
              >
                {item.label} <X size={14} />
              </button>
            ))}
            <button className="active-filters__clear" type="button" onClick={clearAll}>Limpar filtros</button>
          </div>}
          {catalogLoading && !catalog.stale && (!catalogoContinuo || listProducts.length === 0) && <ProductGridSkeleton count={12} />}
          {slowCatalog && <p role="status" aria-live="polite" className="catalog-slow-note">Estamos buscando os produtos — a rede está mais lenta que o normal.</p>}
          {catalogError && <CatalogError message={catalogError} onRetry={() => setRetryKey((key) => key + 1)} />}
          {!catalogLoading && !catalogError && listProducts.length === 0 && <CatalogEmpty onClear={clearAll} filters={activeFilters} suggestion={searchCorrection} onApplySuggestion={() => { if (!searchCorrection) return; setSearchInput(searchCorrection); submitSearch(searchCorrection, true); }} similarSearches={similarSuggestions.map((item) => item.label)} onApplySimilar={(label: string) => { const chosen = similarSuggestions.find((item) => item.label === label); if (chosen?.campaign) applyCampaign(chosen.campaign); }} describePath="/contato" skuQuery={isSkuQueryActive ? query : undefined} onApplySkuQuery={() => { if (!query) return; setSearchInput(query); submitSkuExact(query); }} briefingPath={query || skuQueryActive ? '/orcamento' : null} />}
          {!catalogError && listProducts.length > 0 && (!catalogLoading || catalogoContinuo) && <>
            {/* N-090: ao refinar, a grade anterior continua visível e esmaecida em
                vez de virar esqueleto — o visitante não perde a referência. */}
            <div ref={resultsGridRef} className={`product-grid${catalog.stale ? ' is-updating' : ''}`} aria-busy={catalog.stale || undefined} style={catalog.stale ? { opacity: 0.55 } : undefined}>{listProducts.map((product, index) => <ProductCard key={product.id} product={product} priority={index < 4} categoryName={categoryNameById.get(product.mainCategoryId || '')} comparison={comparisonProps(product)} />)}</div>
            {catalogoContinuo && listProducts.length > 0 && (
              <div className="catalog-load-more">
                {(catalogMore.hasMore || catalogMore.loadingMore) && (
                <button type="button" className="button button--dark" disabled={catalogMore.loadingMore} onClick={() => catalogMore.fetchNext()}>
                  {catalogLoading ? 'Carregando mais produtos…' : 'Ver mais produtos'}
                </button>
                )}
                {/* A contagem fica mesmo quando a lista acaba: e o aviso de fim
                    para quem esta rolando e o progresso para o leitor de tela. */}
                <span className="catalog-load-more__count" role="status" aria-live="polite">
                  Mostrando {listProducts.length} de {catalog.data.total} {catalog.data.total === 1 ? 'produto' : 'produtos'}
                </span>
              </div>
            )}
            {!catalogoContinuo && totalPages > 1 && <nav className="pagination" aria-label="Paginação do catálogo">{totalPages <= 7 ? Array.from({ length: totalPages }, (_, index) => index + 1).map((numero) => (<button key={numero} type="button" className="pagination__jump" aria-current={numero === page ? 'page' : undefined} aria-label={`Ir para a página ${numero}`} onClick={() => updateParams({ pagina: numero === 1 ? null : String(numero) }, true)}>{numero}</button>)) : (<label className="pagination__select"><span className="sr-only">Ir para a página</span><select value={page} onChange={(event) => { const numero = Number(event.target.value); updateParams({ pagina: numero === 1 ? null : String(numero) }, true); }} aria-label="Ir para a página">{Array.from({ length: totalPages }, (_, index) => index + 1).map((numero) => <option key={numero} value={numero}>Página {numero}</option>)}</select></label>)}<button type="button" disabled={page <= 1} onClick={() => updateParams({ pagina: String(page - 1) }, true)}><ChevronLeft size={18} /> Anterior</button><span>Página <strong>{page}</strong> de {totalPages}</span><button type="button" disabled={page >= totalPages} onClick={() => updateParams({ pagina: String(page + 1) }, true)}>Próxima <ChevronRight size={18} /></button></nav>}
          </>}
        </section>
      </div>
      <div className="container catalog-faq-wrap"><ContextualFaq scope="catalog" /></div>
      <div className="catalog-compare-tail">
        {/* E-100: a âncora fecha a página e absorve a reserva da bandeja. Medir a
            âncora (e não a bandeja) evita que a reserva realimente a própria medida. */}
        <div className="compare-tray-anchor" aria-hidden="true" />
        <CatalogComparisonTray comparison={comparison} expanded={comparisonExpanded} notice={comparisonNotice} noticeAttempt={comparisonNoticeAttempt} onToggleExpanded={() => setComparisonExpanded((current) => !current)} onClear={clearComparison} onRemove={removeComparison} />
      </div>
    </>
  );
}
