import { Check, Download, MessageCircleMore, PackageOpen, RefreshCw, Send, TriangleAlert } from 'lucide-react';
import { type FormEvent, type MouseEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { CustomerRoute } from '../components/CustomerRoute';
import { BackLink } from '../components/BackLink';
import { InternalBreadcrumbs } from '../components/InternalBreadcrumbs';
import { Seo } from '../components/Seo';
import { useQuoteCart } from '../context/quoteCart';
import { useCustomerAuth } from '../context/customerAuth';
import { ADJUSTMENT_PENDING_LIMIT_MESSAGE, CustomerAreaError, customerAreaErrorMessage, customerNextStep, customerStatusLabel, customerStatusTone, correctMyQuotePhone, fetchMyQuoteRequest, isProposalExpired, requestMyQuoteAdjustment, withdrawMyQuoteContactConsent, withdrawMyWhatsappConsent, type CustomerProposal, type CustomerQuoteDetail } from '../lib/customerAccount';
import { siteSupabase } from '../lib/siteSupabase';
import { trackFunnelEvent } from '../lib/analytics';
import { campaignBriefLabels, normalizeCampaignBrief } from '../lib/campaignBrief';
import { normalizeQuoteBriefing, quoteBriefingSummary } from '../lib/quoteBriefing';
import { saveQuoteRepeat } from '../lib/quoteRepeat';
import { clearSubmissionAttempt, getOrCreateSubmissionAttempt } from '../lib/http';
import { attachmentOrProposalErrorMessage } from '../lib/visitorErrors';
import { customerAdjustmentsEnabled, quoteDecisionGroupsEnabled } from '../lib/siteFeatureFlags';
import { fetchProductsByIds } from '../lib/catalog';
import { describeRepeatQuantityChanges, reconcileHistoricalQuoteItems } from '../lib/quoteItems';
import { replaceBrokenProductImage } from '../lib/images';
import { useDialogLayer } from '../lib/dialogLayer';
import { backdropDismissProps } from '../lib/overlayDismiss';
import { PHONE_MAX_CHARS } from '../../shared/contactRules';
import './customer-quote.css';

function dateLabel(value: string): string {
  // E-080: data inválida vinda do banco mostra "—" em vez de derrubar a página (RangeError).
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeStyle: 'short' }).format(date);
}

// O servidor só aceita corrigir telefone ou retirar consentimento enquanto o pedido está em aberto (quote_request_not_open).
const OPEN_QUOTE_STATUSES: ReadonlyArray<CustomerQuoteDetail['status']> = ['new', 'triaged', 'in_progress', 'quoted'];

