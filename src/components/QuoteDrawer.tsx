import { ArrowRight, BookOpen, Check, ChevronDown, ChevronUp, Copy, MessageCircle, Minus, Plus, Share2, ShoppingBag, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuoteCart } from '../context/quoteCart';
import { useCustomerAuth } from '../context/customerAuth';
import { loadJourneyIdentity } from '../lib/feedJourneyIdentity';
import { loadKnownIdentity } from '../lib/journeyIdentityStore';
import { ClearSelectionConfirm } from './ClearSelectionConfirm';
import { DownloadPackLink } from './product/DownloadPackLink';
import { minimumQuantityNotice } from '../lib/quantityAdjustment';
import { campaignBriefLabels } from '../lib/campaignBrief';
import { briefingToToken, normalizeQuoteBriefing, quoteBriefingLine } from '../lib/quoteBriefing';
import { approvalUrl } from '../lib/approval';
import { loadQuoteDraft } from '../lib/quoteDraft';
import { replaceBrokenProductImage } from '../lib/images';
import { createPersistentSharedSelection, managedSharedSelectionTokens, persistentTokenFromUrl, revokePersistentSharedSelection, sharedSelectionUrl, MAX_SHARED_SELECTION_ITEMS } from '../lib/sharedSelection';
import { buildSelectionWhatsAppHref } from '../lib/whatsappContact';
import { trackFunnelEvent, type OverlayCloseVia } from '../lib/analytics';
import { persistentSharedSelectionsEnabled, quoteDecisionGroupsEnabled } from '../lib/siteFeatureFlags';
import { handoffMessage, whatsappHandoffUrl, withCoverToken } from '../lib/handoffLink';
import { publicSiteOrigin } from '../lib/siteOrigin';
import { useOverlayHistory } from '../lib/useOverlayHistory';
import { useDialogLayer } from '../lib/dialogLayer';
import { backdropDismissProps } from '../lib/overlayDismiss';
import { quoteLinkState } from '../lib/quoteOrigin';
import { OverlayCloseButton } from './OverlayCloseButton';
import { QuoteReasonPicker } from './QuoteReasonPicker';
import MagazineModelPreview from './magazine/MagazineModelPreview';
import { readMagazineModel, rememberMagazineModel } from '../lib/magazineModelPreference';
import MagazineItemTuning from './magazine/MagazineItemTuning';
import { useMagazineItemTuning } from '../lib/magazineItemTuning';
import { useBrandKit } from '../context/brandKit';
import LogoConsentField from './magazine/LogoConsentField';
import { brandingWithLogoConsent, canConsentLogo } from '../lib/magazineLogo';
import { magazineItemsFromQuoteItems } from '../lib/magazineFromSelection';
import { loadProductContent } from '../lib/productContent';
import { usageIndex, type UsageIndex } from '../lib/usageIndex';
import { resumirUsoDaSelecao } from '../lib/usageIndexSelection';
import { fetchProductsByIds } from '../lib/catalog';
import { approvalLeadTime, approvalLeadTimeSentence } from '../lib/approvalLeadTime';

