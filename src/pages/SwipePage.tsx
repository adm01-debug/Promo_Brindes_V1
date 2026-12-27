import { ArrowLeft, ArrowRight, ArrowUp, Download, RotateCcw, Share2, Undo2 } from 'lucide-react';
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
import { campaignBriefLabels } from '../lib/campaignBrief';
import { CAMPAIGN_NAME_LIMIT, cleanCampaignName } from '../lib/campaignResult';
import { buildCampaignCard, campaignCardFileName } from '../lib/campaignShareCard';
import { withShareOrigin } from '../lib/shareLanding';
import { MAX_QUOTE_ITEMS } from '../lib/quoteItems';
import { publicSiteOrigin } from '../lib/siteOrigin';
import type { CatalogProduct } from '../types';
import type { CatalogQuery } from '../lib/catalog';
import './swipe.css';

/** Z-115: depois de oito cartas a tela conta o estilo que apareceu. */
export const SWIPE_STYLE_AFTER = 8;
const PROGRESS_KEY = STORAGE_KEYS.swipeProgress.name;
const CAMPAIGN_LINK_KEY = STORAGE_KEYS.swipeCampaign.name;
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
  const [reducedMotion, setReducedMotion] = useState(() => (
    typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ));
  const pileRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLElement | null>(null);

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

  // Z-094: "mandar para o time" gera um link assinado com a campanha, sem gravar
  // nada no banco e sem dado pessoal. O token mora na sessao, nao no historico.
  const [share, setShare] = useState<{ status: 'idle' | 'busy' | 'ready' | 'error'; url?: string }>({ status: 'idle' });
  const [linkCopied, setLinkCopied] = useState(false);
  const [campaignName, setCampaignName] = useState('');
  // Z-094: mesma imagem de story do resultado do quiz (1080x1920), sem pre?o.
  const [savingCard, setSavingCard] = useState(false);

  const savedProducts = useMemo(() => {
    const byId = new Map(deck.cards.map((product) => [product.id, product]));
    return progress.decisions
      .filter((decision) => decision.direction === 'save')
      .map((decision) => byId.get(decision.productId))
      .filter((product): product is CatalogProduct => Boolean(product));
  }, [deck.cards, progress.decisions]);
  const style = useMemo(() => swipeStyle(savedProducts, categories.data), [savedProducts, categories.data]);

  /** Z-093/Z-094: pede o token assinado ao servidor e devolve o link absoluto. */
  const requestCampaignLink = useCallback(async (): Promise<string | null> => {
    if (share.status === 'ready' && share.url) return share.url;
    setShare({ status: 'busy' });
    const payload = {
      // C04: o nome editado vence; sem ele, a sugestao do estilo vira o nome.
      n: cleanCampaignName(campaignName) || style?.name || 'Minha campanha',
      r: campaignBriefLabels(campaign),
      s: style?.statement,
      k: savedProducts.slice(0, 3).map((product) => product.sku).filter(Boolean),
      t: Math.floor(Date.now() / 1000),
    };
    try {
      const response = await fetch('/api/campaign-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(`campaign_token_${response.status}`);
      const result = (await response.json()) as { token?: string };
      if (!result.token) throw new Error('campaign_token_empty');
      const url = `${publicSiteOrigin()}/campanha/${result.token}`;
      try { window.sessionStorage.setItem(CAMPAIGN_LINK_KEY, url); } catch { /* modo privado sem storage */ }
      setShare({ status: 'ready', url });
      return url;
    } catch {
      setShare({ status: 'error' });
      return null;
    }
  }, [campaign, campaignName, savedProducts, share.status, share.url, style]);

  const copyCampaignLink = useCallback(async (known?: string, source: 'share' | 'copy' = 'copy') => {
    const url = known ?? (await requestCampaignLink());
    if (!url) {
      setAnnouncement('Não consegui gerar o link agora. Tente de novo em instantes.');
      return;
    }
    // A origem vai colada ao link para a landing de espera contar de onde veio.
    const tracked = withShareOrigin(url, 'swipe');
    try {
      await navigator.clipboard.writeText(tracked);
      setLinkCopied(true);
      trackFunnelEvent('swipe_campaign_link', { mode: 'copy' });
      // Z-118: o envio para o time tambem e um compartilhamento do resultado.
      if (source === 'share') trackFunnelEvent('swipe_share', { mode: 'copy' });
      setAnnouncement(source === 'share'
        ? 'Link copiado — cole no WhatsApp ou no e-mail do time.'
        : 'Link copiado.');
    } catch {
      setAnnouncement('Não consegui copiar. O link está no botão "Abrir o link".');
    }
  }, [requestCampaignLink]);
  const shareCampaign = useCallback(async () => {
    const url = await requestCampaignLink();
    if (!url) {
      setAnnouncement('Não consegui gerar o link agora. Tente de novo em instantes.');
      return;
    }
    const title = cleanCampaignName(campaignName) || style?.name || 'Minha campanha';
    const text = `Montei "${title}" no Modo escolha da Promo Brindes. Dá uma olhada:`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text, url });
        trackFunnelEvent('swipe_campaign_link', { mode: 'native' });
        trackFunnelEvent('swipe_share', { mode: 'native' });
        setAnnouncement('Link enviado.');
        return;
      } catch (error) {
        // Cancelou: nada aconteceu, e o link já existe para copiar depois.
        if ((error as { name?: string }).name === 'AbortError') return;
      }
    }
    await copyCampaignLink(url, 'share');
  }, [campaignName, copyCampaignLink, requestCampaignLink, style]);

  const styleName = cleanCampaignName(campaignName) || style?.name || 'Minha campanha';
  /**
   * Z-094: o link sozinho nao vira story. O cartao leva nome, recorte da campanha
   * e o estilo escolhido; o link entra depois em "Mandar para o time".
   */
  const downloadCard = useCallback(async () => {
    if (savingCard) return;
    setSavingCard(true);
    setAnnouncement('Preparando o cartão.');
    try {
      const blob = await buildCampaignCard({
        name: styleName,
        chips: [...campaignBriefLabels(campaign), style?.name].filter((chip): chip is string => Boolean(chip)),
        mechanics: savedProducts.slice(0, 3).map((product) => product.name).filter(Boolean),
        url: share.url ?? null,
        siteOrigin: publicSiteOrigin(),
      }, 'story');
      const href = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = href;
      link.download = campaignCardFileName(styleName, 'story');
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(href);
      trackFunnelEvent('swipe_campaign_link', { mode: 'copy' });
      setAnnouncement('Cartão salvo — pronto para o story.');
    } catch {
      setAnnouncement('Não consegui montar o cartão agora. Use o link.');
    } finally {
      setSavingCard(false);
    }
  }, [campaign, savedProducts, savingCard, share.url, style?.name, styleName]);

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

  // Z-119: quando o controle que agiu sai da tela com a carta, o foco nao pode
  // cair no body — ele volta para a carta atual em vez de recomecar a pagina.
  const keepFocusOnCard = useCallback(() => {
    requestAnimationFrame(() => {
      const active = typeof document === 'undefined' ? null : document.activeElement;
      if (active && active !== document.body) return;
      cardRef.current?.focus({ preventScroll: true });
    });
  }, []);

  const commit = useCallback((direction: SwipeDirection) => {
    const product = deck.cards[currentIndexRef.current];
    if (!product) return;
    if (direction === 'open') {
      void navigate(`/produto/${product.slug}`);
      return;
    }
    const wasInCart = cartItems.some((item) => item.productId === product.id);
    if (direction === 'save' && !wasInCart && cartItems.length >= MAX_QUOTE_ITEMS) {
      // `addProduct` não adiciona no limite, só abre a seleção com o aviso: a carta fica na pilha.
      addProduct(product, undefined, undefined, { quiet: true });
      setAnnouncement(`Sua seleção chegou ao limite de ${cartItems.length} produtos. Remova uma referência para incluir outra.`);
      return;
    }
    if (direction === 'save') {
      // Z-111: sem abrir a gaveta, salvar no baralho tem que dizer alguma coisa.
      if (!wasInCart) addProduct(product, undefined, undefined, { quiet: true });
      setReasonFor(product);
      setAnnouncement(`Item salvo na seleção: ${product.name}.`);
    } else {
      setAnnouncement(`Item descartado: ${product.name}.`);
    }
    trackFunnelEvent('swipe_card', {
      direcao: direction === 'save' ? 'guardar' : 'descartar',
      posicao_faixa: positionBand(currentIndexRef.current + 1),
    });
    keepFocusOnCard();
    setProgress((state) => {
      const next: SwipeProgress = {
        index: state.index + 1,
        decisions: [...state.decisions, { productId: product.id, direction, wasInCart }],
        tutorialDone: true,
      };
      writeProgress(next);
      return next;
    });
  }, [addProduct, cartItems, deck.cards, keepFocusOnCard, navigate]);

  const gesture = useSwipeCard(width, commit);

  const undo = useCallback(() => {
    keepFocusOnCard();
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
  }, [keepFocusOnCard, removeItem]);

  // Z-119: sem animacao de arrasto quando o sistema pede movimento reduzido — a
  // preferencia pode mudar com a pagina aberta.
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReducedMotion(query.matches);
    apply();
    query.addEventListener?.('change', apply);
    return () => query.removeEventListener?.('change', apply);
  }, []);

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
    // `done`: a pilha sai da tela no resultado e volta ao recomecar o baralho.
  }, [loading, done]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  // Z-114: o item pode já estar na seleção com cor ou variante; o motivo vai na chave dele.
  const reasonItem = reasonFor ? cartItems.find((item) => item.productId === reasonFor.id) : undefined;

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
            {filteredQuery && deck.completed && !progress.tutorialDone && (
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
                      cardRef={layer === 'top' ? cardRef : undefined}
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
          </>
        )}

        {/* Z-114: fora do bloco da carta, para a última guardada também perguntar o motivo. */}
        {reasonFor && reasonItem && (
          <div className="swipe-reason">
            <QuoteReasonPicker
              key={reasonFor.id}
              itemName={reasonFor.name}
              value={reasonItem.motivo}
              titleId="swipe-reason-title"
              onSave={(motivo) => {
                setItemReason(reasonItem.key, motivo);
                setReasonFor(null);
              }}
              onSkip={() => {
                setItemReason(reasonItem.key, undefined);
                setReasonFor(null);
              }}
            />
          </div>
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

        {/* Z-116: seleção já na gaveta, "mandar para o time" e catálogo. O cartão do link /campanha/<token>
            é gerado por api/og-card.ts (`campaignCardImage`, Z-243); a capa estática só vale sem token.
            Não existe tipo `swipe`. */}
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
            {/* Z-094: o proximo passo depois de escolher e levar a selecao para o time. */}
            <div className="swipe-team">
              <h3 id="swipe-team-title">Levar a seleção para o time</h3>
              <p id="swipe-team-help">
                O link leva o nome da campanha, o estilo e as peças escolhidas. Não vai nome, e-mail nem telefone.
              </p>
              <label className="swipe-team__label" htmlFor="swipe-team-name">Nome da campanha</label>
              <input
                id="swipe-team-name"
                className="swipe-team__input"
                type="text"
                maxLength={CAMPAIGN_NAME_LIMIT}
                placeholder={style?.name ?? 'Ex.: Boas-vindas de janeiro'}
                value={campaignName}
                onChange={(event) => {
                  setCampaignName(event.target.value);
                  // Nome novo pede link novo: o anterior guarda o nome antigo.
                  if (share.status === 'ready') setShare({ status: 'idle' });
                }}
                aria-describedby="swipe-team-help"
              />
              <div className="swipe-actions">
                <button
                  type="button"
                  className="swipe-actions__side"
                  onClick={() => { void downloadCard(); }}
                  disabled={savingCard}
                >
                  <Download size={16} aria-hidden="true" />
                  {savingCard ? 'Gerando o cartão...' : 'Baixar cartão'}
                </button>
                <button
                  type="button"
                  className="swipe-actions__primary"
                  onClick={() => { void shareCampaign(); }}
                  disabled={share.status === 'busy'}
                  aria-describedby="swipe-team-help"
                >
                  <Share2 size={16} aria-hidden="true" />
                  {share.status === 'busy' ? 'Preparando o link...' : 'Mandar para o time'}
                </button>
                <button
                  type="button"
                  className="swipe-actions__side"
                  onClick={() => { void copyCampaignLink(); }}
                  disabled={share.status === 'busy'}
                >
                  {linkCopied ? 'Link copiado' : 'Copiar link'}
                </button>
                {share.status === 'ready' && share.url && (
                  <a className="swipe-actions__side" href={withShareOrigin(share.url, 'swipe')} target="_blank" 
rel="noreferrer">
                    Abrir o link
                  </a>
                )}
              </div>
              {share.status === 'error' && (
                <p className="swipe-team__error" role="alert">
                  O link não saiu agora. A seleção continua guardada neste navegador.
                </p>
              )}
            </div>
            <button
              type="button"
              className="text-button swipe-undo"
              onClick={() => {
                update({ ...EMPTY_PROGRESS, tutorialDone: true });
                setReasonFor(null);
                setShare({ status: 'idle' });
                setLinkCopied(false);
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
