import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, Mail, MessageCircle, Minus, Plus, Printer, Send, ShieldCheck, ShoppingBag, Trash2 } from 'lucide-react';
import { buildDefaultWhatsAppHref } from '../lib/whatsappContact';
import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { ContextualFaq } from '../components/ContextualFaq';
import { BriefingAssetUploader } from '../components/BriefingAssetUploader';
import { ClearSelectionConfirm } from '../components/ClearSelectionConfirm';
import { minimumQuantityNotice } from '../lib/quantityAdjustment';
import { useQuoteCart } from '../context/quoteCart';
import { useCustomerAuth } from '../context/customerAuth';
import { buildQuotePayload, submitQuoteRequest } from '../lib/quoteRequest';
import { draftAgeBand, trackFunnelEvent, type QuoteFormField } from '../lib/analytics';
import { ClientRequestError, clearSubmissionAttempt, getOrCreateSubmissionAttempt } from '../lib/http';
import { contactFieldErrors } from '../lib/serverFieldErrors';
import { replaceBrokenProductImage } from '../lib/images';
import { clearQuoteDraft, EMPTY_QUOTE_CONTACT, loadQuoteDraft, QUOTE_DRAFT_RETENTION_LABEL, saveQuoteDraft } from '../lib/quoteDraft';
import { clearPersonalQuoteStorage } from '../lib/personalDataReset';
import { campaignBriefLabels } from '../lib/campaignBrief';
import {
  CAMPAIGN_AUDIENCES,
  CAMPAIGN_MOMENTS,
  CAMPAIGN_MOODS,
  CAMPAIGN_SCALES,
} from '../lib/campaignPresets';
import { EMPTY_QUOTE_BRIEFING, getQuoteBriefingValidationError, normalizeQuoteBriefing, quoteBriefingChannelNotice, quoteBriefingLabels, shortDeadlineNotice } from '../lib/quoteBriefing';
import { clearQuoteRepeat, loadQuoteRepeat } from '../lib/quoteRepeat';
import type { CampaignBrief, QuoteBriefingForm, QuoteContact } from '../types';
import { quoteDecisionGroupsEnabled } from '../lib/siteFeatureFlags';
import { localDateInputValue } from '../lib/quoteCalendar';
import { attachMyBriefingAssetsToQuote } from '../lib/briefingAssets';
import { confirmationDeliveryLabel, quoteAnalysisPromise, quoteConfirmationTitle, type ConfirmationDeliveryStatus } from '../lib/quoteConfirmation';
import { useInitialSuccessScroll } from '../lib/useInitialSuccessScroll';
import { remainingItemsAfterSubmission, sameQuoteSelection, sameQuoteSelectionContext } from '../lib/quoteSubmission';

/** Atraso da gravação do rascunho depois da última edição (E-085). */
const QUOTE_DRAFT_SAVE_DELAY_MS = 400;

