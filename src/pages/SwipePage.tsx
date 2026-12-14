import { ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { publicPageMeta } from '../../shared/pageMeta';
import { InternalBreadcrumbs } from '../components/InternalBreadcrumbs';
import { QuoteReasonPicker } from '../components/QuoteReasonPicker';
import { Seo } from '../components/Seo';
import { SwipeCard } from '../components/swipe/SwipeCard';
import { useSwipeCard, swipeDirectionFor, type SwipeDirection } from '../components/gesture/useSwipeCard';
import { useQuoteCart } from '../context/quoteCart';
import { positionBand, trackFunnelEvent } from '../lib/analytics';
import { buildCampaignCatalogUrl, resolveCampaignFilters } from '../lib/campaignPresets';
import { CURADOS_SKUS } from '../lib/feedCurados';
import { useCatalog, useAllCategories } from '../lib/hooks';
import { SWIPE_MIN_CARDS, buildSwipeDeck, cardWhy } from '../lib/swipeDeck';
import { swipeStyle } from '../lib/swipeStyle';
import { STORAGE_KEYS } from '../lib/storageKeys';
import type { CatalogProduct } from '../types';
import type { CatalogQuery } from '../lib/catalog';
import './swipe.css';

/** Z-115: depois de oito cartas a tela conta o estilo que apareceu. */
export const SWIPE_STYLE_AFTER = 8;
const PROGRESS_KEY = STORAGE_KEYS.swipeProgress.name;
const CURADOS_QUERY: CatalogQuery = { profile: 'all', skus: CURADOS_SKUS, pageSize: 40 };

interface SwipeDecision {
  productId: string;
  direction: 'save' | 'discard';
  /** O item já estava na seleção antes da carta: desfazer não pode apagar o anterior. */
  wasInCart: boolean;
}

interface SwipeProgress {
  index: number;
  decisions: SwipeDecision[];
  tutorialDone: boolean;
}

const EMPTY_PROGRESS: SwipeProgress = { index: 0, decisions: [], tutorialDone: false };

function readProgress(): SwipeProgress {
  if (typeof window === 'undefined') return EMPTY_PROGRESS;
  try {
    const parsed: unknown = JSON.parse(window.sessionStorage.getItem(PROGRESS_KEY) ?? 'null');
    if (!parsed || typeof parsed !== 'object') return EMPTY_PROGRESS;
    const value = parsed as Partial<SwipeProgress>;
    const decisions = Array.isArray(value.decisions)
      ? value.decisions.filter((entry): entry is SwipeDecision => Boolean(entry)
        && typeof entry.productId === 'string'
        && (entry.direction === 'save' || entry.direction === 'discard'))
        .map((entry) => ({ ...entry, wasInCart: entry.wasInCart === true }))
      : [];
    return {
      index: Number.isInteger(value.index) && (value.index as number) >= 0 ? (value.index as number) : 0,
      decisions,
      tutorialDone: value.tutorialDone === true,
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

function writeProgress(progress: SwipeProgress) {
  try {
    window.sessionStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Sem armazenamento a escolha continua valendo nesta tela.
  }
}

/** A carta entra sem cor escolhida; a chave segue a regra do carrinho (`addProduct`). */
function itemKeyFor(productId: string): string {
  return `${productId}::sem-cor`;
}

export default function SwipePage() {
  const cart = useQuoteCart();
  const navigate = useNavigate();
  // A carta mostra a categoria-pai ("Canecas", não "Canecas de porcelana").
  const categories = useAllCategories();
  const [progress, setProgress] = useState<SwipeProgress>(readProgress);
  const [reasonFor, setReasonFor] = useState<CatalogProduct | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [width, setWidth] = useState(320);
  const [reducedMotion, setReducedMotion] = useState(false);
  const pileRef = useRef<HTMLDivElement | null>(null);

  const campaign = cart.campaign;
  const filteredQuery = useMemo<CatalogQuery | null>(() => {
    if (!campaign) return null;
    const filters = resolveCampaignFilters(campaign, categories.data);
    return {
      profile: filters.profile ?? 'all',
      search: filters.search,
      materials: filters.materials,
      colors: filters.colors,
      personalizable: filters.personalizable,
      maxMinQuantity: filters.maxMinQuantity,
      categoryIds: filters.categoryIds,
      pageSize: 40,
    };
  }, [campaign, categories.data]);

  const filtered = useCatalog(filteredQuery ?? {}, 0, Boolean(filteredQuery));
  const curatedEnabled = !filteredQuery || (!filtered.loading && filtered.data.products.length < SWIPE_MIN_CARDS);
  const curated = useCatalog(CURADOS_QUERY, 0, curatedEnabled);

  const loading = (Boolean(filteredQuery) && filtered.loading) || (curatedEnabled && curated.loading);
  const failed = Boolean(filteredQuery) && Boolean(filtered.error) && !filtered.data.products.length && !curated.data.products.length;

  const deck = useMemo(
    () => buildSwipeDeck(filteredQuery ? filtered.data.products : [], curated.data.products),
    [filteredQuery, filtered.data.products, curated.data.products],
  );

  const index = Math.min(progress.index, deck.cards.length);
  const done = !loading && deck.cards.length > 0 && index >= deck.cards.length;
  const pile = deck.cards.slice(index, index + 3);
  const current = pile[0];
  const currentIndexRef = useRef(index);
  currentIndexRef.current = index;

  const savedProducts = useMemo(() => {
    const byId = new Map(deck.cards.map((product) => [product.id, product]));
    return progress.decisions
      .filter((decision) => decision.direction === 'save')
      .map((decision) => byId.get(decision.productId))
      .filter((product): product is CatalogProduct => Boolean(product));
  }, [deck.cards, progress.decisions]);
  const style = useMemo(() => swipeStyle(savedProducts, categories.data), [savedProducts, categories.data]);
  const styleVisible = progress.decisions.length >= SWIPE_STYLE_AFTER || done;

  const categoryNameFor = useCallback((product: CatalogProduct) => {
    const id = product.mainCategoryId || product.categoryId;
    return id ? categories.data.find((category) => category.id === id)?.name : undefined;
  }, [categories.data]);

  const catalogUrl = useMemo(() => {
    if (!campaign) return '/catalogo';
    return buildCampaignCatalogUrl({
      moment: campaign.moment,
      audience: campaign.audience,
      scale: campaign.scale,
      mood: campaign.mood,
    });
  }, [campaign]);

  const update = useCallback((patch: Partial<SwipeProgress>) => {
    setProgress((current) => {
      const next = { ...current, ...patch };
      writeProgress(next);
      return next;
    });
  }, []);

  const { addProduct, items: cartItems, removeItem, setItemReason } = cart;

  const commit = useCallback((direction: SwipeDirection) => {
    const product = deck.cards[currentIndexRef.current];
    if (!product) return;
    if (direction === 'open') {
      void navigate(`/produto/${product.slug}`);
      return;
    }
    const wasInCart = cartItems.some((item) => item.productId === product.id);
    if (direction === 'save') {
      // Z-111: sem abrir a gaveta, salvar no baralho tem que dizer alguma coisa.
      if (!wasInCart) addProduct(product, undefined, undefined, { quiet: true });
      setReasonFor(product);
      setAnnouncement(`${product.name} salvo na seleção.`);
    } else {
      setAnnouncement(`${product.name} descartado.`);
    }
    trackFunnelEvent('swipe_card', { posicao_faixa: positionBand(currentIndexRef.current + 1) });
    setProgress((state) => {
      const next: SwipeProgress = {
        index: state.index + 1,
        decisions: [...state.decisions, { productId: product.id, direction, wasInCart }],
        tutorialDone: true,
      };
      writeProgress(next);
      return next;
    });
  }, [addProduct, cartItems, deck.cards, navigate]);

  const gesture = useSwipeCard(width, commit);

  const undo = useCallback(() => {
    setProgress((state) => {
      const last = state.decisions[state.decisions.length - 1];
      if (!last) return state;
      if (last.direction === 'save' && !last.wasInCart) removeItem(itemKeyFor(last.productId));
      const next: SwipeProgress = {
        index: Math.max(0, state.index - 1),
        decisions: state.decisions.slice(0, -1),
        tutorialDone: state.tutorialDone,
      };
      writeProgress(next);
      return next;
    });
    setReasonFor(null);
    setAnnouncement('Última carta desfeita.');
  }, [removeItem]);

  // Z-118: o funil mede a entrada do modo escolha uma vez por visita.
  useEffect(() => {
    trackFunnelEvent('swipe_start', { origem: 'swipe' });
  }, []);

  useEffect(() => {
    if (!done) return;
    trackFunnelEvent('swipe_finish', { posicao_faixa: positionBand(progress.decisions.length) });
    // Só na virada para o resultado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  useLayoutEffect(() => {
    const element = pileRef.current;
    if (!element) return;
    const measure = () => setWidth(element.clientWidth || 320);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [loading]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  const savedCount = savedProducts.length;
  const reviewed = progress.decisions.length;

  return (
    <main className="swipe-page">
      <Seo title={publicPageMeta.escolher.title} description={publicPageMeta.escolher.description} path="/escolher" />
      <div className="container">
        <InternalBreadcrumbs steps={[{ label: 'Modo escolha' }]} />
      </div>
      <section className="container swipe-head" aria-labelledby="swipe-title">
        <span className="swipe-head__kicker">Uma carta por vez</span>
        <h1 id="swipe-title">Escolha no olho,<br /><em>sem abrir dez abas.</em></h1>
        <p className="swipe-head__lead">
          Direita guarda, esquerda descarta, cima abre a ficha.
          {campaign ? ' O baralho já vem filtrado pela sua campanha.' : ''}
        </p>
        {reviewed > 0 && (
          <p className="swipe-head__progress">{reviewed} de {deck.cards.length} cartas · {savedCount} na seleção</p>
        )}
      </section>

      <section className="container swipe-stage" aria-label="Cartas para escolher">
        <p role="status" aria-live="polite" className="swipe-stage__status">{announcement}</p>

        {loading && <p role="status">Carregando cartas…</p>}
        {failed && (
          <p role="status">
            Não foi possível carregar as cartas agora. <Link to="/catalogo">Ver o catálogo inteiro</Link>.
          </p>
        )}
        {!loading && !failed && !deck.cards.length && (
          <p role="status">
            A curadoria está vazia neste momento. <Link to="/catalogo">Ver o catálogo inteiro</Link>.
          </p>
        )}

        {!done && current && (
          <>
            {deck.completed && !progress.tutorialDone && (
              <p className="swipe-stage__note">
                O filtro da campanha devolveu menos de {SWIPE_MIN_CARDS} cartas; o baralho completou com curados sem filtro.
              </p>
            )}
            {!progress.tutorialDone && index === 0 && (
              <div className="swipe-tutorial">
                <span className="swipe-tutorial__gesture" aria-hidden="true">
                  <ArrowLeft size={18} /> <ArrowUp size={18} /> <ArrowRight size={18} />
                </span>
                <p>Arraste para os lados para decidir; para cima, abre a ficha.</p>
                <button type="button" className="text-button" onClick={() => update({ tutorialDone: true })}>Já entendi</button>
              </div>
            )}

            <div className={`swipe-pile${reducedMotion ? ' is-static' : ''}`} ref={pileRef}>
              {/* Setas e espaço também decidem; os botões abaixo dão o mesmo
                  resultado para quem usa toque assistido. */}
              {/* Atalhos de teclado numa região nomeada: o leitor de tela anuncia a
                  pilha e as setas só funcionam com ela em foco (WAI-ARIA SCR29). */}
              {/* eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions */}
              <div
                className="swipe-pile__keys"
                role="region"
                aria-label="Pilha de cartas"
                tabIndex={0}
                onKeyDown={(event) => {
                  const direction = swipeDirectionFor(event.key);
                  if (!direction) return;
                  event.preventDefault();
                  commit(direction);
                }}
              >
                {pile.slice().reverse().map((product, position) => {
                  const layer = position === pile.length - 1 ? 'top' : position === 0 ? 'bottom' : 'middle';
                  return (
                    <SwipeCard
                      key={product.id}
                      product={product}
                      why={cardWhy(product, categoryNameFor(product))}
                      categoryName={categoryNameFor(product)}
                      layer={layer}
                      offset={gesture.offset}
                      dragging={gesture.dragging}
                      reducedMotion={reducedMotion}
                      handlers={layer === 'top' ? gesture.handlers : undefined}
                    />
                  );
                })}
              </div>
            </div>

            <div className="swipe-actions" role="group" aria-label="Ações da carta">
              <button type="button" className="swipe-actions__side" onClick={() => commit('discard')}>
                <ArrowLeft size={18} aria-hidden="true" /> Descartar
              </button>
              <button type="button" className="swipe-actions__side" onClick={() => commit('open')}>
                <ArrowUp size={18} aria-hidden="true" /> Abrir ficha
              </button>
              <button type="button" className="swipe-actions__primary" onClick={() => commit('save')}>
                Guardar <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>

            {reviewed > 0 && (
              <button type="button" className="text-button swipe-undo" onClick={undo}>
                <Undo2 size={16} aria-hidden="true" /> Desfazer a última carta
              </button>
            )}

            {reasonFor && (
              <div className="swipe-reason">
                <QuoteReasonPicker
                  itemName={reasonFor.name}
                  value={cartItems.find((item) => item.productId === reasonFor.id)?.motivo}
                  titleId="swipe-reason-title"
                  onSave={(motivo) => {
                    setItemReason(itemKeyFor(reasonFor.id), motivo);
                    setReasonFor(null);
                  }}
                  onSkip={() => setReasonFor(null)}
                />
              </div>
            )}
          </>
        )}

        {styleVisible && style && (
          <aside className="swipe-style" aria-labelledby="swipe-style-title">
            <p className="swipe-style__kicker">Até aqui</p>
            <h2 id="swipe-style-title">{style.name}</h2>
            <p>{style.statement}</p>
          </aside>
        )}

        {styleVisible && !style && reviewed >= SWIPE_STYLE_AFTER && (
          <aside className="swipe-style swipe-style--empty" aria-labelledby="swipe-style-empty-title">
            <h2 id="swipe-style-empty-title">Nada te convenceu?</h2>
            <p>Conte o que você procura: o time acha a peça com você, sem repetir o que já foi descartado.</p>
            <div className="swipe-actions">
              <Link className="swipe-actions__side" to="/contato">Contar o que procuro</Link>
              <Link className="swipe-actions__primary" to={catalogUrl}>Ver o catálogo</Link>
            </div>
          </aside>
        )}

        {done && (
          <section className="swipe-result" aria-labelledby="swipe-result-title">
            <h2 id="swipe-result-title">
              {savedCount > 0 ? `${savedCount} ${savedCount === 1 ? 'item na seleção' : 'itens na seleção'}` : 'Escolha encerrada'}
            </h2>
            <p>
              {savedCount > 0
                ? 'A seleção está pronta para virar briefing — o motivo de cada escolha ajuda o time a montar a proposta.'
                : 'Você descartou tudo desta rodada. O catálogo inteiro continua aberto quando quiser voltar.'}
            </p>
            <div className="swipe-actions">
              <button type="button" className="swipe-actions__primary" onClick={() => cart.setDrawerOpen(true, 'button')}>
                Abrir a seleção
              </button>
              <Link className="swipe-actions__side" to={catalogUrl}>Ver tudo no catálogo</Link>
            </div>
            <button
              type="button"
              className="text-button swipe-undo"
              onClick={() => {
                update({ ...EMPTY_PROGRESS, tutorialDone: true });
                setAnnouncement('Baralho reiniciado.');
              }}
            >
              <RotateCcw size={16} aria-hidden="true" /> Recomeçar o baralho
            </button>
          </section>
        )}
      </section>
    </main>
  );
}
