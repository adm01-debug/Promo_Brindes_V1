import { emailIsValid, formatPhone, phoneIsValid } from '../../shared/contactRules';
import { ArrowRight, CheckCircle2, Minus, Plus, Printer, Send, ShieldCheck, ShoppingBag, Trash2 } from 'lucide-react';
import { buildDefaultWhatsAppHref, buildSelectionWhatsAppHref } from '../lib/whatsappContact';
import { sharedSelectionUrl } from '../lib/sharedSelection';
import { STORAGE_KEYS } from '../lib/storageKeys';

const EMAIL_SUCCESS_MESSAGE = 'Seu e-mail foi preparado. Revise a mensagem aberta e envie para concluir.';
import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { ContextualFaq } from '../components/ContextualFaq';
import { BriefingAssetUploader } from '../components/BriefingAssetUploader';
import { pruneMyBriefingAssetIds } from '../lib/briefingAssets';
import { BackLink } from '../components/BackLink';
import { ClearSelectionConfirm } from '../components/ClearSelectionConfirm';
import { minimumQuantityNotice } from '../lib/quantityAdjustment';
import { useQuoteCart } from '../context/quoteCart';
import { useCustomerAuth } from '../context/customerAuth';
import { buildQuotePayload, submitQuoteRequest } from '../lib/quoteRequest';
import { afterPointerRelease } from '../lib/afterPointerRelease';
import { draftAgeBand, trackFunnelEvent, type QuoteFormField } from '../lib/analytics';
import { ClientRequestError, clearSubmissionAttempt, getOrCreateSubmissionAttempt } from '../lib/http';
import { contactFieldErrors } from '../lib/serverFieldErrors';
import { isUncertain, visitorErrorMessage } from '../lib/visitorErrors';
import { replaceBrokenProductImage } from '../lib/images';
import { QUOTE_PAGE_LABEL } from '../lib/navigation';
import { clearQuoteDraft, EMPTY_QUOTE_CONTACT, loadQuoteDraft, QUOTE_DRAFT_RETENTION_LABEL, saveQuoteDraft, type QuoteDraft } from '../lib/quoteDraft';
import { clearPersonalQuoteStorage } from '../lib/personalDataReset';
import { formatCnpj, isValidCnpj, lookupCnpj } from '../lib/cnpjLookup';
import { campaignBriefLabels } from '../lib/campaignBrief';
import {
  CAMPAIGN_AUDIENCES,
  CAMPAIGN_MOMENTS,
  CAMPAIGN_MOODS,
  CAMPAIGN_SCALES,
} from '../lib/campaignPresets';
import { EMPTY_QUOTE_BRIEFING, getQuoteBriefingValidationError, localizedDate, normalizeQuoteBriefing, quoteBriefingChannelNotice, quoteBriefingLabels } from '../lib/quoteBriefing';
import { shortDeadlineNotice } from '../lib/leadTime';
import { fetchProductsByIds } from '../lib/catalog';
import { readQuoteOrigin } from '../lib/quoteOrigin';
import { clearQuoteRepeat, loadQuoteRepeat, repeatBriefingFields } from '../lib/quoteRepeat';
import { buildLeadNotes, type LeadOrigin } from '../lib/leadNotes';
import { quoteBriefingFingerprint, rememberSentBriefing, similarBriefingNotice, similarSentBriefingMinutes } from '../lib/similarBriefing';
import { quizResultForCampaign } from '../lib/quizResult';
import { rememberedShareLanding, shareOriginFromSearch, withShareOrigin } from '../lib/shareLanding';
import { IDEA_BRIEFING_PREFIX } from '../lib/ideaCampaign';
import { publicSiteOrigin } from '../lib/siteOrigin';
import type { CampaignBrief, QuoteBriefingForm, QuoteContact } from '../types';
import { quoteDecisionGroupsEnabled } from '../lib/siteFeatureFlags';
import { localDateInputValue } from '../lib/quoteCalendar';
import { attachMyBriefingAssetsToQuote } from '../lib/briefingAssets';

import { celebrate } from '../lib/celebration';
import { receiptPath, saveQuoteReceipt, updateQuoteReceipt } from '../lib/quoteReceipt';
import { remainingItemsAfterSubmission, sameQuoteSelection, sameQuoteSelectionContext } from '../lib/quoteSubmission';
import { useUnsavedExitGuard } from '../lib/useUnsavedExitGuard';
import { useSlowLoadingNotice } from '../lib/useSlowLoadingNotice';

/** Atraso da gravação do rascunho depois da última edição (E-085, mesma etapa de N-158). */
const QUOTE_DRAFT_SAVE_DELAY_MS = 400;


function validate(contact: QuoteContact) {
  const errors: Partial<Record<keyof QuoteContact, string>> = {};
  if (contact.name.trim().length < 2) errors.name = 'Precisamos do seu nome para responder pelo nome certo.';
  // Z-251: CNPJ, quando preenchido, precisa ser válido — vazio passa.
  if (contact.cnpj && !isValidCnpj(contact.cnpj)) errors.cnpj = 'Esse CNPJ não confere; confira os números.';
  if (contact.company.trim().length < 2) errors.company = 'Conte o nome da empresa para o orçamento sair no nome dela.';
  if (!emailIsValid(contact.email)) errors.email = 'Confira o e-mail: é por ele que enviamos o orçamento e o protocolo.';
  if (!phoneIsValid(contact.phone)) errors.phone = 'Inclua o DDD: é por WhatsApp ou telefone que alinhamos os detalhes.';
  if (contact.deadline && contact.deadline < localDateInputValue()) errors.deadline = 'Escolha uma data de hoje em diante, para o prazo caber na sua campanha.';
  if (!contact.privacyAccepted) errors.privacyAccepted = 'Marque a autorização de contato para podermos responder esta solicitação.';
  return errors;
}

// PF-120: quantos campos do briefing ficaram preenchidos no momento em que o
// visitante saiu. Conta só a quantidade — nunca o valor digitado.
function countFilledQuoteFields(contact: QuoteContact, briefing: QuoteBriefingForm): number {
  return [...Object.values(contact), ...Object.values(briefing)].filter((value) =>
    typeof value === 'boolean' ? value : String(value ?? '').trim().length > 0,
  ).length;
}

const QUOTE_BRIEFING_LABELS: Partial<Record<keyof QuoteBriefingForm, string>> = {
  actionName: 'Como você chama esta ação',
  eventDate: 'Quando é o evento',
  deadlineFlexibility: 'Recebimento',
  budgetScope: 'Investimento considerado',
  budgetRange: 'Faixa de investimento',
  responseChannel: 'Canal de resposta',
  brandAssetStatus: 'Materiais da marca',
};

const QUOTE_CONTACT_LABELS: Record<keyof QuoteContact, string> = {
  name: 'Seu nome',
  company: 'Empresa',
  cnpj: 'CNPJ',
  sector: 'Setor',
  email: 'Seu e-mail',
  phone: 'Telefone / WhatsApp',
  city: 'Cidade / UF',
  deadline: 'Quando você precisa receber',
  notes: 'Observações',
  privacyAccepted: 'Aviso de privacidade',
  whatsappCopyAccepted: 'Cópia no WhatsApp',
};

function browserLocationKey(): string {
  // submit só roda no navegador, mas este fallback mantém o módulo seguro em
  // ambientes de renderização e testes que ainda não expõem `window`.
  if (typeof window === 'undefined') return '';
  // Uma âncora só desloca a mesma página; ela não pode invalidar uma
  // solicitação que ainda pertence ao mesmo briefing.
  return `${window.location.pathname}${window.location.search}`;
}

// N-007: só aceita origem que o próprio site oferece, nunca um endereço arbitrário
// vindo do estado da navegação.
function campaignFieldsCount(brief: CampaignBrief): number {
  return [brief.occasion, brief.moment, brief.audience, brief.scale, brief.mood].filter(Boolean).length;
}