function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function validate(contact: QuoteContact) {
  const errors: Partial<Record<keyof QuoteContact, string>> = {};
  if (contact.name.trim().length < 2) errors.name = 'Precisamos do seu nome para responder pelo nome certo.';
  if (contact.company.trim().length < 2) errors.company = 'Conte o nome da empresa para a proposta sair no nome dela.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) errors.email = 'Confira o e-mail: é por ele que enviamos a proposta e o protocolo.';
  if (contact.phone.replace(/\D/g, '').length < 10) errors.phone = 'Inclua o DDD: é por WhatsApp ou telefone que alinhamos os detalhes.';
  if (contact.deadline && contact.deadline < localDateInputValue()) errors.deadline = 'Escolha uma data de hoje em diante, para o prazo caber na sua campanha.';
  if (!contact.privacyAccepted) errors.privacyAccepted = 'Marque a autorizacao de contato para podermos responder esta solicitacao.';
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

function campaignFieldsCount(brief: CampaignBrief): number {
  return [brief.occasion, brief.moment, brief.audience, brief.scale, brief.mood].filter(Boolean).length;
}

function ConfirmationStatusIcon({ status }: { status: ConfirmationDeliveryStatus }) {
  if (status === 'sent') return <CheckCircle2 size={18} aria-hidden="true" />;
  if (status === 'pending') return <Clock3 size={18} className="sp-confirm__pending" aria-hidden="true" />;
  return <Minus size={18} className="sp-confirm__pending" aria-hidden="true" />;
}

export default function QuotePage() {
  const cart = useQuoteCart();
  const auth = useCustomerAuth();
  const identityKey = `${auth.user?.id || 'anonymous'}:${auth.identityEpoch}`;
  const [params] = useSearchParams();
  const [savedDraft] = useState(loadQuoteDraft);
  const [repeatContext] = useState(() => loadQuoteRepeat(params.get('repetir')));
  const [repeatQuantityChanges] = useState(() => repeatContext?.quantityChanges || []);
  const [contact, setContact] = useState(savedDraft.contact);
  const [briefing, setBriefing] = useState(() => {
    const restored = repeatContext?.briefing ? { ...EMPTY_QUOTE_BRIEFING, ...repeatContext.briefing } : savedDraft.briefing;
    return { ...restored, actionName: restored.actionName || cart.selectionTitle?.trim() || '' };
  });
  const [errors, setErrors] = useState<Partial<Record<keyof QuoteContact, string>>>({});
  const [briefingErrors, setBriefingErrors] = useState<Partial<Record<keyof QuoteBriefingForm, string>>>({});
  // N-147: o campo só mostra erro depois que a pessoa tentou sair dele (ou tentou enviar).
  const [touchedFields, setTouchedFields] = useState<Partial<Record<keyof QuoteContact, boolean>>>({});
  const [sending, setSending] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [uncertainSubmission, setUncertainSubmission] = useState(false);
  const [draftNotice, setDraftNotice] = useState('');
  // Enquanto um arquivo está subindo, o envio fica travado: enviar antes do
  // anexo terminar entregaria o briefing sem o arquivo que o visitante escolheu.
  const [assetBusy, setAssetBusy] = useState(false);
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
  const [briefingAssetIds, setBriefingAssetIds] = useState<string[]>([]);
  const [success, setSuccess] = useState<{ mode: 'endpoint' | 'email'; href?: string; requestId?: string; contactName?: string; itemCount?: number; confirmations?: { email: 'sent' | 'pending' | 'unavailable'; whatsapp: ConfirmationDeliveryStatus }; assets?: { status: 'attached' | 'pending'; count: number } } | null>(null);
  const [website, setWebsite] = useState('');
  const [confirmClearSelection, setConfirmClearSelection] = useState(false);
  const clearSelection = () => { if (cart.itemCount > 0) setConfirmClearSelection(true); };
  const formRef = useRef<HTMLFormElement>(null);
  const availabilityNoticeRef = useRef<HTMLDivElement>(null);
  // Ao responder ou recusar, os quatro botões deixam de existir. Sem mover o
  // foco, o teclado perde a posição e a região de status nasce já preenchida,
  // então o leitor de tela não anuncia nada.
  const feedbackReplyRef = useRef<HTMLParagraphElement>(null);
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
  const successTitleRef = useRef<HTMLHeadingElement>(null);
  const identityInitializedRef = useRef(false);
  const submitAbortControllerRef = useRef<AbortController | null>(null);
  const currentIdentityRef = useRef(identityKey);
  currentIdentityRef.current = identityKey;
  const latestSelectionRef = useRef({ items: cart.items, campaign: cart.campaign, selectionTitle: cart.selectionTitle });
  // A reconciliação depois do 201 ocorre dentro da mesma janela de commit que
  // pode receber uma edição no drawer. Atualizar no render, como fazemos com
  // currentIdentityRef, impede que uma resposta veja o snapshot anterior
  // enquanto aguarda o useEffect passivo da seleção recém-editada.
  latestSelectionRef.current = { items: cart.items, campaign: cart.campaign, selectionTitle: cart.selectionTitle };
  const totalUnits = useMemo(() => cart.items.reduce((sum, item) => sum + item.quantity, 0), [cart.items]);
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
    clearSubmissionAttempt('promo-brindes:quote-attempt');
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
    clearSubmissionAttempt('promo-brindes:quote-attempt');
  };
  const minimumDeadline = localDateInputValue();
  const deadlineNotice = shortDeadlineNotice(contact.deadline);
  const eventDateNotice = shortDeadlineNotice(briefing.eventDate);
  const hasSuccess = Boolean(success);
  // Atualizado no render, como `currentIdentityRef` acima: a limpeza de efeito
  // que dispara o abandono roda depois do último commit e precisa ler o estado
  // daquele commit, não o da montagem.
  abandonSnapshotRef.current = {
    filledFields: countFilledQuoteFields(contact, briefing),
    submitted: hasSuccess,
  };
  // PF-54: a resposta sobre clareza é opcional e só aparece para o envio que
  // acabou de ser confirmado; recusar não altera nada no atendimento.
  const [feedback, setFeedback] = useState<'sim' | 'parcial' | 'nao' | 'recusado' | null>(null);
  const [submittedHasCampaign, setSubmittedHasCampaign] = useState(false);
  useInitialSuccessScroll(hasSuccess, successTitleRef);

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
    setSuccess(null);
    setSending(false);
    submittingRef.current = false;
    requestAttemptRef.current = null;
    clearPersonalQuoteStorage();
    // cart é o valor memoizado do QuoteCartContext e ganha nova referência a
    // cada mudança de estado do carrinho (mesmo padrão já visto em outros
    // efeitos deste projeto); só a troca de titular deve disparar este reset.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [identityKey]);

  // E-085: grava o rascunho 400 ms depois da última tecla, não a cada tecla, e o
  // próprio aviso de rascunho não dispara nova gravação.
  useEffect(() => {
    if (success) {
      clearQuoteDraft();
      return;
    }
    const timeout = window.setTimeout(() => {
      const saved = saveQuoteDraft({ contact, briefing });
      if (saved) {
        // Preserva avisos de descarte; limpa apenas o aviso de falha de salvamento.
        setDraftNotice((current) => (current.startsWith('Não foi possível') ? '' : current));
      } else {
        setDraftNotice('Não foi possível salvar o rascunho nesta aba. Os campos continuam visíveis até você sair da página.');
      }
    }, QUOTE_DRAFT_SAVE_DELAY_MS);
    return () => window.clearTimeout(timeout);
  }, [briefing, contact, success]);

  // O atraso acima não pode perder a última edição: sair da página, recarregar ou
  // trocar de rota grava na hora o que ainda estava esperando.
  const latestDraftRef = useRef({ contact, briefing, success });
  latestDraftRef.current = { contact, briefing, success };
  useEffect(() => {
    const flush = () => {
      const latest = latestDraftRef.current;
      if (!latest.success) saveQuoteDraft({ contact: latest.contact, briefing: latest.briefing });
    };
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

  function updateField<Key extends keyof QuoteContact>(key: Key, value: QuoteContact[Key]) {
    setContact((current) => ({ ...current, [key]: value }));
    lastQuoteFieldRef.current = key;
    requestAttemptRef.current = null;
    clearSubmissionAttempt('promo-brindes:quote-attempt');
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  }

  // N-147: valida uma única chave ao sair do campo, reaproveitando `validate`.
  function validateField<Key extends keyof QuoteContact>(key: Key, nextContact: QuoteContact) {
    if (submittingRef.current) return;
    setTouchedFields((current) => (current[key] ? current : { ...current, [key]: true }));
    const message = validate(nextContact)[key];
    // N-160: o funil não via em qual campo o visitante para. Só o nome do
    // campo sai; nunca o valor digitado nem a mensagem.
    if (message) trackFunnelEvent('quote_validation_failed', { field: key });
    setErrors((current) => (current[key] === message ? current : { ...current, [key]: message }));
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
    clearSubmissionAttempt('promo-brindes:quote-attempt');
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
    clearQuoteDraft();
    // E-079: o campo "Como você chama esta ação" grava no nome da seleção; apagar o
    // rascunho limpa os dois, senão o nome volta sozinho no título e ao recarregar.
    cart.setSelectionTitle(undefined);
    setContact(EMPTY_QUOTE_CONTACT);
    setBriefing(EMPTY_QUOTE_BRIEFING);
    setErrors({});
    setBriefingErrors({});
    setTouchedFields({});
    setDraftNotice('O rascunho foi apagado deste navegador. A sua seleção de produtos foi mantida.');
  }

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
    clearSubmissionAttempt('promo-brindes:quote-attempt');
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
      const attempt = requestAttemptRef.current || getOrCreateSubmissionAttempt('promo-brindes:quote-attempt');
      requestAttemptRef.current = attempt;
      const payload = buildQuotePayload(contact, submittedSelection.items, undefined, attempt.submittedAt, attempt.id, submittedSelection.campaign, normalizeQuoteBriefing(briefing));
      const result = await submitQuoteRequest(payload, controller.signal);
      // Alguns intermediários de rede/testes podem concluir uma resposta que
      // já estava em trânsito quando AbortController recebeu abort(). Não
      // basta depender da rejeição do fetch: uma resposta tardia nunca pode
      // transformar o briefing do próximo titular em confirmação de sucesso.
      if (operationIsStale()) return;
      if (result.mode === 'endpoint') {
        trackFunnelEvent('quote_submitted', { item_count: submittedSelection.items.length, has_deadline: Boolean(contact.deadline) });
        setSubmittedHasCampaign(Boolean(submittedSelection.campaign));
        const shouldAttachAssets = Boolean(result.requestId && briefingAssetIds.length && auth.user);
        const pendingAssets = shouldAttachAssets
          ? { status: 'pending' as const, count: briefingAssetIds.length }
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
        setSuccess({
          mode: 'endpoint',
          requestId: result.requestId,
          contactName: submittedContactName,
          itemCount: submittedItemCount,
          confirmations: result.confirmations,
          assets: pendingAssets,
        });
        requestAttemptRef.current = null;
        clearSubmissionAttempt('promo-brindes:quote-attempt');

        if (result.requestId && briefingAssetIds.length && auth.user) {
          try {
            await auth.claimHistory();
            if (operationIsStale()) return;
            const count = await attachMyBriefingAssetsToQuote(result.requestId, briefingAssetIds);
            if (operationIsStale()) return;
            setSuccess((current) => current?.mode === 'endpoint'
              ? { ...current, assets: { status: 'attached', count } }
              : current);
          } catch {
            if (operationIsStale()) return;
            // O orçamento já foi persistido. Uma falha de vínculo de arquivo não
            // pode transformar sucesso em retry e criar uma tentativa duplicada.
            setSuccess((current) => current?.mode === 'endpoint'
              ? { ...current, assets: { status: 'pending', count: briefingAssetIds.length } }
              : current);
          }
        }
      } else {
        setSuccess({ mode: 'email', href: result.href });
        window.location.href = result.href;
      }
    } catch (error) {
      // A troca de titular já assumiu o estado da UI (efeito de identityEpoch);
      // mostrar um erro genérico agora exibiria uma mensagem sem relação com o
      // formulário recém-resetado, referente a uma submissão de outra pessoa.
      if (operationIsStale()) return;
      const timedOut = error instanceof Error && error.message.includes('Não sabemos se a solicitação chegou');
      const reason = error instanceof ClientRequestError
        ? error.status === 429 ? 'rate_limited' : error.status === 409 ? 'conflict' : error.status && error.status < 500 ? 'validation' : 'network'
        : timedOut ? 'timeout' : 'unknown';
      if (timedOut) setUncertainSubmission(true);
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
      setSubmitError(error instanceof Error ? error.message : 'Não conseguimos enviar sua solicitação.');
    } finally {
      if (submitAbortControllerRef.current === controller) submitAbortControllerRef.current = null;
      submittingRef.current = false;
      if (!operationIsStale()) setSending(false);
    }
  }

  function focusFeedbackReply() {
    // O parágrafo entra no mesmo commit que remove os botões; o foco é movido
    // depois para que o destino já exista no DOM.
    requestAnimationFrame(() => feedbackReplyRef.current?.focus());
  }

  function answerFeedback(answer: 'sim' | 'parcial' | 'nao') {
    setFeedback(answer);
    focusFeedbackReply();
    trackFunnelEvent('feedback_answered', { scope: 'envio', answer, has_campaign: submittedHasCampaign });
  }

  function declineFeedback() {
    setFeedback('recusado');
    focusFeedbackReply();
    trackFunnelEvent('feedback_declined', { scope: 'envio', has_campaign: submittedHasCampaign });
  }

  async function retryAssetAttachment() {    if (!success?.requestId || !briefingAssetIds.length) return;
    const operationIdentity = identityKey;
    const requestId = success.requestId;
    try {
      await auth.claimHistory();
      if (currentIdentityRef.current !== operationIdentity) return;
      const count = await attachMyBriefingAssetsToQuote(requestId, briefingAssetIds);
      if (currentIdentityRef.current !== operationIdentity) return;
      setSuccess((current) => current ? { ...current, assets: { status: 'attached', count } } : current);
    } catch {
      if (currentIdentityRef.current !== operationIdentity) return;
      setSuccess((current) => current ? { ...current, assets: { status: 'pending', count: briefingAssetIds.length } } : current);
    }
  }

  if (success) {
    const endpointSuccess = success.mode === 'endpoint';
    return (
      <div className="success-page container">
        <Seo title={endpointSuccess ? 'Solicitação recebida' : 'Solicitação preparada'} path="/orcamento" noIndex />
        <div className="sp-panel">
          <span className="success-page__icon"><CheckCircle2 size={42} /></span>
          <span className="section-kicker">{endpointSuccess ? 'Solicitação recebida' : 'Briefing em movimento'}</span>
          <h1 ref={successTitleRef} tabIndex={-1}>{endpointSuccess ? quoteConfirmationTitle(success.contactName || '', success.itemCount ?? 0) : 'Seu e-mail está pronto.'}</h1>
          <p>{endpointSuccess ? quoteAnalysisPromise(success.confirmations) : 'Abrimos seu aplicativo de e-mail com a seleção preenchida. Revise a mensagem e toque em enviar para concluir.'}</p>
          {success.requestId && <span className="success-page__protocol">Protocolo: {success.requestId}</span>}

          {endpointSuccess && (
            <section className="sp-next" aria-labelledby="success-next-title">
              <h2 id="success-next-title">O que acontece agora</h2>
              <ol>
                <li><span>1</span><div><strong>Analisamos sua seleção</strong><small>Entendemos referências, quantidades e contexto.</small></div></li>
                <li><span>2</span><div><strong>Confirmamos os detalhes</strong><small>Alinhamos personalização, prazo e possibilidades.</small></div></li>
                <li><span>3</span><div><strong>Construímos sua proposta</strong><small>Você recebe uma recomendação sob medida.</small></div></li>
              </ol>
            </section>
          )}

          {/* Estas linhas espelham apenas o estado devolvido pela API; não
          prometem uma cópia integral do briefing nem antecipam um envio. */}
          {endpointSuccess && success.confirmations && (
            <section className="sp-confirm" aria-labelledby="success-confirmations-title" role="status">
              <h2 id="success-confirmations-title">Confirmações</h2>
              <div><Mail size={19} aria-hidden="true" /><span><strong>E-mail</strong><small>{confirmationDeliveryLabel(success.confirmations.email)}</small></span><ConfirmationStatusIcon status={success.confirmations.email} /></div>
              <div><MessageCircle size={19} aria-hidden="true" /><span><strong>WhatsApp</strong><small>{confirmationDeliveryLabel(success.confirmations.whatsapp)}</small></span><ConfirmationStatusIcon status={success.confirmations.whatsapp} /></div>
            </section>
          )}

          {success.assets && <div className={`sp-asset ${success.assets.status === 'pending' ? 'sp-asset--warning' : ''}`} role={success.assets.status === 'pending' ? 'alert' : 'status'}><strong>{success.assets.status === 'attached' ? 'Arquivos protegidos vinculados' : 'Orçamento recebido; vínculo dos arquivos pendente'}</strong><span>{success.assets.status === 'attached' ? `${success.assets.count} ${success.assets.count === 1 ? 'arquivo acompanha' : 'arquivos acompanham'} este briefing.` : 'Os arquivos continuam privados na sua conta. Tente vinculá-los novamente sem reenviar o orçamento.'}</span>{success.assets.status === 'pending' && <button type="button" className="text-button" onClick={() => void retryAssetAttachment()}>Tentar vincular novamente</button>}</div>}
          <div className="success-page__actions">
            {success.href && <a className="button button--green" href={success.href}><Mail size={18} /> Abrir e-mail novamente</a>}
            {endpointSuccess && <Link className="button button--green" to="/entrar?next=/minha-conta">Acompanhar meus orçamentos</Link>}
            <Link className="button button--outline" to="/catalogo">Voltar ao catálogo</Link>
          </div>
          {endpointSuccess && <p className="success-page__account-note">Entre com o mesmo e-mail informado no briefing para ver esta solicitação no seu histórico.</p>}
          {endpointSuccess && (
            <section className="sp-feedback" aria-labelledby="success-feedback-title">
              {feedback ? (
                <p className="sp-feedback__thanks" role="status" tabIndex={-1} ref={feedbackReplyRef}>
                  {feedback === 'recusado'
                    ? 'Sem problema — nada muda no seu atendimento.'
                    : 'Obrigado. Sua resposta ajuda a melhorar a clareza do próximo briefing.'}
                </p>
              ) : (
                <>
                  <h2 id="success-feedback-title">O envio ficou claro?</h2>
                  <p>Uma resposta rápida e opcional. Recusar não altera o atendimento.</p>
                  <div className="sp-feedback__options">
                    <button type="button" className="button button--outline button--compact" onClick={() => answerFeedback('sim')}>Ficou claro</button>
                    <button type="button" className="button button--outline button--compact" onClick={() => answerFeedback('parcial')}>Ficou mais ou menos</button>
                    <button type="button" className="button button--outline button--compact" onClick={() => answerFeedback('nao')}>Não ficou claro</button>
                    <button type="button" className="text-button" onClick={() => declineFeedback()}>Prefiro não responder</button>
                  </div>
                </>
              )}
            </section>
          )}
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="empty-quote container">
        <Seo title="Solicitar orçamento" path="/orcamento" noIndex />
        <span className="empty-icon"><ShoppingBag size={34} /></span>
        <span className="section-kicker">Minha seleção</span>
        <h1>Sua seleção ainda está em branco.</h1>
        <p>Salve ao menos um produto. Depois você organiza quantidades, contexto e prazo em um único briefing.</p>
        <Link className="button button--green button--large" to="/catalogo">Explorar catálogo <ArrowRight size={18} /></Link>
      </div>
    );
  }

  return (
    <>
      <Seo title="Solicitar orçamento" description="Revise sua seleção de brindes e envie um briefing para receber uma proposta personalizada." path="/orcamento" noIndex />
      <div className="quote-page__header" role="group" aria-label="Resumo do seu orçamento">
        <div className="container">
          <div className="quote-print-identity"><img src="/brand/promo-brindes-logo-v2-800.webp" width="800" height="420" alt="Promo Brindes" /><span>Seleção para cotação · {new Intl.DateTimeFormat('pt-BR').format(new Date(`${localDateInputValue()}T12:00:00`))}</span></div>
          <Link className="back-link" to="/catalogo"><ArrowLeft size={17} /> Continuar escolhendo</Link>
          <span className="section-kicker">Seleção feita. Contexto agora.</span>
          <h1>Transforme sua seleção em briefing.</h1>
          <p>Revise quantidades e compartilhe o essencial. Não há pagamento nem compromisso nesta etapa.</p>
          <button className="quote-print-button" type="button" onClick={() => { trackFunnelEvent('selection_printed', { item_count: cart.items.length }); window.print(); }}><Printer size={17} /> Imprimir / salvar em PDF</button>
          <ol className="quote-steps" aria-label="Etapas da solicitação"><li className="is-complete"><span><CheckCircle2 /></span>Seleção</li><li className="is-current"><span>2</span>Briefing</li><li className="is-pending"><span>3</span>Curadoria</li></ol>
        </div>
      </div>

      <section className="quote-print-summary" aria-label="Resumo da campanha para impressão">
        <strong>{briefing.actionName || cart.selectionTitle || 'Seleção para cotação'}</strong>
        <span>{campaignLabels.length ? campaignLabels.join(' · ') : 'Curadoria personalizada'}</span>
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
                <div className="quote-item__main"><Link to={`/produto/${item.slug}`}>{item.name}</Link><p>Cód. {item.sku}</p>{item.kitGroupId && <span className="quote-item__kit">{item.kitName} · {item.kitQuantity?.toLocaleString('pt-BR')} kits × {item.unitsPerKit} un.</span>}{item.colorName && <span className="quote-item__color"><i style={{ backgroundColor: item.colorHex }} /> {item.colorName}</span>}{item.productUnavailable && <span className="quote-item__unavailable">Produto não publicado. Escolha outra opção no catálogo.</span>}{item.variantUnavailable && !item.productUnavailable && <span className="quote-item__unavailable">Cor não publicada. Escolha uma opção atual.</span>}{quoteDecisionGroupsEnabled && <label className="quote-item__decision"><span>Como considerar</span><select aria-label={`Como considerar ${item.name}`} value={item.decisionGroup || 'primary'} onChange={(event) => cart.setItemDecisionGroup(item.key, event.target.value as 'primary' | 'alternative')}><option value="primary">Referência principal</option><option value="alternative">Alternativa para comparar</option></select></label>}{quoteDecisionGroupsEnabled && <span className="quote-item__print-decision">{item.decisionGroup === 'alternative' ? 'Alternativa para comparar' : 'Referência principal'}</span>}</div>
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
          {repeatQuantityChanges.length > 0 && (
            <aside className="quote-repeat-notice" role="status" aria-label="Quantidades ajustadas ao repetir o orçamento">
              <strong>O catálogo mudou desde o orçamento original.</strong>
              <ul>
                {repeatQuantityChanges.map((change) => (
                  <li key={change.name}>{change.name}: {change.from.toLocaleString('pt-BR')} → {change.to.toLocaleString('pt-BR')} unidades (mínimo atual)</li>
                ))}
              </ul>
              <span>Confira as quantidades antes de enviar; você pode ajustar cada item na seleção.</span>
            </aside>
          )}
          <p className="quote-draft-notice" role="status">{draftNotice || `Seus dados deste formulário ficam salvos por ${QUOTE_DRAFT_RETENTION_LABEL} para evitar perda de trabalho.`} Não use este campo para dados sensíveis.</p>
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
            {!auth.user && <p className="quote-form__account-hint" id="quote-account-hint">Preencher o briefing não exige conta. Criar uma conta (opcional) guarda este orçamento no seu histórico, permite anexar referências com segurança e acompanhar cada etapa. <Link to="/entrar?next=/orcamento">Entrar ou criar conta</Link></p>}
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
              if (!summary.length) return null;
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
              <div className="form-field"><label htmlFor="name">Seu nome *</label><input id="name" name="name" autoComplete="name" maxLength={100} value={contact.name} onChange={(event) => updateField('name', event.target.value)} onBlur={() => validateField('name', contact)} aria-invalid={Boolean(touchedFields.name && errors.name)} aria-describedby={touchedFields.name && errors.name ? 'name-error' : undefined} />{touchedFields.name && errors.name && <span id="name-error" className="field-error">{errors.name}</span>}</div>
              <div className="form-field"><label htmlFor="company">Empresa *</label><input id="company" name="company" autoComplete="organization" maxLength={150} value={contact.company} onChange={(event) => updateField('company', event.target.value)} onBlur={() => validateField('company', contact)} aria-invalid={Boolean(touchedFields.company && errors.company)} aria-describedby={touchedFields.company && errors.company ? 'company-error' : undefined} />{touchedFields.company && errors.company && <span id="company-error" className="field-error">{errors.company}</span>}</div>
              <div className="form-field"><label htmlFor="email">Seu e-mail *</label><input id="email" name="email" type="email" inputMode="email" autoComplete="email" maxLength={160} value={contact.email} onChange={(event) => updateField('email', event.target.value)} onBlur={() => validateField('email', contact)} aria-invalid={Boolean(touchedFields.email && errors.email)} aria-describedby={touchedFields.email && errors.email ? 'email-error' : undefined} />{touchedFields.email && errors.email && <span id="email-error" className="field-error">{errors.email}</span>}</div>
              <div className="form-field"><label htmlFor="phone">Telefone / WhatsApp *</label><input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={16} placeholder="(11) 99999-9999" value={contact.phone} onChange={(event) => updateField('phone', formatPhone(event.target.value))} onBlur={() => validateField('phone', contact)} aria-invalid={Boolean(touchedFields.phone && errors.phone)} aria-describedby={touchedFields.phone && errors.phone ? 'phone-error' : undefined} />{touchedFields.phone && errors.phone && <span id="phone-error" className="field-error">{errors.phone}</span>}</div>
              <div className="form-field"><label htmlFor="city">Cidade / UF <span>opcional</span></label><input id="city" name="city" autoComplete="address-level2" maxLength={100} placeholder="Ex.: São Paulo / SP" value={contact.city} onChange={(event) => updateField('city', event.target.value)} /></div>
              <div className="form-field"><label htmlFor="deadline">Quando você precisa receber? <span>opcional</span></label><input id="deadline" name="deadline" type="date" min={minimumDeadline} value={contact.deadline} onChange={(event) => updateField('deadline', event.target.value)} onBlur={() => validateField('deadline', contact)} aria-invalid={Boolean(touchedFields.deadline && errors.deadline)} aria-describedby={touchedFields.deadline && errors.deadline ? 'deadline-error' : deadlineNotice ? 'deadline-notice' : undefined} />{touchedFields.deadline && errors.deadline && <span id="deadline-error" className="field-error">{errors.deadline}</span>}{!errors.deadline && deadlineNotice && <small id="deadline-notice" className="field-hint" role="status">{deadlineNotice.message}</small>}</div>
              <div className="form-field form-field--wide"><label htmlFor="actionName">Como você chama esta ação? <span>opcional</span></label><input id="actionName" name="actionName" maxLength={100} placeholder="Ex.: Kit de boas-vindas do time 2026" value={briefing.actionName} onChange={(event) => updateBriefing('actionName', event.target.value)} /><small>Um nome ajuda nosso time de especialistas a reconhecer este briefing.</small></div>
              <div className="form-field"><label htmlFor="eventDate">Quando é o evento? <span>opcional</span></label><input id="eventDate" name="eventDate" type="date" min={minimumDeadline} value={briefing.eventDate} onChange={(event) => updateBriefing('eventDate', event.target.value)} aria-invalid={Boolean(briefingErrors.eventDate)} aria-describedby={briefingErrors.eventDate ? 'event-date-error' : eventDateNotice ? 'event-date-help event-date-notice' : 'event-date-help'} />{briefingErrors.eventDate ? <span id="event-date-error" className="field-error">{briefingErrors.eventDate}</span> : <><small id="event-date-help">Se for diferente da data de recebimento.</small>{eventDateNotice && <small id="event-date-notice" className="field-hint" role="status">{eventDateNotice.message}</small>}</>}</div>
              <div className="form-field"><label htmlFor="deadlineFlexibility">Recebimento <span>opcional</span></label><select id="deadlineFlexibility" name="deadlineFlexibility" value={briefing.deadlineFlexibility} onChange={(event) => updateBriefing('deadlineFlexibility', event.target.value as QuoteBriefingForm['deadlineFlexibility'])}><option value="">Ainda vou confirmar</option>{Object.entries(quoteBriefingLabels.deadlineFlexibility).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
              <div className="form-field"><label htmlFor="budgetScope">Investimento considerado <span>opcional</span></label><select id="budgetScope" name="budgetScope" value={briefing.budgetScope} onChange={(event) => updateBriefing('budgetScope', event.target.value as QuoteBriefingForm['budgetScope'])} aria-invalid={Boolean(briefingErrors.budgetScope)} aria-describedby={briefingErrors.budgetScope ? 'budget-scope-error' : undefined}><option value="">Prefiro conversar sobre isso</option>{Object.entries(quoteBriefingLabels.budgetScope).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>{briefingErrors.budgetScope && <span id="budget-scope-error" className="field-error">{briefingErrors.budgetScope}</span>}</div>
              <div className="form-field"><label htmlFor="budgetRange">Faixa de investimento <span>opcional</span></label><select id="budgetRange" name="budgetRange" value={briefing.budgetRange} onChange={(event) => updateBriefing('budgetRange', event.target.value as QuoteBriefingForm['budgetRange'])} aria-invalid={Boolean(briefingErrors.budgetRange)} aria-describedby={briefingErrors.budgetRange ? 'budget-range-error' : undefined}><option value="">Prefiro conversar sobre isso</option>{Object.entries(quoteBriefingLabels.budgetRange).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>{briefingErrors.budgetRange && <span id="budget-range-error" className="field-error">{briefingErrors.budgetRange}</span>}</div>
              <div className="form-field"><label htmlFor="responseChannel">Como prefere continuar a conversa? <span>opcional</span></label><select id="responseChannel" name="responseChannel" value={briefing.responseChannel} aria-describedby="response-channel-hint" onChange={(event) => updateBriefing('responseChannel', event.target.value as QuoteBriefingForm['responseChannel'])}><option value="">Selecione um canal</option>{Object.entries(quoteBriefingLabels.responseChannel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><small id="response-channel-hint">{quoteBriefingChannelNotice(briefing)}</small></div>
              <div className="form-field form-field--wide"><label htmlFor="brandAssetStatus">Identidade visual <span>opcional</span></label><select id="brandAssetStatus" name="brandAssetStatus" value={briefing.brandAssetStatus} onChange={(event) => updateBriefing('brandAssetStatus', event.target.value as QuoteBriefingForm['brandAssetStatus'])}><option value="">Conte para a gente em que ponto está</option>{Object.entries(quoteBriefingLabels.brandAssetStatus).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><small>Se estiver conectado à sua conta, você pode anexar logo e referências no espaço privado abaixo.</small></div>
              <div className="form-field form-field--wide"><BriefingAssetUploader value={briefingAssetIds} onChange={setBriefingAssetIds} contactEmail={contact.email} onBusyChange={setAssetBusy} /></div>
              <div className="form-field form-field--wide"><label htmlFor="notes">Qual é a ideia da ação? <span>opcional</span></label><textarea id="notes" name="notes" rows={5} maxLength={800} placeholder="Ex.: onboarding para 300 pessoas, visual mais street, preferência por materiais reciclados, logo em uma cor…" value={contact.notes} onChange={(event) => updateField('notes', event.target.value)} /><small className="char-count">{contact.notes.length}/800</small></div>
            </div>
            <label className={`privacy-check ${errors.privacyAccepted ? 'has-error' : ''}`}><input name="privacyAccepted" type="checkbox" checked={contact.privacyAccepted} onChange={(event) => updateField('privacyAccepted', event.target.checked)} aria-invalid={Boolean(errors.privacyAccepted)} aria-describedby={errors.privacyAccepted ? 'privacy-error' : undefined} /><span><ShieldCheck size={20} /></span><span>Li o <Link to="/privacidade" target="_blank">aviso de privacidade</Link> e autorizo o contato da Promo Brindes sobre esta solicitação. *</span></label>
            {errors.privacyAccepted && <span id="privacy-error" className="field-error privacy-error">{errors.privacyAccepted}</span>}
            <label className="privacy-check privacy-check--optional"><input name="whatsappCopyAccepted" type="checkbox" checked={contact.whatsappCopyAccepted} onChange={(event) => updateField('whatsappCopyAccepted', event.target.checked)} /><span><ShieldCheck size={20} /></span><span>Quero receber a confirmação deste envio também pelo WhatsApp informado, com o número do protocolo. Esta autorização é opcional e vale apenas para o atendimento deste orçamento.</span></label>
            {submitError && <div className="submit-error" role="alert"><p>{submitError}</p>{!uncertainSubmission && <p className="submit-error__recovery">Se o problema continuar, <a href={buildDefaultWhatsAppHref()} target="_blank" rel="noopener noreferrer">fale com a gente pelo WhatsApp</a> — sua seleção continua salva aqui.</p>}{uncertainSubmission && <p className="submit-error__recovery">Já enviamos um protocolo para esta seleção. <Link to="/entrar?next=/minha-conta">Confira seus pedidos em Minha conta</Link> antes de enviar de novo — se o briefing já estiver lá, não reenvie.</p>}</div>}
            <div className="quote-submit"><div><strong>Pronto para ativar a curadoria?</strong><span>Você alinha todos os detalhes com nosso time de especialistas antes de qualquer decisão.</span></div><button className="button button--green button--large" type="submit" disabled={sending || assetBusy}>{sending ? 'Enviando…' : assetBusy ? 'Aguardando o anexo…' : <><Send size={18} /> Enviar briefing</>}</button></div>
            </fieldset>
          </form>
        </section>
      </div>
      <div className="container quote-faq-wrap"><ContextualFaq scope="quote" /></div>
      <ClearSelectionConfirm open={confirmClearSelection} itemCount={cart.itemCount} idSuffix="quote-page" onCancel={() => setConfirmClearSelection(false)} onConfirm={() => { cart.clear(); setConfirmClearSelection(false); }} />
    </>
  );
}