function QuoteContent() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  // N-008: a lista de orçamentos entrega a própria busca no estado da navegação;
  // só parâmetros conhecidos voltam, para o retorno não virar redirecionamento aberto.
  const rawListSearch = (useLocation().state as { listSearch?: unknown } | null)?.listSearch;
  const listReturn = useMemo(() => {
    if (typeof rawListSearch !== 'string') return null;
    const source = new URLSearchParams(rawListSearch.slice(0, 400));
    const kept = new URLSearchParams();
    ['q', 'status', 'page'].forEach((key) => { const value = source.get(key); if (value) kept.set(key, value); });
    const search = kept.toString();
    return search ? `/minha-conta?${search}` : null;
  }, [rawListSearch]);
  const cart = useQuoteCart();
  const auth = useCustomerAuth();
  const contextKey = `${auth.user?.id || 'anonymous'}:${auth.identityEpoch}:${id}`;
  const [quote, setQuote] = useState<CustomerQuoteDetail | null>(null);
  const [quoteContextKey, setQuoteContextKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [proposalError, setProposalError] = useState('');
  const [downloading, setDownloading] = useState('');
  const [repeatConfirmationOpen, setRepeatConfirmationOpen] = useState(false);
  const [repeating, setRepeating] = useState(false);
  const [repeatError, setRepeatError] = useState('');
  const [adjustmentMessage, setAdjustmentMessage] = useState('');
  const [adjustmentState, setAdjustmentState] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [adjustmentError, setAdjustmentError] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [phoneState, setPhoneState] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [phoneError, setPhoneError] = useState('');
  const [whatsappState, setWhatsappState] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [whatsappError, setWhatsappError] = useState('');
  const [withdrawConfirmationOpen, setWithdrawConfirmationOpen] = useState(false);
  const [withdrawState, setWithdrawState] = useState<'idle' | 'sending' | 'error'>('idle');
  const [withdrawError, setWithdrawError] = useState('');
  const [consentWithdrawn, setConsentWithdrawn] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const adjustmentAttemptRef = useRef<{ id: string; submittedAt: string } | null>(null);
  const cancelRepeatRef = useRef<HTMLButtonElement>(null);
  const repeatConfirmationRef = useRef<HTMLElement>(null);
  const repeatTriggerRef = useRef<HTMLButtonElement | null>(null);
  const cancelWithdrawRef = useRef<HTMLButtonElement>(null);
  const withdrawConfirmationRef = useRef<HTMLElement>(null);
  const withdrawTriggerRef = useRef<HTMLButtonElement | null>(null);
  const withdrawnTitleRef = useRef<HTMLHeadingElement>(null);
  const currentContextRef = useRef(contextKey);
  const loadedQuoteIdRef = useRef('');
  const repeatAbortRef = useRef<AbortController | null>(null);
  const proposalAbortRef = useRef<AbortController | null>(null);
  currentContextRef.current = contextKey;

  function closeRepeatConfirmation() {
    setRepeatConfirmationOpen(false);
    window.requestAnimationFrame(() => repeatTriggerRef.current?.focus());
  }

  useEffect(() => {
    repeatAbortRef.current?.abort();
    proposalAbortRef.current?.abort();
    if (loadedQuoteIdRef.current) clearSubmissionAttempt(`promo-brindes:quote-adjustment:${loadedQuoteIdRef.current}`);
    loadedQuoteIdRef.current = '';
    adjustmentAttemptRef.current = null;
    let active = true;
    setQuote(null);
    setQuoteContextKey('');
    setLoading(true);
    setError('');
    setProposalError('');
    setDownloading('');
    setRepeatConfirmationOpen(false);
    setRepeating(false);
    setRepeatError('');
    setAdjustmentMessage('');
    setAdjustmentState('idle');
    setAdjustmentError('');
    setPhoneInput('');
    setPhoneState('idle');
    setPhoneError('');
    setWhatsappState('idle');
    setWhatsappError('');
    setWithdrawConfirmationOpen(false);
    setWithdrawState('idle');
    setWithdrawError('');
    setConsentWithdrawn(false);
    withdrawTriggerRef.current = null;
    repeatTriggerRef.current = null;
    void fetchMyQuoteRequest(id).then((data) => {
      if (!active || currentContextRef.current !== contextKey) return;
      loadedQuoteIdRef.current = data?.id || '';
      setQuote(data);
      setQuoteContextKey(contextKey);
    }).catch(() => {
      if (active && currentContextRef.current === contextKey) {
        setQuoteContextKey(contextKey);
        setError('Não conseguimos abrir esta solicitação.');
      }
    }).finally(() => {
      if (active && currentContextRef.current === contextKey) setLoading(false);
    });
    return () => {
      active = false;
      repeatAbortRef.current?.abort();
      proposalAbortRef.current?.abort();
    };
  }, [contextKey, id, retryKey]);

  // N-032: a confirmação de repetir usa o papel de diálogo único.
  useDialogLayer({
    open: repeatConfirmationOpen,
    layerRef: repeatConfirmationRef,
    onEscape: closeRepeatConfirmation,
    focusOnOpen: () => cancelRepeatRef.current?.focus(),
    focusable: 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
  });

  function closeWithdrawConfirmation() {
    setWithdrawConfirmationOpen(false);
    setWithdrawError('');
    window.requestAnimationFrame(() => withdrawTriggerRef.current?.focus());
  }

  // A retirada do consentimento encerra o pedido: a confirmação também usa o papel de diálogo único.
  useDialogLayer({
    open: withdrawConfirmationOpen,
    layerRef: withdrawConfirmationRef,
    onEscape: () => { if (withdrawState !== 'sending') closeWithdrawConfirmation(); },
    focusOnOpen: () => cancelWithdrawRef.current?.focus(),
    focusable: 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
  });

  // Ao retirar o consentimento o botão de origem some: o foco vai para o título da seção de confirmação.
  const withdrawnSectionVisible = consentWithdrawn && !!quote && !OPEN_QUOTE_STATUSES.includes(quote.status);
  useEffect(() => {
    if (withdrawnSectionVisible) withdrawnTitleRef.current?.focus();
  }, [withdrawnSectionVisible]);

  async function continueRepeatQuote() {
    if (!quote || repeating) return;
    const operationContext = contextKey;
    const sourceQuote = quote;
    const controller = new AbortController();
    repeatAbortRef.current?.abort();
    repeatAbortRef.current = controller;
    setRepeating(true);
    setRepeatError('');
    try {
      const products = await fetchProductsByIds(sourceQuote.items.map((item) => item.productId), controller.signal, 50);
      if (controller.signal.aborted || currentContextRef.current !== operationContext) return;
      const reconciledItems = reconcileHistoricalQuoteItems(sourceQuote.items, products);
      const quantityChanges = describeRepeatQuantityChanges(
        sourceQuote.items.map((item) => ({ ...item, key: `${item.productId}::${item.colorName?.toLocaleLowerCase('pt-BR') || 'sem-cor'}` })),
        reconciledItems,
      );
      const campaign = normalizeCampaignBrief(sourceQuote.campaign);
      const briefing = normalizeQuoteBriefing(sourceQuote.briefing);
      cart.replaceItems(reconciledItems);
      cart.setCampaign(campaign);
      cart.setSelectionTitle(briefing?.actionName);
      saveQuoteRepeat({ quoteId: sourceQuote.id, campaign, briefing, quantityChanges });
      trackFunnelEvent('customer_quote_repeated', { item_count: reconciledItems.length });
      void navigate(`/orcamento?repetir=${encodeURIComponent(sourceQuote.id)}`);
    } catch {
      if (!controller.signal.aborted && currentContextRef.current === operationContext) setRepeatError('Não conseguimos conferir os produtos atuais. Tente novamente antes de substituir sua seleção.');
    } finally {
      if (repeatAbortRef.current === controller) repeatAbortRef.current = null;
      if (currentContextRef.current === operationContext) setRepeating(false);
    }
  }

  function repeatQuote(event?: MouseEvent<HTMLButtonElement>) {
    if (!quote) return;
    if (cart.itemCount > 0) {
      repeatTriggerRef.current = event?.currentTarget || null;
      setRepeatConfirmationOpen(true);
      return;
    }
    void continueRepeatQuote();
  }

  async function downloadProposal(proposal: CustomerProposal) {
    if (!siteSupabase) return;
    const proposalWindow = window.open('', '_blank');
    if (proposalWindow) proposalWindow.opener = null;
    const operationContext = contextKey;
    const controller = new AbortController();
    proposalAbortRef.current?.abort();
    proposalAbortRef.current = controller;
    setDownloading(proposal.id);
    setProposalError('');
    // O estouro do limite de downloads tem conserto proprio: tentar de novo
    // "em alguns instantes" renova o limite em vez de abrir a proposta.
    let rateLimited = false;
    let errorCode: string | undefined;
    try {
      const { data } = await siteSupabase.auth.getSession();
      if (controller.signal.aborted || currentContextRef.current !== operationContext) { proposalWindow?.close(); return; }
      const response = await fetch('/api/customer-proposals', { method: 'POST', signal: controller.signal, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session?.access_token || ''}` }, body: JSON.stringify({ proposalId: proposal.id }) });
      const result = await response.json() as { url?: string; error?: string; message?: string };
      if (!response.ok || !result.url) {
        rateLimited = response.status === 429;
        errorCode = result.error;
        throw new Error(result.message);
      }
      if (controller.signal.aborted || currentContextRef.current !== operationContext) { proposalWindow?.close(); return; }
      trackFunnelEvent('customer_proposal_opened', { version: proposal.version });
      // E-087: a proposta abre em outra aba e a Área do Cliente continua aqui.
      // A aba é reservada no clique (antes da espera) para não ser bloqueada como pop-up.
      if (proposalWindow && !proposalWindow.closed) proposalWindow.location.href = result.url;
      else window.location.assign(result.url);
    } catch {
      proposalWindow?.close();
      if (!controller.signal.aborted && currentContextRef.current === operationContext) {
        // D29: invalid_proposal e proposal_not_found ganham texto próprio;
        // os demais (inclusive 429) mantêm o texto genérico de sempre.
        setProposalError(rateLimited
          ? 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e abra a proposta de novo.'
          : attachmentOrProposalErrorMessage(errorCode, 'Não conseguimos abrir esta proposta agora. Tente novamente em alguns instantes.'));
      }
    }
    finally {
      if (proposalAbortRef.current === controller) proposalAbortRef.current = null;
      if (currentContextRef.current === operationContext) setDownloading('');
    }
  }

  async function submitAdjustment(event: FormEvent) {
    event.preventDefault();
    if (!quote || adjustmentState === 'sending') return;
    if (adjustmentMessage.trim().length < 2) {
      // E-068: erro de preenchimento tem frase própria (antes caía no texto de falha de conexão).
      setAdjustmentState('error');
      setAdjustmentError('Escreva pelo menos 2 caracteres explicando o que você quer ajustar.');
      return;
    }
    setAdjustmentState('sending');
    setAdjustmentError('');
    const operationContext = contextKey;
    const sourceQuote = quote;
    const sourceMessage = adjustmentMessage;
    try {
      const attemptKey = `promo-brindes:quote-adjustment:${sourceQuote.id}`;
      const attempt = adjustmentAttemptRef.current || getOrCreateSubmissionAttempt(attemptKey);
      adjustmentAttemptRef.current = attempt;
      await requestMyQuoteAdjustment(sourceQuote.id, sourceMessage, attempt.id);
      if (currentContextRef.current !== operationContext) return;
      adjustmentAttemptRef.current = null;
      clearSubmissionAttempt(attemptKey);
      setAdjustmentMessage('');
      setAdjustmentState('success');
      trackFunnelEvent('customer_adjustment_requested', { item_count: sourceQuote.items.length });
      // E-066: recarrega só os dados do orçamento, sem o reset da página que apagava
      // a confirmação de sucesso no mesmo instante em que ela aparecia.
      void fetchMyQuoteRequest(sourceQuote.id).then((data) => {
        if (data && currentContextRef.current === operationContext) setQuote(data);
      }).catch(() => undefined);
    } catch (error) {
      if (currentContextRef.current !== operationContext) return;
      setAdjustmentState('error');
      // E-067: falha sem motivo conhecido deixa vazio e a tela usa a frase de envio, não a de carregamento.
      setAdjustmentError(error instanceof CustomerAreaError && error.reason !== 'unavailable' ? error.message : '');
    }
  }

  async function submitPhone(event: FormEvent) {
    event.preventDefault();
    if (!quote || phoneState === 'sending') return;
    setPhoneState('sending');
    setPhoneError('');
    const operationContext = contextKey;
    const sourceQuote = quote;
    try {
      const savedPhone = await correctMyQuotePhone(sourceQuote.id, phoneInput);
      if (currentContextRef.current !== operationContext) return;
      // Atualiza o telefone exibido no briefing sem recarregar a página.
      setQuote((current) => (current && current.id === sourceQuote.id ? { ...current, phone: savedPhone } : current));
      setPhoneInput('');
      setPhoneState('success');
    } catch (error) {
      if (currentContextRef.current !== operationContext) return;
      setPhoneState('error');
      setPhoneError(customerAreaErrorMessage(error));
    }
  }

  async function stopWhatsappCopies() {
    if (!quote || whatsappState === 'sending') return;
    setWhatsappState('sending');
    setWhatsappError('');
    const operationContext = contextKey;
    const sourceQuote = quote;
    try {
      await withdrawMyWhatsappConsent(sourceQuote.id);
      if (currentContextRef.current !== operationContext) return;
      setWhatsappState('success');
    } catch (error) {
      if (currentContextRef.current !== operationContext) return;
      setWhatsappState('error');
      setWhatsappError(customerAreaErrorMessage(error));
    }
  }

  async function confirmWithdrawConsent() {
    if (!quote || withdrawState === 'sending') return;
    setWithdrawState('sending');
    setWithdrawError('');
    const operationContext = contextKey;
    const sourceQuote = quote;
    try {
      await withdrawMyQuoteContactConsent(sourceQuote.id);
      if (currentContextRef.current !== operationContext) return;
      setWithdrawState('idle');
      setWithdrawConfirmationOpen(false);
      setConsentWithdrawn(true);
      // Recarrega o detalhe: o pedido passa a Encerrado e a seção some. Se a releitura falhar,
      // o pedido é marcado como encerrado localmente, pois o servidor já confirmou.
      try {
        const data = await fetchMyQuoteRequest(sourceQuote.id);
        if (currentContextRef.current !== operationContext) return;
        setQuote(data ?? { ...sourceQuote, status: 'closed' });
      } catch {
        if (currentContextRef.current === operationContext) setQuote((current) => (current && current.id === sourceQuote.id ? { ...current, status: 'closed' } : current));
      }
    } catch (error) {
      if (currentContextRef.current !== operationContext) return;
      setWithdrawState('error');
      setWithdrawError(customerAreaErrorMessage(error));
    }
  }

  if (loading || quoteContextKey !== contextKey) return <div className="customer-state container" role="status">Carregando solicitação…</div>;
  if (error && !quote) return <div className="customer-state container"><span>SOLICITAÇÃO</span><h1>Não foi possível abrir.</h1><p>{error}</p><button className="button button--green" type="button" onClick={() => setRetryKey((current) => current + 1)}>Tentar novamente</button><Link className="button button--dark" to="/minha-conta">Voltar ao histórico</Link></div>;
  if (!quote) return <div className="customer-state container"><span>SOLICITAÇÃO</span><h1>Orçamento não encontrado.</h1><p>Ele pode pertencer a outro acesso ou não estar mais disponível.</p><Link className="button button--dark" to="/minha-conta">Voltar ao histórico</Link></div>;
  const campaign = normalizeCampaignBrief(quote.campaign);
  const briefing = normalizeQuoteBriefing(quote.briefing);
  const campaignContext = campaignBriefLabels(campaign);
  const briefingContext = quoteBriefingSummary(briefing);
  const curationContext = [...campaignContext, ...briefingContext];
  const quoteIsOpen = OPEN_QUOTE_STATUSES.includes(quote.status);

  return <>
    <Seo title={`Orçamento ${quote.protocol}`} path={`/minha-conta/orcamentos/${quote.id}`} noIndex />
    <header className="customer-quote-hero"><div className="container"><InternalBreadcrumbs steps={[{ label: 'Minha conta', to: '/minha-conta' }, ...(listReturn ? [{ label: 'Resultados', to: listReturn }] : []), { label: `Orçamento ${quote.protocol}` }]} /><BackLink to="/minha-conta" label="Meus orçamentos" preferred={listReturn} preferredLabel={listReturn ? 'Voltar à lista' : undefined} /><div className="customer-quote-hero__meta"><span className={`customer-status customer-status--${customerStatusTone(quote.status)}`}>{customerStatusLabel(quote.status)}</span><span>Protocolo #{quote.protocol}</span></div><h1>{briefing?.actionName || quote.company}</h1>{briefing?.actionName && <p>{quote.company} · enviado em {dateLabel(quote.submittedAt)}</p>}{!briefing?.actionName && <p>Enviado em {dateLabel(quote.submittedAt)}</p>}<button className="button button--green" type="button" onClick={repeatQuote}><RefreshCw size={17} /> Solicitar novamente</button></div></header>
    <div className="container customer-quote-session" role="group" aria-label="Sessão ativa"><span>Conectado como <strong>{auth.user?.email}</strong></span><button type="button" onClick={() => void auth.signOut()}>Sair</button></div>
    <div className="container customer-quote-layout">
      <div className="customer-quote-main">
        <section className="customer-detail-section" aria-labelledby="quote-products-title"><div className="customer-detail-section__heading"><span>01</span><div><h2 id="quote-products-title">Seleção enviada</h2><p>Retrato dos produtos e quantidades no momento do briefing.</p></div></div><div className="customer-detail-items">{quote.items.map((item) => <article key={item.key}><img src={item.imageUrl || '/images/product-placeholder.svg'} alt="" width="92" height="92" referrerPolicy="no-referrer" onError={replaceBrokenProductImage} /><div><h3>{item.name}</h3><p>Cód. {item.sku}{item.colorName ? ` · ${item.colorName}` : ''}</p>{quoteDecisionGroupsEnabled && item.decisionGroup && <small className={item.decisionGroup === 'alternative' ? 'customer-item-priority is-alternative' : 'customer-item-priority'}>{item.decisionGroup === 'alternative' ? 'Alternativa para comparar' : 'Referência principal'}</small>}</div><strong>{item.quantity.toLocaleString('pt-BR')} un.</strong></article>)}</div></section>
        <section className="customer-detail-section" aria-labelledby="quote-briefing-title"><div className="customer-detail-section__heading"><span>02</span><div><h2 id="quote-briefing-title">Briefing original</h2><p>Os dados abaixo refletem o envio original, exceto o telefone, que você pode corrigir.</p></div></div><dl className="customer-briefing-data"><div><dt>Contato</dt><dd>{quote.contactName}<br />{quote.email}<br />{quote.phone}</dd></div><div><dt>Local e recebimento</dt><dd>{quote.city || 'Local não informado'}<br />{quote.desiredDeadline ? `Recebimento desejado: ${new Intl.DateTimeFormat('pt-BR').format(new Date(`${quote.desiredDeadline}T12:00:00`))}` : 'Data de recebimento a combinar'}</dd></div>{curationContext.length > 0 && <div className="customer-briefing-data__wide"><dt>Direção de curadoria</dt><dd>{curationContext.join(' · ')}</dd></div>}<div className="customer-briefing-data__wide"><dt>Contexto da ação</dt><dd>{quote.notes || 'Nenhuma observação adicional foi informada.'}</dd></div></dl></section>
        {quote.proposals.length > 0 && <section className="customer-detail-section" aria-labelledby="quote-proposals-title"><div className="customer-detail-section__heading"><span>03</span><div><h2 id="quote-proposals-title">Propostas</h2><p>Versões disponibilizadas pelo nosso time de especialistas.</p></div></div><div className="customer-proposals">{quote.proposals.map((proposal) => { const expired = isProposalExpired(proposal); return <article key={proposal.id} className={`${proposal.isCurrent && !expired ? 'is-current' : ''}${expired ? ' is-expired' : ''}`.trim()}><Download /><div><strong>{proposal.title}</strong><span>{proposal.isCurrent ? expired ? 'Versão mais recente' : 'Versão atual' : 'Versão anterior'} · v{proposal.version} · publicada em {dateLabel(proposal.publishedAt)}</span>{proposal.validUntil && <small className={expired ? 'customer-proposal-expired' : undefined}>{expired ? 'Validade encerrada em' : 'Válida até'} {new Intl.DateTimeFormat('pt-BR').format(new Date(`${proposal.validUntil}T12:00:00`))}</small>}{expired && <small>Você ainda pode consultar o arquivo e pedir uma versão atualizada.</small>}</div><button type="button" disabled={downloading === proposal.id} onClick={() => void downloadProposal(proposal)}>{downloading === proposal.id ? 'Abrindo…' : 'Abrir proposta'}</button></article>; })}</div>{proposalError && <p className="customer-proposal-error" role="alert">{proposalError}</p>}</section>}
        {customerAdjustmentsEnabled && <section className="customer-detail-section customer-adjustment" aria-labelledby="quote-adjustment-title"><div className="customer-detail-section__heading"><span>04</span><div><h2 id="quote-adjustment-title">Precisa ajustar algo?</h2><p>Conte o que mudou. O pedido fica vinculado a esta solicitação e entra no acompanhamento.</p></div></div><form onSubmit={(event) => void submitAdjustment(event)}><label htmlFor="customer-adjustment-message">O que você gostaria de revisar?</label><textarea id="customer-adjustment-message" disabled={adjustmentState === 'sending'} maxLength={800} rows={4} value={adjustmentMessage} onChange={(event) => { setAdjustmentMessage(event.target.value); adjustmentAttemptRef.current = null; clearSubmissionAttempt(`promo-brindes:quote-adjustment:${quote.id}`); if (adjustmentState !== 'idle') setAdjustmentState('idle'); setAdjustmentError(''); }} placeholder="Ex.: a quantidade mudou, preciso de outra opção de cor ou quero considerar uma embalagem diferente." /><div><span>{adjustmentMessage.length}/800</span><button type="submit" className="button button--dark" disabled={adjustmentState === 'sending'}><Send size={16} /> {adjustmentState === 'sending' ? 'Enviando…' : 'Enviar pedido de ajuste'}</button></div>{adjustmentState === 'success' && <p className="customer-adjustment__message is-success" role="status"><Check size={16} /> Pedido de ajuste enviado. Ele aparecerá na linha do tempo.</p>}{adjustmentState === 'error' && <p className="customer-adjustment__message is-error" role="alert"><MessageCircleMore size={16} /> <span>{adjustmentError || 'Não conseguimos enviar o pedido de ajuste agora. Tente novamente em alguns instantes.'}{adjustmentError === ADJUSTMENT_PENDING_LIMIT_MESSAGE && <> <Link className="text-link" to="/contato" target="_blank" rel="noreferrer">Falar com a equipe</Link></>}</span></p>}</form></section>}
        {quoteIsOpen && <section className="customer-detail-section customer-quote-data" aria-labelledby="quote-data-title"><div className="customer-detail-section__heading"><span>05</span><div><h2 id="quote-data-title">Seus dados neste pedido</h2><p>Corrija o telefone ou escolha como quer ser contatado. Disponível enquanto o pedido está em aberto.</p></div></div><div className="customer-quote-data__list">
          <div className="customer-quote-data-card"><h3>Telefone de contato</h3><p>Hoje: {quote.phone} · usado pela equipe e na cópia por WhatsApp.</p><form onSubmit={(event) => void submitPhone(event)} noValidate><label htmlFor="customer-phone-input">Novo telefone<input id="customer-phone-input" type="tel" inputMode="tel" autoComplete="tel" maxLength={PHONE_MAX_CHARS} disabled={phoneState === 'sending'} value={phoneInput} aria-invalid={phoneState === 'error'} aria-describedby={phoneState === 'error' ? 'customer-phone-error' : undefined} onChange={(event) => { setPhoneInput(event.target.value); if (phoneState !== 'idle') setPhoneState('idle'); setPhoneError(''); }} placeholder="(11) 91234-5678" /></label><button type="submit" className="button button--dark" disabled={phoneState === 'sending'}>{phoneState === 'sending' ? 'Salvando…' : 'Salvar telefone'}</button></form><div className="customer-quote-data-card__live" role="status">{phoneState === 'success' && <p className="customer-quote-data-card__message is-success"><Check size={16} /> Telefone atualizado. O número antigo não fica no histórico.</p>}</div>{phoneState === 'error' && <p id="customer-phone-error" className="customer-quote-data-card__message is-error" role="alert"><MessageCircleMore size={16} /> <span>{phoneError}</span></p>}</div>
          <div className="customer-quote-data-card"><h3>Cópia por WhatsApp</h3><p>Se você autorizou a cópia por WhatsApp, pode parar aqui.</p><div><button type="button" className="button button--dark" disabled={whatsappState === 'sending' || whatsappState === 'success'} onClick={() => void stopWhatsappCopies()}>{whatsappState === 'sending' ? 'Parando…' : 'Parar cópias por WhatsApp deste pedido'}</button></div><div className="customer-quote-data-card__live" role="status">{whatsappState === 'success' && <p className="customer-quote-data-card__message is-success"><Check size={16} /> Pronto. Você não receberá mais cópias por WhatsApp deste pedido.</p>}</div>{whatsappState !== 'success' && <span className="customer-quote-data-card__note">Você pode ligar de novo pedindo um novo orçamento.</span>}{whatsappState === 'error' && <p className="customer-quote-data-card__message is-error" role="alert"><MessageCircleMore size={16} /> <span>{whatsappError}</span></p>}</div>
          <div className="customer-quote-data-card customer-quote-data-card--danger"><h3>Não quero mais ser contatado sobre este pedido</h3><p>Retira seu consentimento de contato comercial. O pedido é <strong>encerrado</strong>, mensagens ainda não enviadas são canceladas e a equipe deixa de ligar ou escrever. Seus dados continuam guardados, como explica o aviso de privacidade; para bloquear tudo, encerre a conta em “Meus dados e direitos”.</p><div><button type="button" className="button customer-quote-data-card__danger-button" onClick={(event) => { withdrawTriggerRef.current = event.currentTarget; setWithdrawError(''); setWithdrawState('idle'); setWithdrawConfirmationOpen(true); }}>Retirar consentimento e encerrar pedido</button></div></div>
        </div></section>}
        {!quoteIsOpen && consentWithdrawn && <section className="customer-detail-section customer-quote-data" aria-labelledby="quote-data-title"><div className="customer-detail-section__heading"><span>05</span><div><h2 id="quote-data-title" ref={withdrawnTitleRef} tabIndex={-1}>Seus dados neste pedido</h2></div></div><p className="customer-quote-data-card__message is-success" role="status"><Check size={16} /> Consentimento retirado. Este pedido foi encerrado e a equipe não vai mais entrar em contato.</p></section>}
      </div>
      <aside className="customer-timeline" aria-labelledby="quote-timeline-title"><span>ACOMPANHAMENTO</span><h2 id="quote-timeline-title">Linha do tempo</h2><p className="customer-timeline__next">Próximo passo: {customerNextStep(quote.status)}</p>{quote.events.length ? <ol>{quote.events.map((event, index) => <li key={event.id} className={index === 0 ? 'is-current' : ''}><i>{index === 0 ? <Check size={14} /> : null}</i><div><strong>{event.title}</strong><time dateTime={event.createdAt}>{dateLabel(event.createdAt)}</time>{event.description && <p>{event.description}</p>}</div></li>)}</ol> : <div className="customer-timeline__empty"><PackageOpen /><p>Recebemos seu briefing. O próximo andamento aparecerá aqui.</p></div>}</aside>
    </div>
    <section className="customer-repeat-cta"><div className="container"><div><span className="section-kicker">Uma boa escolha pode evoluir</span><h2>Use este briefing como ponto de partida.</h2><p>Itens, quantidades e direção de campanha voltam para sua seleção para você revisar antes de enviar uma nova solicitação.</p></div><button className="button button--light button--large" type="button" onClick={repeatQuote}><RefreshCw size={18} /> Solicitar novamente</button></div></section>
    {repeatError && !repeatConfirmationOpen && <p className="customer-repeat-error" role="alert">{repeatError}</p>}
    {repeatConfirmationOpen && <div className="customer-confirmation-backdrop" role="presentation" {...backdropDismissProps(() => { if (!repeating) closeRepeatConfirmation(); })}><section ref={repeatConfirmationRef} className="customer-confirmation" role="dialog" aria-modal="true" aria-labelledby="replace-selection-title" aria-describedby="replace-selection-description"><span className="section-kicker">SELEÇÃO ATUAL</span><h2 id="replace-selection-title">Trocar sua seleção atual?</h2><p id="replace-selection-description">Você tem {cart.itemCount} {cart.itemCount === 1 ? 'produto' : 'produtos'} ainda não enviado{cart.itemCount === 1 ? '' : 's'}. Ao continuar, eles serão substituídos pelos {quote.items.length} itens deste orçamento para você revisar.</p>{repeatError && <p className="customer-proposal-error" role="alert">{repeatError}</p>}<div><button ref={cancelRepeatRef} className="button button--outline" type="button" disabled={repeating} onClick={closeRepeatConfirmation}>Manter minha seleção</button><button className="button button--green" type="button" disabled={repeating} onClick={() => void continueRepeatQuote()}>{repeating ? 'Conferindo produtos…' : 'Substituir e continuar'} <RefreshCw size={17} /></button></div></section></div>}
    {withdrawConfirmationOpen && <div className="customer-confirmation-backdrop" role="presentation" {...backdropDismissProps(() => { if (withdrawState !== 'sending') closeWithdrawConfirmation(); })}><section ref={withdrawConfirmationRef} className="customer-confirmation" role="dialog" aria-modal="true" aria-labelledby="withdraw-consent-title" aria-describedby="withdraw-consent-description"><span className="section-kicker"><TriangleAlert size={14} aria-hidden="true" /> AÇÃO SEM VOLTA</span><h2 id="withdraw-consent-title">Encerrar este pedido?</h2><p id="withdraw-consent-description">Você retira o consentimento de contato comercial e o pedido {quote.protocol} passa para Encerrada. Mensagens ainda não enviadas são canceladas e a equipe deixa de ligar ou escrever. Não é possível desfazer por aqui; para voltar a falar com a gente, será preciso enviar um novo orçamento.</p>{withdrawError && <p className="customer-proposal-error" role="alert">{withdrawError}</p>}<div><button ref={cancelWithdrawRef} className="button button--outline" type="button" disabled={withdrawState === 'sending'} onClick={closeWithdrawConfirmation}>Manter pedido aberto</button><button className="button customer-quote-data-card__danger-button" type="button" disabled={withdrawState === 'sending'} onClick={() => void confirmWithdrawConsent()}>{withdrawState === 'sending' ? 'Encerrando…' : 'Retirar consentimento e encerrar'}</button></div></section></div>}
  </>;
}

export default function CustomerQuotePage() { return <CustomerRoute><QuoteContent /></CustomerRoute>; }
