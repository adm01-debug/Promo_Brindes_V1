import { emailIsValid, formatPhone, phoneIsValid } from '../../shared/contactRules';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { buildDefaultWhatsAppHref } from '../lib/whatsappContact';
import { STORAGE_KEYS } from '../lib/storageKeys';
import { type FormEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { afterPointerRelease } from '../lib/afterPointerRelease';
import { trackFunnelEvent } from '../lib/analytics';
import { CONTACT_DRAFT_RETENTION_LABEL, clearContactDraft, EMPTY_CONTACT_LEAD, loadContactDraft, saveContactDraft } from '../lib/contactDraft';
import { buildContactPayload, submitContactRequest } from '../lib/contactRequest';
import { ClientRequestError, clearSubmissionAttempt, getOrCreateSubmissionAttempt } from '../lib/http';
import { contactFieldErrors } from '../lib/serverFieldErrors';
import { visitorErrorMessage } from '../lib/visitorErrors';
import { useUnsavedExitGuard } from '../lib/useUnsavedExitGuard';
import type { ContactLead, QuoteResponseChannel } from '../types';

const initialLead: ContactLead = EMPTY_CONTACT_LEAD;

const channelOptions: Array<{ value: QuoteResponseChannel; label: string }> = [
  { value: 'email', label: 'Por e-mail' },
  { value: 'telefone', label: 'Por telefone' },
  { value: 'whatsapp', label: 'Por WhatsApp' },
];


function validate(lead: ContactLead) {
  const errors: Partial<Record<keyof ContactLead, string>> = {};
  if (lead.name.trim().length < 2) errors.name = 'Conte para a gente como chamar você.';
  if (!emailIsValid(lead.email)) errors.email = 'Informe um e-mail válido.';
  if (lead.phone && !phoneIsValid(lead.phone)) errors.phone = 'Inclua o DDD ou deixe o telefone em branco.';
  else if (!lead.phone && (lead.responseChannel === 'telefone' || lead.responseChannel === 'whatsapp')) {
    errors.phone = `Informe um telefone com DDD para conversarmos ${lead.responseChannel === 'whatsapp' ? 'pelo WhatsApp' : 'por telefone'}, ou escolha outro canal.`;
  }
  if (!lead.privacyAccepted) errors.privacyAccepted = 'Autorize o contato para continuar.';
  return errors;
}

export function ConversationForm() {
  const [lead, setLead] = useState(initialLead);
  const [errors, setErrors] = useState<Partial<Record<keyof ContactLead, string>>>({});
  const [website, setWebsite] = useState('');
  const [sending, setSending] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [success, setSuccess] = useState('');
  // N-048: quem fecha a aba no meio do formulário volta e encontra o rascunho,
  // com o aviso de que ele foi recuperado e o mesmo prazo mostrado abaixo.
  const [discardedLead, setDiscardedLead] = useState<typeof lead | null>(null);
  const [draftNotice, setDraftNotice] = useState('');
  // N-047: sair com o formulário preenchido e não enviado pede confirmação.
  const dirty = !success && Object.entries(lead).some(([key, value]) => (key === 'privacyAccepted' ? value === true : String(value ?? '').trim().length > 0));
  useUnsavedExitGuard(dirty);
  const formRef = useRef<HTMLFormElement>(null);
  const leadRef = useRef(lead);
  useLayoutEffect(() => { leadRef.current = lead; }, [lead]);
  const submittingRef = useRef(false);
  const requestAttemptRef = useRef<{ id: string; submittedAt: string } | null>(null);

  useEffect(() => {
    // Recupera somente o que o visitante estava digitando; a autorização de
    // contato e a preferência de canal são pedidas de novo a cada visita.
    const stored = loadContactDraft();
    if (!stored.name && !stored.email && !stored.phone && !stored.message) return;
    setLead({ ...EMPTY_CONTACT_LEAD, name: stored.name, email: stored.email, phone: stored.phone, message: stored.message });
    setDraftNotice('Recuperamos o que você estava escrevendo antes de sair. Revise e envie quando quiser.');
  }, []);

  useEffect(() => {
    if (success) {
      clearContactDraft();
      return;
    }
    const saved = saveContactDraft(lead);
    if (saved) {
      setDraftNotice((current) => (current.startsWith('Não foi possível') ? '' : current));
    } else {
      setDraftNotice('Não foi possível salvar o rascunho nesta aba. Os campos continuam visíveis até você sair da página.');
    }
  }, [lead, success]);

  // N-143: o formulário de contato também tem dado digitado; apagar o rascunho
  // guarda a cópia até a próxima ação para o "Desfazer" devolver.
  function discardDraft() {
    setDiscardedLead(lead);
    clearContactDraft();
    setLead(initialLead);
    setErrors({});
    setDraftNotice('O rascunho foi apagado deste navegador.');
  }

  function undoDiscardDraft() {
    if (!discardedLead) return;
    setLead(discardedLead);
    setDiscardedLead(null);
    setDraftNotice('Rascunho recuperado.');
  }

  function updateField<Key extends keyof ContactLead>(key: Key, value: ContactLead[Key]) {
    setLead((current) => ({ ...current, [key]: value }));
    requestAttemptRef.current = null;
    clearSubmissionAttempt(STORAGE_KEYS.contactAttempt.name);
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
    // Z-105: o canal decide se o telefone é obrigatório e o texto do aviso.
    if (key === 'responseChannel' && errors.phone) {
      const { phone } = validate({ ...lead, responseChannel: value as ContactLead['responseChannel'] });
      setErrors((current) => ({ ...current, phone }));
    }
  }

  // Z-105: ao sair do campo vale a mesma regra do envio. Só acrescenta o erro:
  // quem limpa é a edição, então a recusa do servidor não some num Tab.
  function validateField(key: 'name' | 'email' | 'phone') {
    if (submittingRef.current) return;
    // Avalia só na hora de mostrar: entre o blur e o fim do clique o canal pode ter mudado.
    afterPointerRelease(() => {
      const message = validate(leadRef.current)[key];
      if (message) setErrors((current) => ({ ...current, [key]: message }));
    });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (website || submittingRef.current) return;
    const nextErrors = validate(lead);
    setErrors(nextErrors);
    const firstError = Object.keys(nextErrors)[0] as keyof ContactLead | undefined;
    if (firstError) {
      formRef.current?.querySelector<HTMLElement>(`[name="${firstError}"]`)?.focus();
      return;
    }

    submittingRef.current = true;
    setSending(true);
    setSubmitError('');
    setSuccess('');
    try {
      const attempt = requestAttemptRef.current || getOrCreateSubmissionAttempt(STORAGE_KEYS.contactAttempt.name);
      requestAttemptRef.current = attempt;
      const result = await submitContactRequest(buildContactPayload(lead, undefined, attempt.submittedAt, attempt.id));
      if (result.mode === 'email') {
        // Sem endpoint o envio vira um rascunho no cliente de e-mail do visitante:
        // fechar o rascunho não gera mensagem nenhuma, então contar como contato
        // enviado inflaria o funil. O evento próprio separa "abriu o rascunho".
        trackFunnelEvent('contact_draft_opened', { has_message: lead.message.trim().length > 0 });
        setSuccess('Seu e-mail foi preparado. Revise a mensagem e envie para concluir.');
        window.location.href = result.href;
      } else {
        trackFunnelEvent('contact_submitted', { channel: 'form', has_message: lead.message.trim().length > 0 });
        requestAttemptRef.current = null;
        clearSubmissionAttempt(STORAGE_KEYS.contactAttempt.name);
        setSuccess(result.requestId ? `Mensagem recebida. Protocolo ${result.requestId}.` : 'Mensagem recebida. Nosso time de especialistas vai falar com você.');
        setLead(initialLead);
      }
    } catch (error) {
      const status = error instanceof ClientRequestError ? error.status : undefined;
      const code = error instanceof ClientRequestError ? error.code : undefined;
      if (code === 'idempotency_conflict') {
        // D29: a chave sobrevive ao recarregar a página; sem apagá-la, o
        // próximo envio voltaria a colidir com esta mesma tentativa.
        requestAttemptRef.current = null;
        clearSubmissionAttempt(STORAGE_KEYS.contactAttempt.name);
      }
      const translated = visitorErrorMessage({ status, code, context: 'contact' });
      setSubmitError(translated ?? (error instanceof Error ? error.message : 'Não conseguimos enviar agora.'));
      if (error instanceof ClientRequestError && error.fields.length) {
        // E-035: o campo recusado pelo servidor é marcado no próprio formulário.
        const serverErrors = contactFieldErrors(error.fields, ['name', 'email', 'phone'] as const);
        const firstServerField = Object.keys(serverErrors)[0];
        if (firstServerField) {
          setErrors((current) => ({ ...current, ...serverErrors }));
          requestAnimationFrame(() => document.getElementById(`conversation-${firstServerField}`)?.focus());
        }
      }
    } finally {
      submittingRef.current = false;
      setSending(false);
    }
  }

  return (
    <section id="conversa" className="conversation-section" aria-labelledby="conversation-title">
      <div className="container conversation-section__inner">
        <span className="conversation-section__kicker">Seu próximo case pode começar aqui</span>
        <h2 id="conversation-title">Quer impressionar seu público? <em>Vamos conversar.</em></h2>
        <p className="conversation-section__lead">Traga a intenção da campanha. A gente ajuda a transformar contexto, prazo e verba em uma curadoria com personalidade.</p>

        <form ref={formRef} className="conversation-form" onSubmit={(event) => void submit(event)} noValidate aria-busy={sending}>
          <p className="conversation-form__draft" role="status" aria-live="polite">{draftNotice || `O que você escrever fica salvo por ${CONTACT_DRAFT_RETENTION_LABEL} para evitar perda de trabalho. Não use este campo para dados sensíveis.`}</p>
          <fieldset className="submission-lock" disabled={sending}>
          <div className="honeypot" aria-hidden="true"><label>Website<input value={website} onChange={(event) => setWebsite(event.target.value)} autoComplete="off" tabIndex={-1} /></label></div>
          <div className="conversation-form__fields">
            <div className="conversation-field">
              <label htmlFor="conversation-name">Seu nome *</label>
              <input id="conversation-name" name="name" autoComplete="name" maxLength={100} value={lead.name} onChange={(event) => updateField('name', event.target.value)} onBlur={() => validateField('name')} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'conversation-name-error' : undefined} />
              {errors.name && <span id="conversation-name-error" className="conversation-field__error">{errors.name}</span>}
            </div>
            <div className="conversation-field">
              <label htmlFor="conversation-email">E-mail *</label>
              <input id="conversation-email" name="email" type="email" inputMode="email" autoComplete="email" maxLength={160} value={lead.email} onChange={(event) => updateField('email', event.target.value)} onBlur={() => validateField('email')} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'conversation-email-error' : undefined} />
              {errors.email && <span id="conversation-email-error" className="conversation-field__error">{errors.email}</span>}
            </div>
            <div className="conversation-field">
              <label htmlFor="conversation-phone">Telefone / WhatsApp <span>opcional</span></label>
              <input id="conversation-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={16} value={lead.phone} onChange={(event) => updateField('phone', formatPhone(event.target.value))} onBlur={() => validateField('phone')} aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'conversation-phone-error' : undefined} />
              {errors.phone && <span id="conversation-phone-error" className="conversation-field__error">{errors.phone}</span>}
            </div>
            <div className="conversation-field">
              <label htmlFor="conversation-channel">Como prefere conversar? <span>opcional</span></label>
              <select id="conversation-channel" name="responseChannel" value={lead.responseChannel} onChange={(event) => updateField('responseChannel', event.target.value as ContactLead['responseChannel'])}>
                <option value="">Selecione um canal</option>
                {channelOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
              <small>Esta escolha orienta o retorno; ela não envia mensagens automáticas.</small>
            </div>
            <div className="conversation-field conversation-field--wide">
              <label htmlFor="conversation-message">O que você quer fazer acontecer? <span>opcional</span></label>
              <textarea id="conversation-message" name="message" rows={4} maxLength={800} placeholder="Ex.: precisamos de um kit para o evento de fim de ano, para cerca de 200 pessoas…" value={lead.message} onChange={(event) => updateField('message', event.target.value)} />
              <small>{lead.message.length}/800</small>
            </div>
          </div>

          <label className={`conversation-consent ${errors.privacyAccepted ? 'has-error' : ''}`}>
            <input name="privacyAccepted" type="checkbox" checked={lead.privacyAccepted} onChange={(event) => updateField('privacyAccepted', event.target.checked)} aria-invalid={Boolean(errors.privacyAccepted)} aria-describedby={errors.privacyAccepted ? 'conversation-privacy-error' : undefined} />
            <span>Li o <Link to="/privacidade" target="_blank" rel="noreferrer">aviso de privacidade</Link> e autorizo o contato da Promo Brindes. *</span>
          </label>
          {errors.privacyAccepted && <span id="conversation-privacy-error" className="conversation-field__error conversation-consent__error">{errors.privacyAccepted}</span>}
          {submitError && <div className="conversation-form__message is-error" role="alert"><span>{submitError}</span><span className="conversation-form__recovery">O que você escreveu continua salvo neste navegador. Tente de novo quando quiser.</span>{!/whatsapp|telefone/i.test(submitError) && <> <a href={buildDefaultWhatsAppHref()} target="_blank" rel="noopener noreferrer">Se preferir, fale com a gente pelo WhatsApp</a>.</>}</div>}
          {success && <div className="conversation-form__message" role="status"><CheckCircle2 size={18} /> {success}</div>}
          <button type="button" className="text-button conversation-form__discard" disabled={sending} onClick={discardDraft}>Apagar rascunho</button>
          {discardedLead && (
            <button type="button" className="text-button conversation-form__undo" onClick={undoDiscardDraft}>Desfazer</button>
          )}
          <span className="sr-only" role="status" aria-live="polite">{sending ? 'Enviando sua mensagem.' : ''}</span>
          <button className="conversation-form__submit" type="submit" aria-busy={sending}>
            {sending ? <><span className="submit-spinner" aria-hidden="true" />Enviando…</> : <>Falar com a Promo <ArrowRight size={17} /></>}
          </button>
          </fieldset>
        </form>
        <p className="conversation-section__footnote">Coisas incríveis acontecem quando as pessoas certas se encontram.</p>
      </div>
    </section>
  );
}