export default function QuotePage() {
  const cart = useQuoteCart();
  const auth = useCustomerAuth();
  const identityKey = `${auth.user?.id || 'anonymous'}:${auth.identityEpoch}`;
  const [params] = useSearchParams();
  const location = useLocation();
  // N-007: origem informada pela página que abriu o orçamento (montar kit).
  const quoteOrigin = readQuoteOrigin(location.state);
  const [savedDraft] = useState(loadQuoteDraft);
  const [repeatContext] = useState(() => loadQuoteRepeat(params.get('repetir')));
  const [repeatQuantityChanges] = useState(() => repeatContext?.quantityChanges || []);
  // N-153: mesmo sem campanha, o briefing repetido é anunciado com os campos que vieram.
  const repeatFields = useState(() => repeatBriefingFields(repeatContext?.briefing))[0];
  const [contact, setContact] = useState(savedDraft.contact);
  const [briefing, setBriefing] = useState(() => {
    const restored = repeatContext?.briefing ? { ...EMPTY_QUOTE_BRIEFING, ...repeatContext.briefing } : savedDraft.briefing;
    return { ...restored, actionName: restored.actionName || cart.selectionTitle?.trim() || '' };
  });
  const [errors, setErrors] = useState<Partial<Record<keyof QuoteContact, string>>>({});
  const [briefingErrors, setBriefingErrors] = useState<Partial<Record<keyof QuoteBriefingForm, string>>>({});
  // N-147: o campo só mostra erro depois que a pessoa tentou sair dele (ou tentou enviar).
  const [touchedFields, setTouchedFields] = useState<Partial<Record<keyof QuoteContact, boolean>>>({});
  // Z-105: o resumo no topo é do envio. Se surgisse ao sair de um campo, empurraria
  // o formulário e o clique seguinte (no aceite, no botão) se perderia.
  const [submitAttempted, setSubmitAttempted] = useState(false);
  // Z-251: estado da consulta de CNPJ (enquanto consulta e o aviso do resultado).
  const [cnpjBusy, setCnpjBusy] = useState(false);
  const [cnpjNote, setCnpjNote] = useState('');
  const [sending, setSending] = useState(false);
  // N-092: envio demorado ganha explicação em vez de silêncio.
  const slowSending = useSlowLoadingNotice(sending);

  const [submitError, setSubmitError] = useState('');
  const [uncertainSubmission, setUncertainSubmission] = useState(false);
  const [draftNotice, setDraftNotice] = useState('');
  // N-143: apagar o rascunho tira o que o visitante digitou; a cópia fica aqui
  // até a próxima ação para que o mesmo "Desfazer" da seleção a devolva.
  const [discardedDraft, setDiscardedDraft] = useState<{ draft: QuoteDraft; title?: string } | null>(null);
  const [draftDismissed, setDraftDismissed] = useState(false);
  // Enquanto um arquivo está subindo, o envio fica travado: enviar antes do
  // anexo terminar entregaria o briefing sem o arquivo que o visitante escolheu.
  const [assetBusy, setAssetBusy] = useState(false);
  // N-047: o que já foi digitado não pode se perder por uma saída acidental. Um
  // envio em andamento mantém a chave de tentativa e é retomado ao voltar, então
  // não interrompe: sair durante o envio é justamente o caminho coberto por teste.
  useUnsavedExitGuard(!sending && Object.values(contact).some((value) => typeof value === 'string' && value.trim()));
  const [quantityDrafts, setQuantityDrafts] = useState<Record<string, string>>({});
  const [quantityNotices, setQuantityNotices] = useState<Record<string, string>>({});

  // E-086: rascunho de quantidade de item removido (ou da seleção limpa) não fica pendurado.
  useEffect(() => {
    setQuantityDrafts((drafts) => {
      const keys = new Set(cart.items.map((item) => item.key));
      const kept = Object.entries(drafts).filter(([key]) => keys.has(key));
      return kept.length === Object.keys(drafts).length ? drafts : Object.fromEntries(kept);
    });
  }, [cart.items]);
  // N-152: os anexos do rascunho retomado voltam marcados; na retomada só ficam
  // os que ainda existem na conta.
  const [briefingAssetIds, setBriefingAssetIds] = useState<string[]>(() => savedDraft.assetIds ?? []);
  useEffect(() => {
    if (!savedDraft.assetIds?.length) return;
    let cancelado = false;
    void pruneMyBriefingAssetIds(savedDraft.assetIds)
      .then((vivos) => {
        if (cancelado) return;
        // Só poda o que veio do rascunho; anexo escolhido depois não é afetado.
        setBriefingAssetIds((current) => current.filter((id) => vivos.includes(id) || !savedDraft.assetIds!.includes(id)));
      })
      .catch(() => undefined);
    return () => { cancelado = true; };
    // Só na montagem: a lista que vem do rascunho não muda depois.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // N-014: a confirmação deixou de ser estado desta página; aqui só se marca
  // que o envio concluiu, e a tela de confirmação lê o recibo da sessão.
  const [sent, setSent] = useState(false);
  // N-095: confirmação visível e focável quando o envio cai no modo e-mail.
  const [emailSuccess, setEmailSuccess] = useState<{ message: string; href: string } | null>(null);
  const emailLinkRef = useRef<HTMLAnchorElement>(null);
  const emailSuccessTitleRef = useRef<HTMLHeadingElement>(null);
  const [successProtocol, setSuccessProtocol] = useState('');
  const [website, setWebsite] = useState('');
  const [confirmClearSelection, setConfirmClearSelection] = useState(false);
  const clearSelection = () => { if (cart.itemCount > 0) setConfirmClearSelection(true); };
  const formRef = useRef<HTMLFormElement>(null);
  const availabilityNoticeRef = useRef<HTMLDivElement>(null);
  // Ao responder ou recusar, os quatro botões deixam de existir. Sem mover o
  // foco, o teclado perde a posição e a região de status nasce já preenchida,
  // então o leitor de tela não anuncia nada.
  const submittingRef = useRef(false);
  const requestAttemptRef = useRef<{ id: string; submittedAt: string } | null>(null);
  const cartInitializedRef = useRef(false);
  const briefingTrackedRef = useRef(false);
  const draftResumeTrackedRef = useRef(false);
  // PF-120: último campo tocado e retrato do preenchimento, para o evento de
  // abandono disparado na saída da rota.
  const lastQuoteFieldRef = useRef<QuoteFormField | 'none'>('none');
  const abandonSnapshotRef = useRef({ filledFields: 0, submitted: false });
  // N-095: o título da confirmação recebe o foco ao chegar.
  const identityInitializedRef = useRef(false);
  const submitAbortControllerRef = useRef<AbortController | null>(null);
  const currentIdentityRef = useRef(identityKey);
  currentIdentityRef.current = identityKey;
  const latestSelectionRef = useRef({ items: cart.items, campaign: cart.campaign, selectionTitle: cart.selectionTitle, selectionIdea: cart.selectionIdea });
  // A reconciliação depois do 201 ocorre dentro da mesma janela de commit que
  // pode receber uma edição no drawer. Atualizar no render, como fazemos com
  // currentIdentityRef, impede que uma resposta veja o snapshot anterior
  // enquanto aguarda o useEffect passivo da seleção recém-editada.
  latestSelectionRef.current = { items: cart.items, campaign: cart.campaign, selectionTitle: cart.selectionTitle, selectionIdea: cart.selectionIdea };
  // Z-224: a nota compacta leva origem, campanha, ideia e link junto ao texto
  // digitado; o mesmo texto que vai no payload alimenta o aviso de repetição (H08).
  const quizResult = quizResultForCampaign(cart.campaign);
  const ideaFromAi = Boolean(cart.selectionTitle?.startsWith(IDEA_BRIEFING_PREFIX) || contact.notes.includes(IDEA_BRIEFING_PREFIX));
  const rememberedLanding = rememberedShareLanding();
  const shareOriginInUrl = shareOriginFromSearch(location.search);
  const leadOrigin: LeadOrigin | null = shareOriginInUrl
    ?? (quizResult ? 'quiz' : null)
    ?? (ideaFromAi ? 'ideia-ia' : null)
    ?? rememberedLanding?.origin
    ?? null;
  const magazinePath = shareOriginInUrl === 'revista'
    ? location.pathname
    : rememberedLanding?.origin === 'revista' ? rememberedLanding.path : '';
  const leadLink = magazinePath.startsWith('/revista/')
    ? withShareOrigin(new URL(magazinePath, publicSiteOrigin()).href, 'revista')
    : sharedSelectionUrl(cart.items, publicSiteOrigin());
  const normalizedBriefing = normalizeQuoteBriefing(briefing);
  const leadNotes = buildLeadNotes({
    origin: leadOrigin,
    campaign: cart.campaign,
    briefing: normalizedBriefing,
    deadline: contact.deadline,
    campaignName: briefing.actionName || cart.selectionTitle,
    idea: cart.selectionIdea,
    quizResult,
    selectionUrl: leadLink,
    freeNotes: contact.notes,
  });
  const briefingFingerprint = quoteBriefingFingerprint({
    email: contact.email,
    notes: leadNotes,
    items: cart.items,
    campaign: cart.campaign,
    briefing: normalizedBriefing,
  });
  const similarMinuteCount = cart.items.length ? similarSentBriefingMinutes(briefingFingerprint) : null;
  const similarNotice = similarMinuteCount === null ? null : similarBriefingNotice(similarMinuteCount);
  const totalUnits = useMemo(() => cart.items.reduce((sum, item) => sum + item.quantity, 0), [cart.items]);
  // Z-219: o contexto que a pessoa preencheu aqui — itens, campanha, verba e
  // prazo — tambem abre a conversa no WhatsApp, para quem prefere falar antes.
  const whatsappHref = buildSelectionWhatsAppHref({
    campaignName: cart.selectionTitle,
    briefing: campaignBriefLabels(cart.campaign),
    items: cart.items,
    selectionUrl: sharedSelectionUrl(cart.items),
    budget: briefing.budgetRange
      ? `${quoteBriefingLabels.budgetRange[briefing.budgetRange]}${briefing.budgetScope ? ` ${quoteBriefingLabels.budgetScope[briefing.budgetScope]}` : ''}`
      : null,
    deadline: briefing.eventDate ? `Evento em ${localizedDate(briefing.eventDate)}` : null,
  });
  // UX63/ZD-11: o aviso de prazo curto usa o prazo publicado do produto, nunca um
  // número genérico. A revalidação segue o caminho das referências salvas; se o
  // produto não publica prazo, a seleção não recebe aviso.
  const selectedProductIds = useMemo(
    () => [...new Set(cart.items.map((item) => item.productId))].sort(),
    [cart.items],
  );
  const [productionBusinessDays, setProductionBusinessDays] = useState<number | null>(null);
  useEffect(() => {
    if (selectedProductIds.length === 0) {
      setProductionBusinessDays(null);
      return;
    }
    const controller = new AbortController();
    void (async () => {
      try {
        const products = await fetchProductsByIds(selectedProductIds, controller.signal, Math.min(selectedProductIds.length, 50));
        const longest = products.reduce((max, product) => (
          product.leadTimeDays && product.leadTimeDays > 0 ? Math.max(max, product.leadTimeDays) : max
        ), 0);
        if (!controller.signal.aborted) setProductionBusinessDays(longest > 0 ? longest : null);
      } catch {
        if (!controller.signal.aborted) setProductionBusinessDays(null);
      }
    })();
    return () => controller.abort();
  }, [selectedProductIds]);
  const campaignLabels = useMemo(() => campaignBriefLabels(cart.campaign), [cart.campaign]);
  const [campaignContextOpen, setCampaignContextOpen] = useState(false);
  const activeCampaign = cart.campaign;
  const setActiveCampaign = (campaign: CampaignBrief | undefined) => {
    setCampaignContextOpen(false);
    // PF-54: o contexto recuperado só pode ser editado ou removido aqui; os
    // dois casos descrevem um conflito real com a direção que veio do catálogo.
    if (activeCampaign && !campaign) {
      trackFunnelEvent('campaign_context_adjusted', { resolution: 'removida', fields: campaignFieldsCount(activeCampaign) });
    }
    cart.setCampaign(campaign);
    requestAttemptRef.current = null;
    clearSubmissionAttempt(STORAGE_KEYS.quoteAttempt.name);
  };
  const updateActiveCampaign = <Key extends keyof CampaignBrief>(key: Key, value: CampaignBrief[Key]) => {
    const next: CampaignBrief = {
      source: activeCampaign?.source ?? 'finder',
      ...activeCampaign,
      [key]: value,
    };
    if (activeCampaign?.[key] !== value) {
      trackFunnelEvent('campaign_context_adjusted', { resolution: 'editada', fields: campaignFieldsCount(next) });
    }
    cart.setCampaign(next);
    requestAttemptRef.current = null;
    clearSubmissionAttempt(STORAGE_KEYS.quoteAttempt.name);
  };
  const minimumDeadline = localDateInputValue();
  const deadlineNotice = shortDeadlineNotice(contact.deadline, undefined, productionBusinessDays);
  const eventDateNotice = shortDeadlineNotice(briefing.eventDate, undefined, productionBusinessDays);
  const hasSuccess = sent;
  // Atualizado no render, como `currentIdentityRef` acima: a limpeza de efeito
  // que dispara o abandono roda depois do último commit e precisa ler o estado
  // daquele commit, não o da montagem.
  abandonSnapshotRef.current = {
    filledFields: countFilledQuoteFields(contact, briefing),
    submitted: hasSuccess,
  };
  // PF-54: a resposta sobre clareza é opcional e só aparece para o envio que
  // acabou de ser confirmado; recusar não altera nada no atendimento.

  useEffect(() => () => {
    // A navegação não pode deixar uma solicitação antiga concluir em segundo
    // plano e limpar o carrinho/rascunho já usado em outra rota. A chave de
    // idempotência permanece no sessionStorage: o servidor pode ter gravado
    // o orçamento antes de o abort chegar à rede, e uma nova tentativa com o
    // mesmo briefing precisa deduplicar essa persistência tardia.
    const controller = submitAbortControllerRef.current;
    if (!controller) return;
    controller.abort();
    requestAttemptRef.current = null;
  }, []);

  useEffect(() => {
    if (briefingTrackedRef.current || cart.items.length === 0) return;
    briefingTrackedRef.current = true;
    trackFunnelEvent('briefing_started', { item_count: cart.items.length });
  }, [cart.items.length]);

  // N-160: rascunho recuperado era invisível ao funil. `ageMs` só existe quando
  // loadQuoteDraft de fato restaurou algo, então a guarda é a própria idade.
  useEffect(() => {
    if (draftResumeTrackedRef.current || savedDraft.ageMs === undefined) return;
    draftResumeTrackedRef.current = true;
    trackFunnelEvent('quote_draft_resumed', {
      age_band: draftAgeBand(savedDraft.ageMs),
      item_count: cart.items.length,
    });
  }, [savedDraft.ageMs, cart.items.length]);

  // PF-120: fecha o par de `briefing_started`. Sem este evento, briefing aberto
  // e abandonado não se distingue de briefing nunca aberto, e o funil não tem
  // denominador. Só sai quando o briefing começou e não houve envio confirmado.
  useEffect(() => () => {
    if (!briefingTrackedRef.current || abandonSnapshotRef.current.submitted) return;
    trackFunnelEvent('briefing_abandoned', {
      last_field: lastQuoteFieldRef.current,
      filled_fields: abandonSnapshotRef.current.filledFields,
    });
  }, []);

  // R08: troca de titular (login → outro login, ou logout) em qualquer aba
  // deve invalidar os dados pessoais ativos deste formulário. Sem isto, o
  // storage é limpo (CustomerAuthContext) mas o estado React permanece — a
  // primeira edição de qualquer campo regrava o contato do titular anterior.
  // A seleção de produtos (cart) não é dado de titular e é preservada;
  // actionName é derivado de cart.selectionTitle, não do titular, então é
  // recomposto em vez de zerado.
  useEffect(() => {
    if (!identityInitializedRef.current) {
      identityInitializedRef.current = true;
      return;
    }
    submitAbortControllerRef.current?.abort();
    setContact(EMPTY_QUOTE_CONTACT);
    setBriefing({ ...EMPTY_QUOTE_BRIEFING, actionName: cart.selectionTitle?.trim() || '' });
    setErrors({});
    setBriefingErrors({});
    setWebsite('');
    setQuantityDrafts({});
    setBriefingAssetIds([]);
    setSubmitError('');
    setSent(false);
    setSending(false);
    submittingRef.current = false;
    requestAttemptRef.current = null;
    clearPersonalQuoteStorage();
    // cart é o valor memoizado do QuoteCartContext e ganha nova referência a
    // cada mudança de estado do carrinho (mesmo padrão já visto em outros
    // efeitos deste projeto); só a troca de titular deve disparar este reset.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [identityKey]);

  // E-085/N-158: grava o rascunho 400 ms depois da última tecla, não a cada tecla, e o
  // próprio aviso de rascunho não dispara nova gravação.
  useEffect(() => {
    if (hasSuccess) {
      clearQuoteDraft();
      return;
    }
    const timeout = window.setTimeout(() => {
      const saved = saveQuoteDraft({ contact, briefing, assetIds: briefingAssetIds });
      if (saved) {
        // Preserva avisos de descarte; limpa apenas o aviso de falha de salvamento.
        setDraftNotice((current) => (current.startsWith('Não foi possível') ? '' : current));
      } else {
        setDraftNotice('Não foi possível salvar o rascunho neste navegador. Os campos continuam visíveis até você sair da página.');
      }
    }, QUOTE_DRAFT_SAVE_DELAY_MS);
    return () => window.clearTimeout(timeout);
  }, [briefing, briefingAssetIds, contact, hasSuccess]);

  // O atraso acima não pode perder a última edição: sair da página, recarregar ou
  // trocar de rota grava na hora o que ainda estava esperando.
  const latestDraftRef = useRef({ contact, briefing, assetIds: briefingAssetIds, hasSuccess });
  latestDraftRef.current = { contact, briefing, assetIds: briefingAssetIds, hasSuccess };
  useEffect(() => {
    const flush = () => {
      const latest = latestDraftRef.current;
      if (!latest.hasSuccess) saveQuoteDraft({ contact: latest.contact, briefing: latest.briefing, assetIds: latest.assetIds });
    };
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

  // Z-251: consulta o CNPJ e preenche empresa/setor (CNAE) prontos e editáveis.
  async function fillFromCnpj() {
    if (!isValidCnpj(contact.cnpj || '')) {
      setCnpjNote('Esse CNPJ não confere; confira os números ou preencha à mão.');
      return;
    }
    setCnpjBusy(true);
    setCnpjNote('');
    const result = await lookupCnpj(contact.cnpj || '');
    setCnpjBusy(false);
    if (!result.ok) {
      setCnpjNote(result.message);
      return;
    }
    const { company } = result;
    setContact((current) => ({
      ...current,
      company: company.company || current.company,
      ...(company.sector ? { sector: company.sector } : {}),
    }));
    setErrors((current) => ({ ...current, company: undefined }));
    setCnpjNote(company.sector ? `Preenchido: ${company.company} · ${company.sector}` : `Preenchido: ${company.company}`);
  }

  function updateField<Key extends keyof QuoteContact>(key: Key, value: QuoteContact[Key]) {
    setContact((current) => ({ ...current, [key]: value }));
    lastQuoteFieldRef.current = key;
    requestAttemptRef.current = null;
    clearSubmissionAttempt(STORAGE_KEYS.quoteAttempt.name);
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
    // Z-105: o recebimento só resolve (ou mantém) o conflito de datas; reavalia o
    // erro do evento com o novo valor em vez de apagá-lo.
    if (key === 'deadline' && briefingErrors.eventDate) {
      const error = getQuoteBriefingValidationError({ ...briefing, budgetScope: '', budgetRange: '' }, value as string, minimumDeadline);
      setBriefingErrors((current) => ({ ...current, eventDate: error?.message }));
    }
  }

  // N-147: valida uma única chave ao sair do campo, reaproveitando `validate`.
  // Avalia só na hora de mostrar (`latestDraftRef`): entre o blur e o fim do clique o
  // valor pode ter mudado.
  function validateField<Key extends keyof QuoteContact>(key: Key) {
    if (submittingRef.current) return;
    afterPointerRelease(() => {
      const message = validate(latestDraftRef.current.contact)[key];
      // N-160: o funil não via em qual campo o visitante para. Só o nome do
      // campo sai; nunca o valor digitado nem a mensagem.
      if (message) trackFunnelEvent('quote_validation_failed', { field: key });
      setTouchedFields((current) => (current[key] ? current : { ...current, [key]: true }));
      setErrors((current) => (current[key] === message ? current : { ...current, [key]: message }));
    });
  }

  // Z-105: data do evento e par de verba também avisam ao sair do campo, com a
  // mesma regra do envio. A data é avaliada sem a verba, e vice-versa, para o
  // erro de um não esconder o do outro.
  function validateBriefingFields(fields: Array<'eventDate' | 'budgetScope' | 'budgetRange'>) {
    if (submittingRef.current) return;
    afterPointerRelease(() => {
      const latest = latestDraftRef.current;
      const subject = fields.includes('eventDate')
        ? { ...latest.briefing, budgetScope: '' as const, budgetRange: '' as const }
        : { ...latest.briefing, eventDate: '' };
      const error = getQuoteBriefingValidationError(subject, latest.contact.deadline, minimumDeadline);
      const failed = fields.find((field) => field === error?.field);
      if (failed) trackFunnelEvent('quote_validation_failed', { field: failed });
      setBriefingErrors((current) => ({
        ...current,
        ...Object.fromEntries(fields.map((field) => [field, field === failed ? error?.message : undefined])),
      }));
    });
  }

  // Passar de um campo de verba para o outro ainda é preencher o par.
  function validateBudgetPair(next: EventTarget | null) {
    const id = next instanceof HTMLElement ? next.id : '';
    if (id !== 'budgetScope' && id !== 'budgetRange') validateBriefingFields(['budgetScope', 'budgetRange']);
  }

  function updateBriefing<Key extends keyof QuoteBriefingForm>(key: Key, value: QuoteBriefingForm[Key]) {
    setBriefing((current) => ({ ...current, [key]: value }));
    lastQuoteFieldRef.current = key;
    if (briefingErrors[key]) setBriefingErrors((current) => ({ ...current, [key]: undefined }));
    if (submitError) setSubmitError('');
    if (uncertainSubmission) setUncertainSubmission(false);
    if (key === 'actionName') cart.setSelectionTitle(value as string);
    // PF-54: registra quais dimensões do resumo foram ajustadas, nunca o texto.
    trackFunnelEvent('summary_edited', { field: key, filled: Boolean(String(value ?? '').trim()) });
    requestAttemptRef.current = null;
    clearSubmissionAttempt(STORAGE_KEYS.quoteAttempt.name);
  }

  function commitItemQuantity(key: string, minimum: number) {
    const draft = quantityDrafts[key];
    if (draft === undefined) return;
    const nextQuantity = draft ? Number(draft) : minimum;
    const notice = minimumQuantityNotice(nextQuantity, minimum);
    setQuantityNotices((notices) => {
      const { [key]: _notice, ...remaining } = notices;
      return notice ? { ...remaining, [key]: notice } : remaining;
    });
    setQuantityDrafts((drafts) => {
      const { [key]: _draft, ...remaining } = drafts;
      return remaining;
    });
    cart.updateQuantity(key, nextQuantity);
  }

  // E-065: a quantidade de kits segue o mesmo rascunho dos itens avulsos — digitar
  // "150" não vira o mínimo no primeiro dígito; o limite é aplicado ao sair do campo.
  function commitKitQuantity(groupId: string, minimum: number) {
    const key = `kit:${groupId}`;
    const draft = quantityDrafts[key];
    if (draft === undefined) return;
    setQuantityDrafts((drafts) => {
      const { [key]: _draft, ...remaining } = drafts;
      return remaining;
    });
    cart.updateKitQuantity(groupId, draft ? Number(draft) : minimum);
  }

  function adjustItemQuantity(key: string, currentQuantity: number, minimum: number, delta: number) {
    const draft = quantityDrafts[key];
    const parsed = Number(draft);
    const baseQuantity = draft && Number.isFinite(parsed) ? parsed : currentQuantity;
    const nextQuantity = Math.min(999999, Math.max(minimum, Math.round(baseQuantity + delta)));
    setQuantityDrafts((drafts) => {
      const { [key]: _draft, ...remaining } = drafts;
      return remaining;
    });
    cart.updateQuantity(key, nextQuantity);
  }

  function kitQuantityBounds(groupId: string) {
    const components = cart.items.filter((item) => item.kitGroupId === groupId && item.unitsPerKit);
    return {
      minimum: components.reduce((value, item) => Math.max(value, Math.ceil(item.minQuantity / (item.unitsPerKit || 1))), 1),
      maximum: components.reduce((value, item) => Math.min(value, Math.floor(999_999 / (item.unitsPerKit || 1))), 999_999),
    };
  }

  function discardDraft() {
    // N-160: só este caminho é descarte do visitante. Os outros dois
    // clearQuoteDraft() da tela são limpeza depois do envio confirmado.
    trackFunnelEvent('quote_draft_discarded', { age_band: draftAgeBand(savedDraft.ageMs ?? 0) });
    saveQuoteDraft({ contact, briefing, assetIds: briefingAssetIds });
    clearQuoteDraft();
    // E-079: o campo "Como você chama esta ação" grava no nome da seleção; apagar o
    // rascunho limpa os dois, senão o nome volta sozinho no título e ao recarregar.
    const removedTitle = cart.selectionTitle;
    setDiscardedDraft({ draft: { contact, briefing }, title: removedTitle });
    cart.setSelectionTitle(undefined);
    setContact(EMPTY_QUOTE_CONTACT);
    setBriefing(EMPTY_QUOTE_BRIEFING);
    setErrors({});
    setBriefingErrors({});
    setTouchedFields({});
    setDraftNotice('O rascunho foi apagado deste navegador. A sua seleção de produtos foi mantida.');
    setDraftDismissed(true);
  }

  // N-143: devolve o briefing apagado (e o nome da ação) e regrava o rascunho.
  function undoDiscardDraft() {
    if (!discardedDraft) return;
    setContact(discardedDraft.draft.contact);
    setBriefing(discardedDraft.draft.briefing);
    if (discardedDraft.title !== undefined) cart.setSelectionTitle(discardedDraft.title);
    saveQuoteDraft(discardedDraft.draft);
    setDiscardedDraft(null);
    setDraftNotice('');
  }

  // N-139: enquanto o visitante não mexer no formulário nem descartar, o aviso
  // do rascunho recuperado fica visível com a data e a saída.
  function dismissDraftNotice() {
    setDraftDismissed(true);
  }

  // N-139: a data do rascunho aparece junto ao aviso, no formato que o visitante
  // reconhece; a mensagem só existe quando algo de fato foi recuperado.
  const draftResumeLabel = savedDraft.updatedAt
    ? `Recuperamos o que você preencheu em ${new Date(savedDraft.updatedAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}.`
    : '';
  const showDraftResume = Boolean(draftResumeLabel) && !draftDismissed;

  const accountEmail = auth.user?.email?.trim() || '';
  useEffect(() => {
    if (!accountEmail) return;
    setContact((current) => (current.email.trim() ? current : { ...current, email: accountEmail }));
  }, [accountEmail]);

  useEffect(() => {
    if (!cartInitializedRef.current) {
      cartInitializedRef.current = true;
      return;
    }
    requestAttemptRef.current = null;
    clearSubmissionAttempt(STORAGE_KEYS.quoteAttempt.name);
  }, [cart.items]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (website || submittingRef.current) return;
    if (cart.items.some((item) => item.productUnavailable || item.variantUnavailable)) {
      setSubmitError('Revise as referências indisponíveis antes de enviar o briefing.');
      availabilityNoticeRef.current?.focus();
      return;
    }
    const nextErrors = validate(contact);
    setSubmitAttempted(true);
    setErrors(nextErrors);
    setTouchedFields(
      Object.fromEntries(Object.keys(QUOTE_CONTACT_LABELS).map((field) => [field, true])) as Partial<
        Record<keyof QuoteContact, boolean>
      >,
    );
    const firstError = Object.keys(nextErrors)[0] as keyof QuoteContact | undefined;
    if (firstError) {
      formRef.current?.querySelector<HTMLElement>(`[name="${firstError}"]`)?.focus();
      return;
    }
    const briefingError = getQuoteBriefingValidationError(briefing, contact.deadline, minimumDeadline);
    setBriefingErrors(briefingError ? { [briefingError.field]: briefingError.message } : {});
    if (briefingError) {
      setSubmitError(briefingError.message);
      formRef.current?.querySelector<HTMLElement>(`[name="${briefingError.field}"]`)?.focus();
      return;
    }
    if (!cart.items.length) return;
    if (briefingAssetIds.length && auth.user?.email?.trim().toLowerCase() !== contact.email.trim().toLowerCase()) {
      setSubmitError('Use o mesmo e-mail da conta para vincular os arquivos privados a este briefing.');
      formRef.current?.querySelector<HTMLElement>('[name="email"]')?.focus();
      return;
    }
    submittingRef.current = true;
    setSending(true);
    setSubmitError('');
    const submittedContactName = contact.name;
    const submittedItemCount = cart.items.length;
    const controller = new AbortController();
    const operationIdentity = identityKey;
    const operationLocation = browserLocationKey();
    const operationIsStale = () => controller.signal.aborted
      || currentIdentityRef.current !== operationIdentity
      // A URL muda de forma síncrona ao clicar em um Link, mas a limpeza do
      // componente pode esperar o próximo commit do React. Sem esta guarda,
      // uma resposta já em trânsito (observada no WebKit) consegue concluir
      // nesse intervalo e limpar a seleção da rota seguinte.
      || browserLocationKey() !== operationLocation;
    submitAbortControllerRef.current = controller;
    const submittedSelection = latestSelectionRef.current;
    try {
      const attempt = requestAttemptRef.current || getOrCreateSubmissionAttempt(STORAGE_KEYS.quoteAttempt.name);
      requestAttemptRef.current = attempt;
      // Z-224: o texto digitado segue intocado; a nota compacta viaja no mesmo
      // `contact.notes`, já dentro do limite de 800 do contrato.
      const submittedBriefing = normalizeQuoteBriefing(briefing);
      const submittedNotes = buildLeadNotes({
        origin: leadOrigin,
        campaign: submittedSelection.campaign,
        briefing: submittedBriefing,
        deadline: contact.deadline,
        campaignName: briefing.actionName || submittedSelection.selectionTitle,
        idea: submittedSelection.selectionIdea,
        quizResult,
        selectionUrl: leadLink,
        freeNotes: contact.notes,
      });
      const payload = buildQuotePayload({ ...contact, notes: submittedNotes }, submittedSelection.items, undefined, attempt.submittedAt, attempt.id, submittedSelection.campaign, submittedBriefing);
      const result = await submitQuoteRequest(payload, controller.signal);
      // Alguns intermediários de rede/testes podem concluir uma resposta que
      // já estava em trânsito quando AbortController recebeu abort(). Não
      // basta depender da rejeição do fetch: uma resposta tardia nunca pode
      // transformar o briefing do próximo titular em confirmação de sucesso.
      if (operationIsStale()) return;
      if (result.mode === 'endpoint') {
        // Z-224/H08: grava a impressão digital do que acabou de ser aceito
        // para avisar se a pessoa reenviar o mesmo briefing em minutos.
        rememberSentBriefing(quoteBriefingFingerprint({
          email: contact.email,
          notes: submittedNotes,
          items: submittedSelection.items,
          campaign: submittedSelection.campaign,
          briefing: submittedBriefing,
        }));
        trackFunnelEvent('quote_submitted', { item_count: submittedSelection.items.length, has_deadline: Boolean(contact.deadline) });
        // Z-228: comemoração só no envio de verdade (o modo rascunho de e-mail fica de fora).
        celebrate();
        const shouldAttachAssets = Boolean(result.requestId && briefingAssetIds.length && auth.user);
        const pendingAssets = shouldAttachAssets
          ? { status: 'pending' as const, count: briefingAssetIds.length, ids: briefingAssetIds }
          : undefined;

        // O 201 significa que o orçamento já existe. Finalizamos o estado
        // local antes de qualquer RPC opcional de anexos; assim, navegar
        // durante essa pós-etapa nunca deixa carrinho/rascunho prontos para
        // reenviar a mesma solicitação com uma nova chave idempotente.
        const latestSelection = latestSelectionRef.current;
        const selectionContextChanged = !sameQuoteSelectionContext(latestSelection, submittedSelection);
        if (sameQuoteSelection(latestSelection, submittedSelection)) cart.reset();
        else if (selectionContextChanged) cart.replaceItems(latestSelection.items);
        else cart.replaceItems(remainingItemsAfterSubmission(submittedSelection.items, latestSelection.items));
        clearQuoteDraft();
        clearQuoteRepeat();
        setContact(EMPTY_QUOTE_CONTACT);
        setBriefing(EMPTY_QUOTE_BRIEFING);
        // N-014: o recibo vai para o armazenamento da sessão e o endereço da
        // confirmação passa a ser próprio; recarregar não apaga o protocolo.
        if (result.requestId) {
          saveQuoteReceipt({
            protocol: result.requestId,
            contactName: submittedContactName,
            itemCount: submittedItemCount,
            confirmations: result.confirmations,
            assets: pendingAssets,
            hasCampaign: Boolean(submittedSelection.campaign),
            createdAt: new Date().toISOString(),
          });
        }
        setSent(true);
        setSuccessProtocol(result.requestId ?? '');
        requestAttemptRef.current = null;
        clearSubmissionAttempt(STORAGE_KEYS.quoteAttempt.name);

        if (result.requestId && briefingAssetIds.length && auth.user) {
          try {
            await auth.claimHistory();
            if (operationIsStale()) return;
            const count = await attachMyBriefingAssetsToQuote(result.requestId, briefingAssetIds);
            if (operationIsStale()) return;
            updateQuoteReceipt({ assets: { status: 'attached', count } });
          } catch {
            if (operationIsStale()) return;
            // O orçamento já foi persistido. Uma falha de vínculo de arquivo não
            // pode transformar sucesso em retry e criar uma tentativa duplicada.
            // Os ids ficam no recibo para a confirmação oferecer nova tentativa
            // de vínculo — só do arquivo, nunca do briefing.
            updateQuoteReceipt({ assets: { status: 'pending', count: briefingAssetIds.length, ids: briefingAssetIds } });
          }
        }
      } else {
        // O modo e-mail abre o aplicativo externo: não há confirmação de servidor
        // para mostrar, e por isso não existe recibo a gravar.
        // N-191: o evento é próprio — o rascunho aberto não é pedido recebido.
        trackFunnelEvent('quote_email_draft_opened', { item_count: submittedSelection.items.length });
        setSent(true);
        setSuccessProtocol('');
        // N-095: no modo e-mail não há rota de confirmação. Em vez de sair sem
        // aviso, a página mostra o status e leva o foco ao título do painel.
        setEmailSuccess({ message: EMAIL_SUCCESS_MESSAGE, href: result.href });
        window.requestAnimationFrame(() => {
          emailLinkRef.current?.click();
          emailSuccessTitleRef.current?.focus({ preventScroll: true });
        });
        return;
      }
    } catch (error) {
      // A troca de titular já assumiu o estado da UI (efeito de identityEpoch);
      // mostrar um erro genérico agora exibiria uma mensagem sem relação com o
      // formulário recém-resetado, referente a uma submissão de outra pessoa.
      if (operationIsStale()) return;
      const status = error instanceof ClientRequestError ? error.status : undefined;
      const code = error instanceof ClientRequestError ? error.code : undefined;
      // D29: o estado de incerteza vem do código/status, nunca mais do texto.
      setUncertainSubmission(isUncertain(code, status));
      if (code === 'idempotency_conflict') {
        // A chave sobrevive ao recarregar a página; sem apagá-la, o próximo
        // envio voltaria a colidir com esta mesma tentativa.
        requestAttemptRef.current = null;
        clearSubmissionAttempt(STORAGE_KEYS.quoteAttempt.name);
      }
      const reason = code === 'client_timeout' ? 'timeout'
        : status === 429 ? 'rate_limited' : status === 409 ? 'conflict' : status !== undefined && status < 500 ? 'validation' : 'network';
      if (error instanceof ClientRequestError && error.fields.length) {
        // E-034: o campo recusado pelo servidor ganha o mesmo destaque da validação local.
        const serverErrors = contactFieldErrors(error.fields, Object.keys(QUOTE_CONTACT_LABELS) as Array<keyof QuoteContact>);
        const firstServerField = Object.keys(serverErrors)[0];
        if (firstServerField) {
          setErrors((current) => ({ ...current, ...serverErrors }));
          setTouchedFields((current) => ({ ...current, ...Object.fromEntries(Object.keys(serverErrors).map((field) => [field, true])) }));
          requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>(`[name="${firstServerField}"]`)?.focus());
        }
      }
      trackFunnelEvent('quote_submission_failed', { item_count: cart.items.length, reason });
      // D29: a tabela por status/código decide o texto nos casos que ela
      // redefine; fora dela, fica o que o servidor/http.ts já monta (origem,
      // 413, consentimento, item duplicado, erro de campo).
      const translated = visitorErrorMessage({ status, code, context: 'quote', customerAccountAvailable: Boolean(auth.user) });
      setSubmitError(translated ?? (error instanceof Error ? error.message : 'Não conseguimos enviar sua solicitação.'));
    } finally {
      if (submitAbortControllerRef.current === controller) submitAbortControllerRef.current = null;
      submittingRef.current = false;
      if (!operationIsStale()) setSending(false);
    }
  }

  // N-014: depois de o servidor criar o orçamento, a página troca para a rota da
  // confirmação. A checagem fica antes do carrinho vazio porque o envio reseta a seleção.
  if (hasSuccess && successProtocol) return <Navigate to={receiptPath(successProtocol)} replace />;

  if (emailSuccess) {
    return (
      <div className="success-page container">
        <Seo title="Briefing preparado" path="/orcamento" noIndex />
        <div className="sp-panel">
          <span className="success-page__icon"><CheckCircle2 size={42} /></span>
          <span className="section-kicker">Briefing preparado</span>
          <h1 ref={emailSuccessTitleRef} tabIndex={-1}>Falta só o envio do e-mail.</h1>
          <p role="status" aria-live="polite">{emailSuccess.message}</p>
          <a ref={emailLinkRef} className="sr-only" href={emailSuccess.href} tabIndex={-1} aria-hidden="true">Abrir e-mail</a>
          <div className="success-page__actions">
            <a className="button button--green" href={emailSuccess.href}>Abrir e-mail novamente</a>
            <button type="button" className="button button--outline" onClick={() => setEmailSuccess(null)}>Voltar ao briefing</button>
            <Link className="button button--outline" to="/catalogo">Voltar ao catálogo</Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="empty-quote container">
        <Seo title={QUOTE_PAGE_LABEL} path="/orcamento" noIndex />
        <span className="empty-icon"><ShoppingBag size={34} /></span>
        <span className="section-kicker">{QUOTE_PAGE_LABEL}</span>
        <h1>Sua seleção ainda está em branco.</h1>
        <p>Salve ao menos um produto. Depois você organiza quantidades, contexto e prazo em um único briefing.</p>
        <Link className="button button--green button--large" to="/catalogo">Explorar catálogo <ArrowRight size={18} /></Link>
      </div>
    );
  }

  return (
    <>
      <Seo title={QUOTE_PAGE_LABEL} description="Revise sua seleção de brindes, preencha o briefing e receba o orçamento personalizado." path="/orcamento" noIndex />
      <div className="quote-page__header" role="group" aria-label="Resumo do seu briefing">
        <div className="container">
          <div className="quote-print-identity"><img src="/brand/promo-brindes-logo-v2-800.webp" width="800" height="420" alt="Promo Brindes" /><span>Seleção de produtos · {new Intl.DateTimeFormat('pt-BR').format(new Date(`${localDateInputValue()}T12:00:00`))}</span></div>
          <BackLink to="/catalogo" label="Continuar escolhendo" preferred={quoteOrigin?.path ?? null} preferredLabel={quoteOrigin?.label ?? undefined} />
          <span className="section-kicker">Seleção feita. Contexto agora.</span>
          <h1>Transforme sua seleção em briefing.</h1>
          <p>Revise quantidades e compartilhe o essencial. Não há pagamento nem compromisso nesta etapa.</p>
          <button className="quote-print-button" type="button" onClick={() => { trackFunnelEvent('selection_printed', { item_count: cart.items.length }); window.print(); }}><Printer size={17} /> Imprimir / salvar em PDF</button>
          {/* N-140: a barra de etapas também é lida em texto, e a etapa atual é identificada. */}
          <p className="quote-steps__count">Passo 2 de 3 · Briefing</p>
          <ol className="quote-steps" aria-label="Etapas da solicitação"><li className="is-complete"><span aria-hidden="true"><CheckCircle2 /></span><span className="quote-steps__label">Seleção<small>Concluído</small></span></li><li className="is-current" aria-current="step"><span aria-hidden="true">2</span><span className="quote-steps__label">Briefing<small>Etapa atual</small></span></li><li className="is-pending"><span aria-hidden="true">3</span><span className="quote-steps__label">Curadoria</span></li></ol>
        </div>
      </div>

      <section className="quote-print-summary" aria-label="Resumo da campanha para impressão">
        <strong>{briefing.actionName || cart.selectionTitle || 'Seleção de produtos'}</strong>
        <span>{campaignLabels.length ? campaignLabels.join(' · ') : 'Minha seleção'}</span>
        {contact.deadline && <span>Recebimento desejado: {new Intl.DateTimeFormat('pt-BR').format(new Date(`${contact.deadline}T12:00:00`))}</span>}
        <small>Resumo sem dados pessoais. O briefing completo permanece protegido no envio.</small>
      </section>

      <div className="container quote-layout">
        <fieldset className="quote-items submission-lock" aria-labelledby="selection-title" disabled={sending}>
          <div className="quote-section-heading"><div><span>01</span><div><h2 id="selection-title">Produtos selecionados</h2><p>{cart.itemCount} {cart.itemCount === 1 ? 'item' : 'itens'} · {totalUnits.toLocaleString('pt-BR')} unidades estimadas</p></div></div><button type="button" onClick={clearSelection}>Limpar seleção</button></div>
          {cart.items.some((item) => item.productUnavailable || item.variantUnavailable) && <div ref={availabilityNoticeRef} className="quote-availability-alert" role="alert" tabIndex={-1}><strong>Esta seleção precisa de revisão.</strong><span>Um produto ou uma cor de uma solicitação anterior mudou no catálogo. Remova a referência sinalizada ou escolha uma opção atual.</span></div>}
          <div className="quote-items__list">
            {cart.items.map((item) => (
              <article className="quote-item" key={item.key}>
                <Link className="quote-item__image" to={`/produto/${item.slug}`} aria-label={`Abrir ${item.name}`}><img src={item.imageUrl} alt="" width="130" height="130" decoding="async" referrerPolicy="no-referrer" onError={replaceBrokenProductImage} /></Link>
                <div className="quote-item__main"><Link to={`/produto/${item.slug}`}>{item.name}</Link><p>Cód. {item.sku}</p>{item.kitGroupId && <span className="quote-item__kit">{item.kitName} · {item.kitQuantity?.toLocaleString('pt-BR')} kits × {item.unitsPerKit} un.{item.kitBoxName ? ` · ${item.kitBoxName}` : ''}{item.kitCustomPackaging ? ' · embalagem personalizada' : ''}</span>}{item.kitGroupId && item.kitMessage && <span className="kit-message-lines">“{item.kitMessage}”</span>}{item.colorName && <span className="quote-item__color"><i style={{ backgroundColor: item.colorHex }} /> {item.colorName}</span>}{item.productUnavailable && <span className="quote-item__unavailable">Produto não publicado. Escolha outra opção no catálogo.</span>}{item.variantUnavailable && !item.productUnavailable && <span className="quote-item__unavailable">Cor não publicada. Escolha uma opção atual.</span>}{quoteDecisionGroupsEnabled && <label className="quote-item__decision"><span>Como considerar</span><select aria-label={`Como considerar ${item.name}`} value={item.decisionGroup || 'primary'} onChange={(event) => cart.setItemDecisionGroup(item.key, event.target.value as 'primary' | 'alternative')}><option value="primary">Referência principal</option><option value="alternative">Alternativa para comparar</option></select></label>}{item.motivo && <p className="quote-item__reason">Por que: {item.motivo}</p>}{item.motivo && <span className="quote-item__print-reason">Por que: {item.motivo}</span>}{quoteDecisionGroupsEnabled && <span className="quote-item__print-decision">{item.decisionGroup === 'alternative' ? 'Alternativa para comparar' : 'Referência principal'}</span>}</div>
                {item.kitGroupId && item.kitQuantity && item.unitsPerKit ? (() => { const bounds = kitQuantityBounds(item.kitGroupId); return <div className="quote-item__quantity"><label htmlFor={`kit-quantity-${item.key}`}>Kits</label><div className="quantity-control quantity-control--small"><button type="button" onClick={() => cart.updateKitQuantity(item.kitGroupId!, item.kitQuantity! - 10)} aria-label="Diminuir quantidade de kits"><Minus size={15} /></button><input id={`kit-quantity-${item.key}`} type="number" min={bounds.minimum} max={bounds.maximum} inputMode="numeric" value={quantityDrafts[`kit:${item.kitGroupId}`] ?? item.kitQuantity} onFocus={(event) => event.currentTarget.select()} onChange={(event) => { const value = event.target.value.replace(/\D/g, ''); setQuantityDrafts((drafts) => ({ ...drafts, [`kit:${item.kitGroupId}`]: value })); }} onBlur={() => commitKitQuantity(item.kitGroupId!, bounds.minimum)} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }} /><button type="button" onClick={() => cart.updateKitQuantity(item.kitGroupId!, item.kitQuantity! + 10)} aria-label="Aumentar quantidade de kits"><Plus size={15} /></button></div><small>{item.kitQuantity.toLocaleString('pt-BR')} × {item.unitsPerKit} = {item.quantity.toLocaleString('pt-BR')} un.</small></div>; })() : <div className="quote-item__quantity"><label htmlFor={`quantity-${item.key}`}>Quantidade</label><div className="quantity-control quantity-control--small"><button type="button" onClick={() => adjustItemQuantity(item.key, item.quantity, item.minQuantity, -10)} aria-label="Diminuir quantidade"><Minus size={15} /></button><input id={`quantity-${item.key}`} type="number" min={item.minQuantity} max="999999" inputMode="numeric" value={quantityDrafts[item.key] ?? item.quantity} onFocus={(event) => event.currentTarget.select()} onChange={(event) => setQuantityDrafts((drafts) => ({ ...drafts, [item.key]: event.target.value.replace(/\D/g, '') }))} onBlur={() => commitItemQuantity(item.key, item.minQuantity)} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }} /><button type="button" onClick={() => adjustItemQuantity(item.key, item.quantity, item.minQuantity, 10)} aria-label="Aumentar quantidade"><Plus size={15} /></button></div>{item.minQuantity > 1 && <small>Mín. {item.minQuantity}</small>}{quantityNotices[item.key] && <small className="quantity-adjustment-notice" role="status">{quantityNotices[item.key]}</small>}</div>}
                <button className="quote-item__remove" type="button" onClick={() => cart.removeItem(item.key)} aria-label={`Remover ${item.name}`}><Trash2 size={18} /></button>
                <strong className="quote-item__print-quantity">{item.kitGroupId && item.kitQuantity ? `${item.kitQuantity.toLocaleString('pt-BR')} kits · ` : ''}{item.quantity.toLocaleString('pt-BR')} un.</strong>
              </article>
            ))}
          </div>
          <Link className="add-more-link" to="/catalogo"><Plus size={17} /> Adicionar mais produtos</Link>
        </fieldset>

        <section className="quote-form-section" aria-labelledby="briefing-title">
          <div className="quote-section-heading"><div><span>02</span><div><h2 id="briefing-title">Seu briefing</h2><p>Campos com * são obrigatórios</p></div></div><button type="button" className="text-button" disabled={sending} onClick={discardDraft}>Apagar rascunho</button></div>
          {repeatFields.length > 0 && (
            <aside className="quote-repeat-notice" role="status" aria-label="Briefing repetido do orçamento anterior">
              <strong>Este briefing vem do seu orçamento anterior.</strong>
              <p>Preenchemos {repeatFields.join(', ')}. Confira e ajuste antes de enviar; você pode mudar qualquer campo abaixo.</p>
            </aside>
          )}
          {repeatQuantityChanges.length > 0 && (
            <aside className="quote-repeat-notice" role="status" aria-label="Quantidades ajustadas ao repetir o briefing">
              <strong>O catálogo mudou desde o briefing original.</strong>
              <ul>
                {repeatQuantityChanges.map((change) => (
                  <li key={change.name}>{change.name}: {change.from.toLocaleString('pt-BR')} → {change.to.toLocaleString('pt-BR')} unidades (mínimo atual)</li>
                ))}
              </ul>
              <span>Confira as quantidades antes de enviar; você pode ajustar cada item na seleção.</span>
            </aside>
          )}
          {similarNotice && (
            <aside className="quote-repeat-notice" role="status" aria-label="Briefing parecido enviado há pouco">
              <strong>{similarNotice}</strong>
              <p>Se precisar complementar, pode enviar de novo; o envio não é bloqueado.</p>
            </aside>
          )}
          {showDraftResume && (
            <aside className="quote-draft-resume" role="status" aria-label="Rascunho recuperado">
              <span>{draftResumeLabel} Neste navegador, o rascunho fica por {QUOTE_DRAFT_RETENTION_LABEL}.</span>
              <button type="button" className="text-button" onClick={dismissDraftNotice}>Descartar aviso</button>
            </aside>
          )}
          <p className="quote-draft-notice" role="status">{draftNotice || `Seus dados deste formulário ficam salvos por ${QUOTE_DRAFT_RETENTION_LABEL} para evitar perda de trabalho; a seleção de produtos acima fica guardada separadamente e não expira sozinha (você a limpa com “Limpar seleção”).`} Não use este campo para dados sensíveis.{discardedDraft && (
            <> <button type="button" className="text-button quote-draft-notice__undo" onClick={undoDiscardDraft}>Desfazer</button></>
          )}</p>
          {(campaignLabels.length > 0 || campaignContextOpen) && (
            <aside className="quote-campaign-context" aria-label="Contexto recuperado da sua campanha">
              <div>
                <span>Contexto recuperado</span>
                <strong>Esta seleção já tem uma direção.</strong>
                <p>Você pode complementar no briefing; essas referências acompanham a análise do nosso time de especialistas. Se a direção mudou, ajuste o contexto antes de enviar.</p>
                {campaignContextOpen && (
                  <div className="quote-campaign-context__editor" style={{ display: 'grid', gap: 14, marginTop: 12 }} role="group" aria-label="Editor do contexto da campanha">
                    {([{ key: 'moment', id: 'campaignMoment', label: 'Momento', empty: 'Sem momento definido', options: CAMPAIGN_MOMENTS }, { key: 'audience', id: 'campaignAudience', label: 'Público', empty: 'Sem público definido', options: CAMPAIGN_AUDIENCES }, { key: 'scale', id: 'campaignScale', label: 'Escala', empty: 'Sem escala definida', options: CAMPAIGN_SCALES }, { key: 'mood', id: 'campaignMood', label: 'Clima', empty: 'Sem clima definido', options: CAMPAIGN_MOODS }] as const).map((field) => (
                      <div className="form-field form-field--wide" key={field.id}><label htmlFor={field.id}>{field.label}</label><select id={field.id} value={activeCampaign?.[field.key] ?? ''} onChange={(event) => updateActiveCampaign(field.key, event.target.value as CampaignBrief[typeof field.key])}><option value="">{field.empty}</option>{field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div>
                    ))}
                    <button type="button" className="button button--compact button--green" style={{ justifySelf: 'start' }} onClick={() => setCampaignContextOpen(false)}>Concluir</button>
                  </div>
                )}
              </div>
              <div className="quote-campaign-context__actions" style={{ display: 'grid', gap: 10, justifyItems: 'end' }}>
                {!campaignContextOpen && <ul>{campaignLabels.map((label) => <li key={label}>{label}</li>)}</ul>}
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  {/* CA 040: descartar o contexto nao pode depender de abrir o editor. */}
                  <button type="button" className="text-button text-button--danger" onClick={() => setActiveCampaign(undefined)}>Remover contexto</button>
                  {!campaignContextOpen && <button type="button" className="text-button" onClick={() => setCampaignContextOpen(true)}>Ajustar contexto</button>}
                </div>
              </div>
            </aside>
          )}
          <form ref={formRef} className="quote-form" onSubmit={(event) => void submit(event)} noValidate aria-busy={sending}>
            <fieldset className="submission-lock" disabled={sending}>
            <div className="honeypot" aria-hidden="true"><label>Website<input value={website} onChange={(event) => setWebsite(event.target.value)} autoComplete="off" tabIndex={-1} /></label></div>
            {!auth.user && <p className="quote-form__account-hint" id="quote-account-hint">Preencher o briefing não exige conta. Criar uma conta (opcional) guarda este briefing e o orçamento no seu histórico, permite anexar referências com segurança e acompanhar cada etapa. <Link to="/entrar?next=/orcamento">Entrar ou criar conta</Link></p>}
            {(() => {
              const summary = [
                ...(Object.keys(QUOTE_CONTACT_LABELS) as Array<keyof QuoteContact>)
                  .filter((field) => errors[field])
                  .map((field) => ({ id: field, label: QUOTE_CONTACT_LABELS[field], message: errors[field] as string })),
                ...(Object.keys(briefingErrors) as Array<keyof QuoteBriefingForm>)
                  .filter((field) => briefingErrors[field])
                  .map((field) => ({
                    id: field,
                    label: QUOTE_BRIEFING_LABELS[field] ?? 'Briefing',
                    message: briefingErrors[field] as string,
                  })),
              ];
              if (!submitAttempted || !summary.length) return null;
              return (
                <div className="quote-form-errors" role="group" aria-labelledby="quote-form-errors-title">
                  <p id="quote-form-errors-title">
                    Revise {summary.length === 1 ? 'o campo abaixo' : `os ${summary.length} campos abaixo`} para enviar:
                  </p>
                  <ul>
                    {summary.map((entry) => (
                      <li key={entry.id}>
                        <a href={`#${entry.id}`}>{entry.label}</a> — {entry.message}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })()}
            <div className="form-grid">
              <div className="form-field"><label htmlFor="name">Seu nome *</label><input id="name" name="name" autoComplete="name" maxLength={100} value={contact.name} onChange={(event) => updateField('name', event.target.value)} onBlur={() => validateField('name')} aria-invalid={Boolean(touchedFields.name && errors.name)} aria-describedby={touchedFields.name && errors.name ? 'name-error' : undefined} />{touchedFields.name && errors.name && <span id="name-error" className="field-error">{errors.name}</span>}</div>
              <div className="form-field form-field--wide"><label htmlFor="cnpj">CNPJ <span>opcional</span></label><div className="cnpj-field"><input id="cnpj" name="cnpj" inputMode="numeric" autoComplete="off" maxLength={18} placeholder="00.000.000/0000-00" value={contact.cnpj ? formatCnpj(contact.cnpj) : formatCnpj('')} onChange={(event) => { updateField('cnpj', event.target.value.replace(/\D/g, '')); setCnpjNote(''); }} onBlur={() => { validateField('cnpj'); if (isValidCnpj(contact.cnpj || '')) void fillFromCnpj(); }} aria-invalid={Boolean(touchedFields.cnpj && errors.cnpj)} aria-describedby={touchedFields.cnpj && errors.cnpj ? 'cnpj-error' : undefined} /><button type="button" className="cnpj-field__button" onClick={() => void fillFromCnpj()} disabled={cnpjBusy || !(contact.cnpj || '').replace(/\D/g, '').length}>{cnpjBusy ? 'Consultando…' : 'Buscar dados'}</button></div><small>Com o CNPJ preenchemos a razão social e o setor — você pode corrigir o que quiser.</small>{touchedFields.cnpj && errors.cnpj ? <span id="cnpj-error" className="field-error">{errors.cnpj}</span> : cnpjNote && <span className="cnpj-field__note" role="status">{cnpjNote}</span>}</div>
              <div className="form-field"><label htmlFor="company">Empresa *</label><input id="company" name="company" autoComplete="organization" maxLength={150} value={contact.company} onChange={(event) => updateField('company', event.target.value)} onBlur={() => validateField('company')} aria-invalid={Boolean(touchedFields.company && errors.company)} aria-describedby={touchedFields.company && errors.company ? 'company-error' : undefined} />{touchedFields.company && errors.company && <span id="company-error" className="field-error">{errors.company}</span>}</div>
              <div className="form-field"><label htmlFor="sector">Setor <span>opcional</span></label><input id="sector" name="sector" maxLength={120} placeholder="Ex.: Fabricação de cosméticos" value={contact.sector || ''} onChange={(event) => updateField('sector', event.target.value)} /></div>
              <div className="form-field"><label htmlFor="email">Seu e-mail *</label><input id="email" name="email" type="email" inputMode="email" autoComplete="email" maxLength={160} value={contact.email} onChange={(event) => updateField('email', event.target.value)} onBlur={() => validateField('email')} aria-invalid={Boolean(touchedFields.email && errors.email)} aria-describedby={touchedFields.email && errors.email ? 'email-error' : undefined} />{touchedFields.email && errors.email && <span id="email-error" className="field-error">{errors.email}</span>}</div>
              <div className="form-field"><label htmlFor="phone">Telefone / WhatsApp *</label><input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={16} placeholder="(11) 99999-9999" value={contact.phone} onChange={(event) => updateField('phone', formatPhone(event.target.value))} onBlur={() => validateField('phone')} aria-invalid={Boolean(touchedFields.phone && errors.phone)} aria-describedby={touchedFields.phone && errors.phone ? 'phone-error' : undefined} />{touchedFields.phone && errors.phone && <span id="phone-error" className="field-error">{errors.phone}</span>}</div>
              <div className="form-field"><label htmlFor="city">Cidade / UF <span>opcional</span></label><input id="city" name="city" autoComplete="address-level2" maxLength={100} placeholder="Ex.: São Paulo / SP" value={contact.city} onChange={(event) => updateField('city', event.target.value)} /></div>
              <div className="form-field"><label htmlFor="deadline">Quando você precisa receber? <span>opcional</span></label><input id="deadline" name="deadline" type="date" min={minimumDeadline} value={contact.deadline} onChange={(event) => updateField('deadline', event.target.value)} onBlur={() => { validateField('deadline'); if (briefing.eventDate) validateBriefingFields(['eventDate']); }} aria-invalid={Boolean(touchedFields.deadline && errors.deadline)} aria-describedby={touchedFields.deadline && errors.deadline ? 'deadline-error' : deadlineNotice ? 'deadline-notice' : undefined} />{touchedFields.deadline && errors.deadline && <span id="deadline-error" className="field-error">{errors.deadline}</span>}{!errors.deadline && deadlineNotice && <small id="deadline-notice" className="field-hint" role="status">{deadlineNotice.message}</small>}</div>
              <div className="form-field form-field--wide"><label htmlFor="actionName">Como você chama esta ação? <span>opcional</span></label><input id="actionName" name="actionName" maxLength={100} placeholder="Ex.: Kit de boas-vindas do time 2026" value={briefing.actionName} onChange={(event) => updateBriefing('actionName', event.target.value)} /><small>Um nome ajuda nosso time de especialistas a reconhecer este briefing.</small></div>
              <div className="form-field"><label htmlFor="eventDate">Quando é o evento? <span>opcional</span></label><input id="eventDate" name="eventDate" type="date" min={minimumDeadline} value={briefing.eventDate} onChange={(event) => updateBriefing('eventDate', event.target.value)} onBlur={() => validateBriefingFields(['eventDate'])} aria-invalid={Boolean(briefingErrors.eventDate)} aria-describedby={briefingErrors.eventDate ? 'event-date-error' : eventDateNotice ? 'event-date-help event-date-notice' : 'event-date-help'} />{briefingErrors.eventDate ? <span id="event-date-error" className="field-error">{briefingErrors.eventDate}</span> : <><small id="event-date-help">Se for diferente da data de recebimento.</small>{eventDateNotice && <small id="event-date-notice" className="field-hint" role="status">{eventDateNotice.message}</small>}</>}</div>
              <div className="form-field"><label htmlFor="deadlineFlexibility">Recebimento <span>opcional</span></label><select id="deadlineFlexibility" name="deadlineFlexibility" value={briefing.deadlineFlexibility} onChange={(event) => updateBriefing('deadlineFlexibility', event.target.value as QuoteBriefingForm['deadlineFlexibility'])}><option value="">Ainda vou confirmar</option>{Object.entries(quoteBriefingLabels.deadlineFlexibility).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
              <div className="form-field"><label htmlFor="budgetScope">Investimento considerado <span>opcional</span></label><select id="budgetScope" name="budgetScope" value={briefing.budgetScope} onChange={(event) => updateBriefing('budgetScope', event.target.value as QuoteBriefingForm['budgetScope'])} onBlur={(event) => validateBudgetPair(event.relatedTarget)} aria-invalid={Boolean(briefingErrors.budgetScope)} aria-describedby={briefingErrors.budgetScope ? 'budget-scope-error' : undefined}><option value="">Prefiro conversar sobre isso</option>{Object.entries(quoteBriefingLabels.budgetScope).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>{briefingErrors.budgetScope && <span id="budget-scope-error" className="field-error">{briefingErrors.budgetScope}</span>}</div>
              <div className="form-field"><label htmlFor="budgetRange">Faixa de investimento <span>opcional</span></label><select id="budgetRange" name="budgetRange" value={briefing.budgetRange} onChange={(event) => updateBriefing('budgetRange', event.target.value as QuoteBriefingForm['budgetRange'])} onBlur={(event) => validateBudgetPair(event.relatedTarget)} aria-invalid={Boolean(briefingErrors.budgetRange)} aria-describedby={briefingErrors.budgetRange ? 'budget-range-error' : undefined}><option value="">Prefiro conversar sobre isso</option>{Object.entries(quoteBriefingLabels.budgetRange).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>{briefingErrors.budgetRange && <span id="budget-range-error" className="field-error">{briefingErrors.budgetRange}</span>}</div>
              <div className="form-field"><label htmlFor="responseChannel">Como prefere continuar a conversa? <span>opcional</span></label><select id="responseChannel" name="responseChannel" value={briefing.responseChannel} aria-describedby="response-channel-hint" onChange={(event) => updateBriefing('responseChannel', event.target.value as QuoteBriefingForm['responseChannel'])}><option value="">Selecione um canal</option>{Object.entries(quoteBriefingLabels.responseChannel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><small id="response-channel-hint">{quoteBriefingChannelNotice(briefing)}</small></div>
              <div className="form-field form-field--wide"><label htmlFor="brandAssetStatus">Identidade visual <span>opcional</span></label><select id="brandAssetStatus" name="brandAssetStatus" value={briefing.brandAssetStatus} onChange={(event) => updateBriefing('brandAssetStatus', event.target.value as QuoteBriefingForm['brandAssetStatus'])}><option value="">Conte para a gente em que ponto está</option>{Object.entries(quoteBriefingLabels.brandAssetStatus).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><small>Se estiver conectado à sua conta, você pode anexar logo e referências no espaço privado abaixo.</small></div>
              <div className="form-field form-field--wide"><BriefingAssetUploader value={briefingAssetIds} onChange={setBriefingAssetIds} contactEmail={contact.email} onBusyChange={setAssetBusy} /></div>
              <div className="form-field form-field--wide"><label htmlFor="notes">Qual é a ideia da ação? <span>opcional</span></label><textarea id="notes" name="notes" rows={5} maxLength={800} placeholder="Ex.: onboarding para 300 pessoas, visual mais street, preferência por materiais reciclados, logo em uma cor…" value={contact.notes} onChange={(event) => updateField('notes', event.target.value)} /><small className="char-count">{contact.notes.length}/800</small></div>
            </div>
            <label className={`privacy-check ${errors.privacyAccepted ? 'has-error' : ''}`}><input name="privacyAccepted" type="checkbox" checked={contact.privacyAccepted} onChange={(event) => updateField('privacyAccepted', event.target.checked)} aria-invalid={Boolean(errors.privacyAccepted)} aria-describedby={errors.privacyAccepted ? 'privacy-error' : undefined} /><span><ShieldCheck size={20} /></span><span>Li o <Link to="/privacidade" target="_blank">aviso de privacidade</Link> e autorizo o contato da Promo Brindes sobre esta solicitação. *</span></label>
            {errors.privacyAccepted && <span id="privacy-error" className="field-error privacy-error">{errors.privacyAccepted}</span>}
            <label className="privacy-check privacy-check--optional"><input name="whatsappCopyAccepted" type="checkbox" checked={contact.whatsappCopyAccepted} onChange={(event) => updateField('whatsappCopyAccepted', event.target.checked)} /><span><ShieldCheck size={20} /></span><span>Quero receber a confirmação deste envio também pelo WhatsApp informado, com o número do protocolo. Esta autorização é opcional e vale apenas para o atendimento deste briefing.</span></label>
            {submitError && <div className="submit-error" role="alert"><p>{submitError}</p>{!uncertainSubmission && <p className="submit-error__recovery">Seu rascunho está salvo neste navegador: nada do que você preencheu se perdeu. Tente de novo ou, se o problema continuar, <a href={buildDefaultWhatsAppHref()} target="_blank" rel="noopener noreferrer">fale com a gente pelo WhatsApp</a>.</p>}</div>}
            <span className="sr-only" role="status" aria-live="polite">{sending ? 'Enviando o briefing.' : ''}</span>
            {slowSending && <p className="quote-submit-note">O envio está demorando mais que o normal — não feche a página.</p>}
            <div className="quote-submit"><div><strong>Pronto para ativar a curadoria?</strong><span>Você alinha todos os detalhes com nosso time de especialistas antes de qualquer decisão.</span></div><button className="button button--green button--large" type="submit" disabled={sending || assetBusy} aria-busy={sending}>{sending ? <><span className="submit-spinner" aria-hidden="true" />Enviando o briefing…</> : assetBusy ? 'Aguardando o anexo…' : <><Send size={18} /> Enviar briefing</>}</button></div>
            <p className="quote-submit-note"><a href={whatsappHref} target="_blank" rel="noopener noreferrer" onClick={() => {
                trackFunnelEvent('whatsapp_opened', { placement: 'utility' });
                trackFunnelEvent('contact_whatsapp_prefilled', { origem: 'catalogo' });
              }}>Prefere falar direto? Abrir no WhatsApp com este contexto</a></p>
            </fieldset>
          </form>
        </section>
      </div>
      <div className="container quote-faq-wrap"><ContextualFaq scope="quote" /></div>
      <ClearSelectionConfirm open={confirmClearSelection} itemCount={cart.itemCount} idSuffix="quote-page" onCancel={() => setConfirmClearSelection(false)} onConfirm={() => { cart.clear(); setConfirmClearSelection(false); }} />
    </>
  );
}