export function QuoteDrawer() {
  const cart = useQuoteCart();
  const { user } = useCustomerAuth();
  // Z-095: a gaveta é um dos três lugares que usam o nome de quem está aqui.
  const [primeiroNome, setPrimeiroNome] = useState(() => loadJourneyIdentity().name?.split(' ')[0] ?? '');
  useEffect(() => {
    let vivo = true;
    void loadKnownIdentity({ signedIn: Boolean(user) }).then((conhecida) => {
      if (vivo) setPrimeiroNome(conhecida.name?.split(' ')[0] ?? '');
    });
    return () => { vivo = false; };
  }, [user]);
  const saudacao = primeiroNome ? `, ${primeiroNome}` : '';
  const campaignLabels = campaignBriefLabels(cart.campaign);
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // N-046: o painel vive na URL (`?selecao=1`), como o detalhe de datas. Assim
  // sobrevive ao recarregamento, abre por link e o gesto de voltar desfaz a
  // abertura em vez de abandonar a página — sem entrada extra no histórico.
  const selectionInUrl = searchParams.get('selecao') === '1';
  const drawerOpen = cart.drawerOpen || selectionInUrl;
  const closeRef = useRef<HTMLButtonElement>(null);
  const clearTriggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  // Z-219: chip opcional de amostra; entra no texto, nunca como promessa.
  const [sampleRequest, setSampleRequest] = useState(false);
  // Z-219: a conversa no WhatsApp leva so o que a pessoa preencheu aqui — nome
  // da campanha, briefing, itens e o link efemero das referencias.
  const whatsappHref = buildSelectionWhatsAppHref({
    campaignName: cart.selectionTitle,
    briefing: campaignLabels,
    items: cart.items,
    selectionUrl: sharedSelectionUrl(cart.items),
    sample: sampleRequest,
  });
  // N-041: o manipulador de teclado lê a confirmação por referência. Antes ela
  // era dependência do efeito do painel, e abrir/fechar a confirmação refazia
  // trava de rolagem e devolução de foco do painel inteiro.
  const confirmClearRef = useRef(confirmClear);
  confirmClearRef.current = confirmClear;
  const [shareState, setShareState] = useState<'idle' | 'preparing' | 'copied' | 'shared' | 'limited' | 'error'>('idle');
  // Z-098: "Me manda no WhatsApp" cria o link e abre a conversa com a mensagem pronta.
  const [handoffState, setHandoffState] = useState<'idle' | 'preparing' | 'copied' | 'error'>('idle');
  const [managedShareTokens, setManagedShareTokens] = useState<string[]>(managedSharedSelectionTokens);
  const [quantityDrafts, setQuantityDrafts] = useState<Record<string, string>>({});
  const [quantityNotices, setQuantityNotices] = useState<Record<string, string>>({});
  // Z-193: previa da revista dentro da gaveta, com o modelo ja escolhido pelo
  // visitante lembrado no navegador; "Ver como revista" so existe quando o link
  // persistente esta ligado, porque a revista vive em /revista/<token>.
  const [showMagazinePreview, setShowMagazinePreview] = useState(false);
  const [magazineModel, setMagazineModel] = useState(readMagazineModel);
  const [openingMagazine, setOpeningMagazine] = useState(false);
  const magazineItems = useMemo(() => magazineItemsFromQuoteItems(cart.items), [cart.items]);
  // Z-193: a previa permite reordenar e ocultar itens sem mexer na selecao.
  const magazineTuning = useMagazineItemTuning(magazineItems);
  // Z-243: a previa da revista usa o nome e a cor de destaque da marca ativa —
  // o kit da conta quando ha sessao, o rascunho local quando nao ha.
  const { active: marcaAtiva } = useBrandKit();
  // Z-194: o logo so entra no link com esta caixa marcada; nasce desmarcada.
  const [logoConsent, setLogoConsent] = useState(false);
  const linkBranding = marcaAtiva
    ? brandingWithLogoConsent(
      {
        ...(marcaAtiva.nome ? { marca: marcaAtiva.nome } : {}),
        ...(marcaAtiva.paleta.length ? { paleta: marcaAtiva.paleta } : {}),
        ...(marcaAtiva.acento ? { principal: marcaAtiva.acento } : {}),
      },
      marcaAtiva.logoAssetId,
      logoConsent,
    )
    : null;
  // Z-073/D11: o motivo se edita na própria gaveta, um item por vez.
  const [reasonEditor, setReasonEditor] = useState<string | null>(null);
  // Z-122: a seleção avisa quanto do que foi escolhido vive na rotina. O índice
  // vem do conteúdo do próprio SKU; item sem conteúdo não entra na conta.
  const [usoPorSku, setUsoPorSku] = useState<Record<string, UsageIndex | null>>({});
  /** Z-159: prazo publicado por produto da seleção; a gaveta cobre o item mais lento. */
  const [prazosDaSelecao, setPrazosDaSelecao] = useState<Record<string, number | null>>({});
  const skusDaSelecao = cart.items.map((item) => item.sku);
  const assinaturaSkus = [...new Set(skusDaSelecao)].sort().join('|');
  // N-030: quantidade digitada e ainda não confirmada (sem blur/Enter) não pode
  // sumir quando o painel fecha por Esc, clique fora, botão ou troca de rota.
  const quantityDraftsRef = useRef(quantityDrafts);
  quantityDraftsRef.current = quantityDrafts;
  const commitDraftsOnCloseRef = useRef<() => void>(() => undefined);
  commitDraftsOnCloseRef.current = () => {
    const drafts = quantityDraftsRef.current;
    const keys = Object.keys(drafts);
    if (!keys.length) return;
    for (const key of keys) {
      const item = cart.items.find((candidate) => candidate.key === key);
      if (!item) continue;
      const isKit = Boolean(item.kitGroupId && item.kitQuantity && item.unitsPerKit);
      const minimum = isKit ? Math.ceil(item.minQuantity / (item.unitsPerKit || 1)) : item.minQuantity;
      const draft = drafts[key];
      const requested = draft ? Number(draft) : minimum;
      if (isKit && item.kitGroupId) cart.updateKitQuantity(item.kitGroupId, requested);
      else cart.updateQuantity(item.key, requested);
    }
    setQuantityDrafts({});
  };

  // E-086: rascunho de quantidade de item removido (ou da seleção limpa) não fica pendurado.
  useEffect(() => {
    setQuantityDrafts((drafts) => {
      const keys = new Set(cart.items.map((item) => item.key));
      const kept = Object.entries(drafts).filter(([key]) => keys.has(key));
      return kept.length === Object.keys(drafts).length ? drafts : Object.fromEntries(kept);
    });
  }, [cart.items]);

  // E-074: "Link copiado" descreve a seleção de antes; qualquer mudança nela volta ao estado inicial.
  useEffect(() => {
    setShareState((state) => (state === 'copied' || state === 'shared' || state === 'limited' ? 'idle' : state));
  }, [cart.items]);

  useEffect(() => {
    if (drawerOpen) setManagedShareTokens(managedSharedSelectionTokens());
    else commitDraftsOnCloseRef.current();
  }, [drawerOpen]);

  const closeClearConfirmation = useCallback(() => {
    setConfirmClear(false);
    window.requestAnimationFrame(() => clearTriggerRef.current?.focus());
  }, []);

  useEffect(() => {
    cart.setDrawerOpen(selectionInUrl, 'auto');
    // A regra sugere incluir `cart` (não apenas setDrawerOpen, que é estável
    // por vir de useState). `cart` é o valor memoizado do contexto e ganha
    // nova referência a cada mudança de estado do carrinho — incluí-lo faria
    // este efeito fechar o drawer a cada edição de item, mesmo sem navegação.
    // Só a rota deve fechar o drawer; o parâmetro da N-046 acompanha.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, selectionInUrl]);

  // N-046: fechar tira o parâmetro da URL; abrir põe. `replace` para não
  // empilhar uma entrada por clique com o painel já aberto.
  function setDrawerOpen(open: boolean, via: OverlayCloseVia = 'action') {
    if (open) cart.setDrawerOpen(open); else cart.closeDrawer(via);
    const current = new URLSearchParams(location.search);
    const hasParam = current.get('selecao') === '1';
    if (open === hasParam) return;
    if (open) current.set('selecao', '1'); else current.delete('selecao');
    void navigate({ pathname: location.pathname, search: current.toString(), hash: location.hash }, { replace: true });
  }

  useEffect(() => {
    // Voltar a uma URL com `?selecao=1` precisa reabrir o painel mesmo sem o
    // estado do carrinho; sair da URL fecha.
    if (selectionInUrl !== cart.drawerOpen) cart.setDrawerOpen(selectionInUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectionInUrl]);

  // N-029: o gesto de voltar fecha o painel, em vez de abandonar a página.
  useOverlayHistory(drawerOpen, () => setDrawerOpen(false, 'navigation'));

  // N-032: o papel de diálogo (trava de rolagem, escape, armadilha de foco e
  // devolução de foco) vem de um lugar só; aqui fica apenas o que é do painel.
  useDialogLayer({
    open: drawerOpen,
    layerRef: dialogRef,
    onEscape: () => setDrawerOpen(false, 'escape'),
    focusOnOpen: () => { if (!confirmClearRef.current) closeRef.current?.focus(); },
    restoreWhen: 'inside',
    suspended: () => confirmClearRef.current,
  });

  useEffect(() => {
    if (drawerOpen && cart.itemCount === 0) closeRef.current?.focus();
  }, [drawerOpen, cart.itemCount]);

  useEffect(() => {
    if (!drawerOpen || !assinaturaSkus) return;
    const skus = assinaturaSkus.split('|');
    let active = true;
    void Promise.all(skus.map(async (sku) => {
      const conteudo = await loadProductContent(sku).catch(() => null);
      return [sku, usageIndex(conteudo)] as const;
    })).then((pares) => {
      if (!active) return;
      setUsoPorSku(Object.fromEntries(pares));
    }).catch(() => { if (active) setUsoPorSku({}); });
    return () => { active = false; };
  }, [drawerOpen, assinaturaSkus]);

  const usoDaSelecao = resumirUsoDaSelecao(skusDaSelecao.map((sku) => usoPorSku[sku]));
  // Z-159: o `QuoteItem` não guarda o prazo publicado; a gaveta hidrata do
  // catálogo. Sem prazo em nenhum item a camada some — nunca inventar data.
  const idsDaSelecao = cart.items.map((item) => item.productId).filter(Boolean);
  const assinaturaIds = [...new Set(idsDaSelecao)].sort().join('|');
  useEffect(() => {
    if (!drawerOpen || !assinaturaIds) { setPrazosDaSelecao({}); return; }
    const controller = new AbortController();
    const ids = assinaturaIds.split('|');
    void fetchProductsByIds(ids, controller.signal, ids.length)
      .then((produtos) => {
        if (controller.signal.aborted) return;
        setPrazosDaSelecao(Object.fromEntries(produtos.map((produto) => [produto.id, produto.leadTimeDays ?? null])));
      })
      .catch(() => { if (!controller.signal.aborted) setPrazosDaSelecao({}); });
    return () => controller.abort();
  }, [drawerOpen, assinaturaIds]);
  const prazoDaSelecao = approvalLeadTime(
    cart.items.map((item) => ({ leadTimeDays: prazosDaSelecao[item.productId] ?? null })),
  );
  const prazoFrase = approvalLeadTimeSentence(prazoDaSelecao);
  const itemMaisFraco = usoDaSelecao
    ? cart.items.reduce<typeof cart.items[number] | null>((fraco, item) => {
      const indice = usoPorSku[item.sku];
      if (!indice) return fraco;
      if (!fraco) return item;
      const atual = usoPorSku[fraco.sku];
      return !atual || indice.valor < atual.valor ? item : fraco;
    }, null)
    : null;

  /** Z-098: link persistente (ou legado) usado pelo compartilhar e pelo WhatsApp. */
  async function ensureSelectionUrl(): Promise<string | null> {
    if (!persistentSharedSelectionsEnabled) return sharedSelectionUrl(cart.items);
    const persistent = await createPersistentSharedSelection(cart.items, linkBranding, logoConsent);
    setManagedShareTokens(managedSharedSelectionTokens());
    return persistent.url;
  }

  /** Z-098: capa assinada (`?c=`) com nome, briefing, prazo e motivos por SKU. */
  async function requestCoverToken(selectionUrl: string): Promise<string | null> {
    const skus = cart.items.slice(0, 3).map((item) => item.sku).filter(Boolean);
    // Z-218: o briefing mora no rascunho do pedido (`quoteDraft`), nao no carrinho.
    const briefing = briefingToToken(loadQuoteDraft().briefing);
    // Z-218: a capa assinada tambem aponta para a aprovacao desta selecao, com
    // o briefing dentro: quem recebe o link decide com verba, prazo e itens.
    const approvalSlug = persistentTokenFromUrl(selectionUrl);
    try {
      const response = await fetch('/api/campaign-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          n: cart.selectionTitle?.trim() || 'Selecao de brindes',
          s: cart.selectionIdea?.trim() || undefined,
          r: campaignLabels,
          k: skus,
          e: cart.items.slice(0, skus.length).map((item) => item.motivo || ''),
          d: cart.campaign?.occasion?.date,
          // Z-218: quem abre o link de aprovacao ve a verba, o prazo e o canal
          // que a solicitacao de orcamento tambem leva.
          ...(briefing ? { b: briefing } : {}),
          ...(approvalSlug ? { p: approvalSlug } : {}),
          t: Math.floor(Date.now() / 1000),
        }),
      });
      if (!response.ok) return null;
      const result = (await response.json()) as { token?: string };
      return result.token || null;
    } catch {
      // Sem capa o link de retorno continua util: nao bloqueia o envio.
      return null;
    }
  }

  async function shareSelection() {
    if (shareState === 'preparing') return;
    if (cart.items.length > MAX_SHARED_SELECTION_ITEMS) {
      setShareState('limited');
      return;
    }
    let mode: 'native' | 'copy' = 'copy';
    try {
      setShareState('preparing');
      const url = await ensureSelectionUrl();
      if (!url) throw new Error('legacy_link_too_large');
      // Z-207: nome e ideia da campanha viajam na capa assinada do link compartilhado.
      const hasCover = Boolean(cart.selectionTitle?.trim() || cart.selectionIdea?.trim());
      const shareUrl = withCoverToken(url, hasCover ? await requestCoverToken(url) : null);
      if (navigator.share) {
        await navigator.share({ title: 'Seleção de brindes | Promo Brindes', text: 'Referências para uma próxima campanha.', url: shareUrl });
        mode = 'native';
        setShareState('shared');
      } else {
        await navigator.clipboard.writeText(shareUrl);
        setShareState('copied');
      }
      trackFunnelEvent('selection_shared', { item_count: cart.itemCount, mode });
      // Z-181: composicao compartilhada tem evento proprio, com o modo usado.
      if (cart.items.some((item) => item.kitGroupId)) trackFunnelEvent('kit_share', { mode });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        setShareState('idle');
        return;
      }
      setShareState('error');
    }
  }

  /** Z-098/G24: "Me manda no WhatsApp" — link de retorno e um item por linha. */
  async function shareViaWhatsApp() {
    if (handoffState === 'preparing') return;
    if (cart.items.length > MAX_SHARED_SELECTION_ITEMS) {
      setShareState('limited');
      return;
    }
    setHandoffState('preparing');
    try {
      const url = await ensureSelectionUrl();
      if (!url) throw new Error('legacy_link_too_large');
      const cover = await requestCoverToken(url);
      const approvalToken = persistentTokenFromUrl(url);
      const message = handoffMessage({
        url: withCoverToken(url, cover),
        siteUrl: publicSiteOrigin(),
        items: cart.items,
        briefingLine: quoteBriefingLine(normalizeQuoteBriefing(loadQuoteDraft().briefing)),
        approvalUrl: approvalToken ? new URL(approvalUrl(approvalToken, cover), url).href : null,
      });
      const opened = window.open(whatsappHandoffUrl(message), '_blank', 'noopener,noreferrer');
      if (!opened) {
        // Bloqueador de pop-up: a mensagem fica na area de transferencia.
        await navigator.clipboard.writeText(message);
        setHandoffState('copied');
        return;
      }
      setHandoffState('idle');
      trackFunnelEvent('selection_handoff_whatsapp', { item_count: cart.itemCount, cover: Boolean(cover) });
    } catch {
      setHandoffState('error');
    }
  }

  async function revokeShare(token: string) {
    try {
      const revoked = await revokePersistentSharedSelection(token);
      if (!revoked) throw new Error('not_revoked');
      setManagedShareTokens(managedSharedSelectionTokens());
      setShareState('idle');
    } catch {
      setShareState('error');
    }
  }

  function updateItemQuantity(item: typeof cart.items[number], quantity: number) {
    setQuantityDrafts((drafts) => {
      const { [item.key]: _draft, ...remaining } = drafts;
      return remaining;
    });
    if (item.kitGroupId && item.kitQuantity && item.unitsPerKit) cart.updateKitQuantity(item.kitGroupId, quantity);
    else cart.updateQuantity(item.key, quantity);
  }

  function commitQuantityDraft(item: typeof cart.items[number]) {
    const draft = quantityDrafts[item.key];
    if (draft === undefined) return;
    const isKit = Boolean(item.kitGroupId && item.unitsPerKit);
    const minimum = isKit
      ? Math.ceil(item.minQuantity / (item.unitsPerKit || 1))
      : item.minQuantity;
    const requested = draft ? Number(draft) : minimum;
    const notice = minimumQuantityNotice(requested, minimum, isKit ? 'kits' : 'un.');
    setQuantityNotices((notices) => {
      const { [item.key]: _notice, ...remaining } = notices;
      return notice ? { ...remaining, [item.key]: notice } : remaining;
    });
    updateItemQuantity(item, requested);
  }

  if (!drawerOpen) return null;

  // Z-193: "Ver como revista" gera o mesmo link persistente do Compartilhar e
  // abre o leitor ja no modelo escolhido na previa.
  async function openMagazinePreview() {
    if (openingMagazine) return;
    // Z-193: o link nasce com a ordem escolhida e sem os itens ocultos.
    const tunedItems = magazineTuning.visible
      .map((item) => cart.items.find((cartItem) => cartItem.key === item.key))
      .filter((item): item is typeof cart.items[number] => Boolean(item));
    if (tunedItems.length > MAX_SHARED_SELECTION_ITEMS) {
      setShareState('limited');
      return;
    }
    try {
      setOpeningMagazine(true);
      const persistent = await createPersistentSharedSelection(tunedItems, linkBranding, logoConsent);
      setManagedShareTokens(managedSharedSelectionTokens());
      void navigate(`/revista/${persistent.token}?modelo=${encodeURIComponent(magazineModel)}`);
    } catch {
      setShareState('error');
    } finally {
      setOpeningMagazine(false);
    }
  }

  return (
    <div
      className="drawer-backdrop"
      role="presentation"
      {...backdropDismissProps(() => setDrawerOpen(false, 'backdrop'))}
    >
      <div
        ref={dialogRef}
        className="quote-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quote-drawer-title"
      >
        <div className="quote-drawer__header">
          <div>
            <span className="section-kicker">Sua seleção de produtos</span>
            <h2 id="quote-drawer-title">{`Minha seleção${saudacao}`}</h2>
          </div>
          <OverlayCloseButton ref={closeRef} className="icon-button" onClick={() => setDrawerOpen(false, 'close_button')} aria-label="Fechar seleção" />
        </div>

        {cart.items.length === 0 ? (
          <div className="quote-drawer__empty">
            <span className="empty-icon"><ShoppingBag size={30} /></span>
            <h3>Escolha o que desperta uma ideia.</h3>
            <p>Explore o catálogo e adicione produtos. Quantidade, cor e contexto podem ser ajustados depois.</p>
            <Link className="button button--dark" to="/catalogo">Explorar catálogo</Link>
          </div>
        ) : (
          <>
            <div className="quote-drawer__body">
            <p className="sr-only" role="status" aria-live="polite">{cart.selectionLimitReached ? `Sua seleção chegou ao limite de ${cart.itemCount} produtos. Remova uma referência para incluir outra.` : ''}</p>
            {cart.selectionLimitReached && <div className="quote-drawer__notice"><span>Sua seleção chegou ao limite de {cart.itemCount} produtos. Remova uma referência para incluir outra.</span><button type="button" className="text-button" onClick={cart.dismissSelectionLimit}>Entendi</button></div>}
            <div className="quote-drawer__intro">
              <p>{cart.itemCount} {cart.itemCount === 1 ? 'produto selecionado' : 'produtos selecionados'}</p>
              <button ref={clearTriggerRef} className="text-button text-button--danger" type="button" onClick={() => setConfirmClear(true)}>Limpar seleção</button>
            </div>
            {usoDaSelecao && (
              <div className="quote-drawer__usage">
                <p>{usoDaSelecao.frase}.</p>
                <small>
                  Vida do brinde: quanto tempo ele continua em uso, do que o próprio produto declara.
                  {itemMaisFraco && <> Veja <Link to={`/produto/${itemMaisFraco.slug}`}>a vida do brinde de {itemMaisFraco.name}</Link> para ver de onde vem o número.</>}
                </small>
              </div>
            )}
            {prazoFrase && (
              <div className="quote-drawer__usage" data-camada="prazo">
                <p>{prazoFrase}</p>
                <small>
                  Prazo publicado no catálogo, em dias úteis, do item mais lento da seleção. Sem prazo publicado nesta seleção, a linha não aparece.
                </small>
              </div>
            )}
            {campaignLabels.length > 0 && (
              <div className="quote-drawer__campaign-context" role="group" aria-label="Briefing da campanha">
                <strong>Briefing da campanha</strong>
                <ul>{campaignLabels.map((label) => <li key={label}>{label}</li>)}</ul>
                <small>Ajuste as respostas no <Link to="/#ache-pelo-briefing">descobridor de campanhas</Link>, se o briefing mudou.</small>
              </div>
            )}
            <label className="quote-drawer__campaign">
              <span>Nome da campanha <em>opcional</em></span>
              <input value={cart.selectionTitle || ''} maxLength={100} placeholder="Ex.: Boas-vindas do time 2026" onChange={(event) => cart.setSelectionTitle(event.target.value)} />
              <small>Use um nome interno da campanha; evite nomes de pessoas, e-mails ou dados sensíveis.</small>
            </label>
            <label className="quote-drawer__campaign">
              <span>Ideia da campanha <em>opcional</em></span>
              <input value={cart.selectionIdea || ''} maxLength={140} placeholder="Ex.: Algo útil no primeiro dia e que fique na mesa o ano todo." onChange={(event) => cart.setSelectionIdea(event.target.value)} />
              <small>Uma frase curta que aparece na capa do link compartilhado e na página de aprovação.</small>
            </label>
            <div className="quote-drawer__share"><div><strong>Compartilhar referências</strong><span>Quem tiver o link verá produtos, quantidades, variantes, alternativas e nomes dos kits.{persistentSharedSelectionsEnabled ? ' Válido por 30 dias e revogável neste dispositivo.' : ''}</span></div><div className="quote-drawer__share-actions"><button type="button" className="text-button" disabled={shareState === 'preparing'} onClick={() => void shareSelection()}><Share2 size={16} /> {shareState === 'preparing' ? 'Preparando link…' : shareState === 'shared' ? 'Compartilhado' : shareState === 'copied' ? <><Check size={15} /> Link copiado</> : shareState === 'limited' ? `Máximo de ${MAX_SHARED_SELECTION_ITEMS} itens` : shareState === 'error' ? <><Copy size={15} /> Tentar copiar</> : 'Compartilhar'}</button><button type="button" className="text-button" disabled={handoffState === 'preparing'} onClick={() => void shareViaWhatsApp()}><MessageCircle size={16} /> {handoffState === 'preparing' ? 'Preparando mensagem…' : handoffState === 'copied' ? <><Check size={15} /> Mensagem copiada</> : 'Me manda no WhatsApp'}</button>{managedShareTokens.map((token, index) => <button key={token} type="button" className="text-button text-button--danger" onClick={() => void revokeShare(token)}>Revogar link {managedShareTokens.length > 1 ? index + 1 : ''}</button>)}</div><span className="sr-only" role="status" aria-live="polite">{handoffState === 'preparing' ? 'Preparando mensagem para o WhatsApp.' : handoffState === 'copied' ? 'Mensagem copiada; cole no WhatsApp.' : handoffState === 'error' ? 'Não foi possível abrir o WhatsApp agora.' : shareState === 'preparing' ? 'Preparando link de referências.' : shareState === 'copied' ? 'Link da seleção copiado.' : shareState === 'shared' ? 'Seleção compartilhada.' : shareState === 'limited' ? `O compartilhamento é limitado a ${MAX_SHARED_SELECTION_ITEMS} itens.` : shareState === 'error' ? 'Não foi possível compartilhar agora.' : ''}</span></div>{cart.items.some((item) => item.motivo) ? <small className="quote-drawer__share-note">Os motivos são só seus: não vão na seleção importada, mas aparecem na capa do link quando você manda no WhatsApp.</small> : null}{canConsentLogo(marcaAtiva?.logoAssetId) ? <LogoConsentField checked={logoConsent} onChange={setLogoConsent} marca={marcaAtiva?.nome || null} /> : null}
            {cart.items.length > 0 && (
              <div className="quote-drawer__whatsapp">
                <div>
                  <strong>Conversar no WhatsApp</strong>
                  <span>Abre a conversa com o nome da campanha, o briefing, os itens e o link desta seleção — só o que você preencheu aqui.</span>
                </div>
                <label className="quote-drawer__whatsapp-sample">
                  <input type="checkbox" checked={sampleRequest} onChange={(event) => setSampleRequest(event.target.checked)} />
                  Quero avaliar uma amostra
                </label>
                <a
                  className="text-button quote-drawer__whatsapp-open"
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    trackFunnelEvent('whatsapp_opened', { placement: 'drawer' });
                    trackFunnelEvent('contact_whatsapp_prefilled', { origem: 'catalogo' });
                  }}
                >
                  Abrir WhatsApp com este contexto <ArrowRight size={16} />
                </a>
              </div>
            )}
            {persistentSharedSelectionsEnabled && cart.items.length > 0 && (
              <div className="quote-drawer__magazine">
                <button
                  type="button"
                  className="text-button"
                  aria-expanded={showMagazinePreview}
                  aria-controls="quote-drawer-magazine-preview"
                  onClick={() => setShowMagazinePreview((current) => !current)}
                >
                  <BookOpen size={16} /> {showMagazinePreview ? 'Ocultar pr&eacute;via da revista' : 'Ver como revista'}
                </button>
                {showMagazinePreview && (
                  <div id="quote-drawer-magazine-preview">
                    <MagazineItemTuning
                      items={magazineTuning.all}
                      hiddenKeys={magazineTuning.hiddenKeys}
                      keyOf={(item) => item.key}
                      labelOf={(item) => item.name}
                      onMove={magazineTuning.move}
                      onToggle={magazineTuning.toggleHidden}
                    />
                    <MagazineModelPreview
                      items={magazineTuning.visible}
                      model={magazineModel}
                      brand={marcaAtiva?.nome || null}
                      accent={marcaAtiva?.acento ?? null}
                      onModel={(id) => { setMagazineModel(id); rememberMagazineModel(id); }}
                      onOpen={() => void openMagazinePreview()}
                      opening={openingMagazine}
                    />
                  </div>
                )}
              </div>
            )}
            <div className="quote-drawer__items">
              {cart.items.map((item, index) => (
                <article className="drawer-item" key={item.key}>
                  <Link to={`/produto/${item.slug}`} className="drawer-item__image" aria-label={`Abrir ${item.name}`}>
                    <img src={item.imageUrl} alt="" width="96" height="96" loading="lazy" referrerPolicy="no-referrer" onError={replaceBrokenProductImage} />
                  </Link>
                  <div className="drawer-item__content">
                    <Link to={`/produto/${item.slug}`} className="drawer-item__name">{item.name}</Link>
                    <p>Cód. {item.sku}{item.colorName ? ` · ${item.colorName}` : ''}</p>
                    {item.motivo && <p className="drawer-item__reason">Por que: {item.motivo}</p>}
                    <button
                      type="button"
                      className="text-button drawer-item__reason-toggle"
                      onClick={() => setReasonEditor((current) => (current === item.key ? null : item.key))}
                      aria-expanded={reasonEditor === item.key}
                      aria-label={`${item.motivo ? 'Ajustar' : 'Dizer'} por que ${item.name} está na seleção`}
                    >
                      {item.motivo ? 'Ajustar motivo' : 'Dizer por quê'}
                    </button>
                    {reasonEditor === item.key && (
                      <QuoteReasonPicker
                        itemName={item.name}
                        value={item.motivo}
                        onSave={(motivo) => {
                          cart.setItemReason(item.key, motivo);
                          setReasonEditor(null);
                        }}
                        onSkip={() => {
                          cart.setItemReason(item.key, undefined);
                          setReasonEditor(null);
                        }}
                      />
                    )}
                    {!item.productUnavailable && <DownloadPackLink productId={item.productId} slug={item.slug} name={item.name} colorName={item.colorName} colorHex={item.colorHex} />}
                    {/* UX54: o mesmo campo tinha dois nomes na jornada ("Prioridade"
                        no drawer, "Como considerar" no orçamento). Um só rótulo, e a
                        opção com o texto completo nos dois lugares. */}
                    {quoteDecisionGroupsEnabled && <label className="drawer-item__decision">
                      <span>Como considerar</span>
                      <select
                        aria-label={`Como considerar ${item.name}`}
                        value={item.decisionGroup || 'primary'}
                        onChange={(event) => cart.setItemDecisionGroup(item.key, event.target.value as 'primary' | 'alternative')}
                      >
                        <option value="primary">Referência principal</option>
                        <option value="alternative">Alternativa para comparar</option>
                      </select>
                    </label>}
                    <div className="quantity-control quantity-control--small" role="group" aria-label={`${item.kitGroupId ? 'Quantidade de kits' : 'Quantidade'} de ${item.name}`}>
                      <button type="button" onClick={() => updateItemQuantity(item, (item.kitQuantity || item.quantity) - 1)} aria-label={item.kitGroupId ? 'Diminuir quantidade de kits' : 'Diminuir quantidade'}><Minus size={15} /></button>
                      <input
                        aria-label={`${item.kitGroupId ? 'Quantidade de kits' : 'Quantidade desejada'} de ${item.name}`}
                        inputMode="numeric"
                        min={item.kitGroupId && item.unitsPerKit ? Math.ceil(item.minQuantity / item.unitsPerKit) : item.minQuantity}
                        max="999999"
                        type="number"
                        value={quantityDrafts[item.key] ?? item.kitQuantity ?? item.quantity}
                        onFocus={(event) => event.currentTarget.select()}
                        onChange={(event) => setQuantityDrafts((drafts) => ({ ...drafts, [item.key]: event.target.value.replace(/\D/g, '') }))}
                        onBlur={() => commitQuantityDraft(item)}
                        onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
                      />
                      <button type="button" onClick={() => updateItemQuantity(item, (item.kitQuantity || item.quantity) + 1)} aria-label={item.kitGroupId ? 'Aumentar quantidade de kits' : 'Aumentar quantidade'}><Plus size={15} /></button>
                    </div>
                    {item.kitGroupId && item.kitQuantity && item.unitsPerKit && <small>{item.kitQuantity.toLocaleString('pt-BR')} kits × {item.unitsPerKit} = {item.quantity.toLocaleString('pt-BR')} un.</small>}
                    {!item.kitGroupId && item.minQuantity > 1 && <small>Mín. {item.minQuantity.toLocaleString('pt-BR')} un.</small>}
                    {quantityNotices[item.key] && <small className="quantity-adjustment-notice" role="status">{quantityNotices[item.key]}</small>}
                  </div>
                  <div className="drawer-item__actions">
                    <div className="drawer-item__move" role="group" aria-label={`Ordem de ${item.name} na seleção`}>
                      <button type="button" disabled={index === 0} onClick={() => cart.moveItem(item.key, -1)} aria-label={`Mover ${item.name} para cima`}>
                        <ChevronUp size={17} />
                      </button>
                      <button type="button" disabled={index === cart.items.length - 1} onClick={() => cart.moveItem(item.key, 1)} aria-label={`Mover ${item.name} para baixo`}>
                        <ChevronDown size={17} />
                      </button>
                    </div>
                    <button className="drawer-item__remove" type="button" onClick={() => cart.removeItem(item.key)} aria-label={`Remover ${item.name}`}>
                      <Trash2 size={17} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
            </div>
            <div className="quote-drawer__footer">
              <div className="drawer-note">
                <strong>Zero checkout. Zero compromisso.</strong>
                <span>Nosso time de especialistas analisa sua seleção e prepara uma proposta.</span>
              </div>
              {/* N-015: a origem viaja no link, para o "Continuar escolhendo" do
                  briefing devolver o visitante à tela onde ele montou a seleção. */}
              <Link className="button button--green button--wide" to="/orcamento" state={quoteLinkState(location)}>
                Transformar em briefing <ArrowRight size={18} />
              </Link>
              <button className="text-button" type="button" onClick={() => setDrawerOpen(false)}>Continuar escolhendo</button>
            </div>
          </>
        )}
      </div>
      <ClearSelectionConfirm open={confirmClear} itemCount={cart.itemCount} idSuffix="quote-drawer" onCancel={closeClearConfirmation} onConfirm={() => { cart.clear(); setConfirmClear(false); }} />
    </div>
  );
}
