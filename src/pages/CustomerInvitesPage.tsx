import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Mail, RefreshCw, ShieldCheck, UserPlus, XCircle } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Seo } from '../components/Seo';
import {
  SITE_INVITE_STATE_LABELS,
  siteInviteErrorMessage,
  type SiteCustomerInvite,
  type SiteCustomerInvitePage,
  type SiteInviteState,
} from '../lib/customerInvitesContract';
import { inviteCustomer, listCustomerInvites, markCustomerInvite } from '../lib/customerInvites';
import { isSiteOperatorError } from '../lib/commercialBackofficeContract';

const PAGE_SIZE = 25;

const STATE_FILTERS: Array<{ value: SiteInviteState | null; label: string }> = [
  { value: null, label: 'Todos' },
  { value: 'pending', label: SITE_INVITE_STATE_LABELS.pending },
  { value: 'sent', label: SITE_INVITE_STATE_LABELS.sent },
  { value: 'accepted', label: SITE_INVITE_STATE_LABELS.accepted },
  { value: 'failed', label: SITE_INVITE_STATE_LABELS.failed },
  { value: 'cancelled', label: SITE_INVITE_STATE_LABELS.cancelled },
];

function dateLabel(value: string | null): string {
  if (!value) return '?';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '?';
  return parsed.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function stateTone(state: SiteInviteState): string {
  if (state === 'accepted') return 'ready';
  if (state === 'failed' || state === 'cancelled') return 'closed';
  if (state === 'sent') return 'progress';
  return 'new';
}

function inviteEmailTemplate(invite: SiteCustomerInvite): string {
  const link = `https://promobrindes.com.br/definir-senha?email=${encodeURIComponent(invite.email)}`;
  return [
    'Assunto: Seu acesso à área do cliente da Promo Brindes',
    '',
    `Olá! Criamos o seu acesso à área do cliente da Promo Brindes para ${invite.email}.`,
    '',
    'Para definir a sua senha, abra o link:',
    link,
    '',
    'Se você não pediu este acesso, responda esta mensagem e avisamos a equipe.',
    'Promo Brindes',
  ].join('\n');
}

const OPERATOR_MESSAGE =
  'Sua conta está autenticada, mas não está na lista de administradores do comercial. Peça a um administrador para incluir seu usuário em commercial_operators.';

function CustomerInvitesList({
  page,
  loading,
  error,
  state,
  search,
  searchDraft,
  onSearchDraft,
  onSubmitSearch,
  onState,
  onPage,
  onRetry,
  onMark,
  busyId,
  notice,
  actionError,
}: {
  page: SiteCustomerInvitePage | null;
  loading: boolean;
  error: string;
  state: SiteInviteState | null;
  search: string;
  searchDraft: string;
  onSearchDraft: (value: string) => void;
  onSubmitSearch: (event: FormEvent<HTMLFormElement>) => void;
  onState: (value: SiteInviteState | null) => void;
  onPage: (offset: number) => void;
  onRetry: () => void;
  onMark: (invite: SiteCustomerInvite, next: 'sent' | 'accepted' | 'cancelled') => void;
  busyId: string | null;
  notice: string;
  actionError: string;
}) {
  const invites = page?.items ?? [];
  const total = page?.total ?? 0;
  const offset = page?.offset ?? 0;
  const hasPrevious = offset > 0;
  const hasNext = offset + PAGE_SIZE < total;

  return (
    <>
      <form className="customer-pagination" onSubmit={onSubmitSearch} role="search">
        <label htmlFor="invites-search">Buscar por e-mail</label>
        <input
          id="invites-search"
          type="search"
          value={searchDraft}
          onChange={(event) => onSearchDraft(event.target.value)}
          maxLength={160}
          placeholder="Ex.: compras@empresa.com.br"
        />
        <button type="submit" className="button button--outline button--compact">Buscar</button>
      </form>

      <div className="customer-data-actions" role="group" aria-label="Filtrar por estado">
        {STATE_FILTERS.map((filter) => (
          <button
            key={filter.label}
            type="button"
            className={`button button--compact ${state === filter.value ? 'button--dark' : 'button--outline'}`}
            aria-pressed={state === filter.value}
            onClick={() => onState(filter.value)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {notice ? <p className="customer-data-note" role="status">{notice}</p> : null}
      {actionError ? <p className="customer-data-error" role="alert">{actionError}</p> : null}

      {error ? (
        <div className="customer-data-error" role="alert">
          <p>{error}</p>
          <button type="button" className="button button--outline button--compact" onClick={onRetry}>
            <RefreshCw aria-hidden="true" size={16} /> Tentar de novo
          </button>
        </div>
      ) : null}

      {loading ? (
        <p className="customer-data-note" role="status">Carregando os pedidos de acesso…</p>
      ) : invites.length === 0 && !error ? (
        <div className="customer-empty">
          <Mail aria-hidden="true" size={22} />
          <h2>Nenhum pedido de acesso {search ? 'para esta busca' : 'neste estado'}.</h2>
          <p>Use o formulário acima para registrar o primeiro convite.</p>
        </div>
      ) : (
        <div className="customer-quote-grid">
          {invites.map((invite) => (
            <article key={invite.id} className="customer-quote-card">
              <div className="customer-quote-card__top">
                <span className={`customer-status customer-status--${stateTone(invite.state)}`}>
                  {SITE_INVITE_STATE_LABELS[invite.state]}
                </span>
                <span>{dateLabel(invite.createdAt)}</span>
              </div>
              <h2>{invite.email}</h2>
              <dl>
                {invite.reason ? <div><dt><Clock aria-hidden="true" size={15} /> Observação</dt><dd>{invite.reason}</dd></div> : null}
                {invite.sentAt ? <div><dt><Mail aria-hidden="true" size={15} /> Enviado</dt><dd>{dateLabel(invite.sentAt)}</dd></div> : null}
                {invite.acceptedAt ? <div><dt><CheckCircle2 aria-hidden="true" size={15} /> Em uso desde</dt><dd>{dateLabel(invite.acceptedAt)}</dd></div> : null}
                {invite.lastError ? <div><dt><XCircle aria-hidden="true" size={15} /> Último erro</dt><dd>{invite.lastError}</dd></div> : null}
              </dl>
              <div className="customer-data-actions" role="group" aria-label={`Ações do convite de ${invite.email}`}>
                {invite.state !== 'sent' && invite.state !== 'accepted' && (
                  <button
                    type="button"
                    className="button button--outline button--compact"
                    disabled={busyId === invite.id}
                    onClick={() => onMark(invite, 'sent')}
                  >
                    Marcar como enviado
                  </button>
                )}
                {invite.state !== 'accepted' && (
                  <button
                    type="button"
                    className="button button--outline button--compact"
                    disabled={busyId === invite.id}
                    onClick={() => onMark(invite, 'accepted')}
                  >
                    Marcar acesso em uso
                  </button>
                )}
                {invite.state !== 'cancelled' && (
                  <button
                    type="button"
                    className="button button--outline button--compact"
                    disabled={busyId === invite.id}
                    onClick={() => onMark(invite, 'cancelled')}
                  >
                    Cancelar pedido
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {total > 0 ? (
        <nav className="customer-pagination" aria-label="Paginação dos pedidos de acesso">
          <button type="button" className="button button--outline button--compact" disabled={!hasPrevious || loading} onClick={() => onPage(Math.max(offset - PAGE_SIZE, 0))}>
            Anterior
          </button>
          <span role="status">
            {offset + 1}?{Math.min(offset + PAGE_SIZE, total)} de {total}
          </span>
          <button type="button" className="button button--outline button--compact" disabled={!hasNext || loading} onClick={() => onPage(offset + PAGE_SIZE)}>
            Próxima
          </button>
        </nav>
      ) : null}
    </>
  );
}

export default function CustomerInvitesPage() {
  const [params, setParams] = useSearchParams();
  const stateParam = params.get('estado');
  const state: SiteInviteState | null = (STATE_FILTERS.find((filter) => filter.value === stateParam)?.value) ?? null;
  const search = params.get('q')?.trim() ?? '';
  const pageIndex = Math.max(Number.parseInt(params.get('pagina') ?? '0', 10) || 0, 0);

  const [searchDraft, setSearchDraft] = useState(search);
  const [page, setPage] = useState<SiteCustomerInvitePage | null>(null);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [operatorBlocked, setOperatorBlocked] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  const [email, setEmail] = useState('');
  const [reason, setReason] = useState('');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');
  const [created, setCreated] = useState<SiteCustomerInvite | null>(null);
  const [copyNotice, setCopyNotice] = useState('');

  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    setSearchDraft(search);
  }, [search]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setListError('');
    listCustomerInvites({ state, search: search || null, limit: PAGE_SIZE, offset: pageIndex * PAGE_SIZE })
      .then((result) => {
        if (!active) return;
        setPage(result);
        setOperatorBlocked(false);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        if (isSiteOperatorError(cause)) setOperatorBlocked(true);
        setListError(siteInviteErrorMessage(cause));
        setPage(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [state, search, pageIndex, retryKey]);

  const patchParams = useCallback((patch: Record<string, string | null>) => {
    setParams((current) => {
      const next = new URLSearchParams(current);
      for (const [key, value] of Object.entries(patch)) {
        if (value === null || value === '') next.delete(key);
        else next.set(key, value);
      }
      return next;
    }, { replace: true });
  }, [setParams]);

  const handleCreate = useCallback(async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError('');
    setCreated(null);
    setCopyNotice('');
    setCreating(true);
    try {
      const invite = await inviteCustomer(email, reason);
      setCreated(invite);
      setEmail('');
      setReason('');
      setRetryKey((key) => key + 1);
    } catch (cause) {
      if (isSiteOperatorError(cause)) setOperatorBlocked(true);
      setFormError(siteInviteErrorMessage(cause));
    } finally {
      setCreating(false);
    }
  }, [email, reason]);

  const handleMark = useCallback(async (invite: SiteCustomerInvite, next: 'sent' | 'accepted' | 'cancelled') => {
    setBusyId(invite.id);
    setNotice('');
    setActionError('');
    try {
      await markCustomerInvite(invite.id, next);
      setNotice(`${invite.email}: ${SITE_INVITE_STATE_LABELS[next].toLowerCase()}.`);
      setRetryKey((key) => key + 1);
    } catch (cause) {
      if (isSiteOperatorError(cause)) setOperatorBlocked(true);
      setActionError(siteInviteErrorMessage(cause));
    } finally {
      setBusyId(null);
    }
  }, []);

  const handleCopy = useCallback(async () => {
    if (!created) return;
    const text = inviteEmailTemplate(created);
    setCopyNotice('');
    try {
      await navigator.clipboard.writeText(text);
      setCopyNotice('Texto do e-mail copiado. Cole no seu e-mail e envie ao cliente.');
    } catch {
      setCopyNotice('Não foi possível copiar automaticamente. Selecione o texto abaixo e copie.');
    }
  }, [created]);

  const createdLink = useMemo(
    () => (created ? `https://promobrindes.com.br/definir-senha?email=${encodeURIComponent(created.email)}` : ''),
    [created],
  );

  if (operatorBlocked) {
    return (
      <div className="customer-state container">
        <Seo title="Convites de acesso" path="/admin/convites" noIndex />
        <span>ADMINISTRAÇÃO DO SITE</span>
        <h1>Acesso restrito.</h1>
        <p>{OPERATOR_MESSAGE}</p>
        <Link to="/" className="button button--outline button--compact">Voltar ao site</Link>
      </div>
    );
  }

  return (
    <section className="container customer-dashboard">
      <Seo title="Convites de acesso" path="/admin/convites" noIndex />
      <div className="customer-dashboard-hero">
        <span>ADMINISTRAÇÃO DO SITE</span>
        <h1>Convites de acesso do cliente</h1>
        <p>
          O cadastro livre está fechado: é por aqui que o acesso do cliente nasce. Registre o e-mail, envie o
          texto pronto e marque o enviado para acompanhar.
          {page?.operator ? ` Administrador: ${page.operator}.` : ''}
        </p>
        <div className="customer-data-actions">
          <Link to="/admin/orcamentos" className="button button--outline button--compact">
            <ArrowLeft aria-hidden="true" size={16} /> Fila de orçamentos
          </Link>
          <Link to="/admin/contatos" className="button button--outline button--compact">
            Contatos <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
      </div>

      <form className="customer-pagination" onSubmit={(event) => { void handleCreate(event); }}>
        <label htmlFor="invite-email">E-mail do cliente que vai receber o acesso</label>
        <input
          id="invite-email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          maxLength={160}
          placeholder="compras@empresa.com.br"
        />
        <label htmlFor="invite-reason">Observação (opcional)</label>
        <input
          id="invite-reason"
          type="text"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={200}
          placeholder="Ex.: pediu acesso pelo telefone"
        />
        <button type="submit" className="button button--dark button--compact" disabled={creating || !email.trim()}>
          <UserPlus aria-hidden="true" size={16} /> {creating ? 'Registrando…' : 'Registrar convite'}
        </button>
        {formError ? <p className="customer-data-error" role="alert">{formError}</p> : null}
      </form>

      {created ? (
        <article className="customer-data-card">
          <h2><ShieldCheck aria-hidden="true" size={20} /> Convite registrado para {created.email}</h2>
          <p>Link para o cliente definir a senha:</p>
          <p><code>{createdLink}</code></p>
          <div className="customer-data-actions">
            <button type="button" className="button button--outline button--compact" onClick={() => { void handleCopy(); }}>
              Copiar texto do e-mail
            </button>
            <a className="button button--outline button--compact" href={`mailto:${created.email}?subject=${encodeURIComponent('Seu acesso à área do cliente da Promo Brindes')}&body=${encodeURIComponent(inviteEmailTemplate(created).split('\n').slice(2).join('\n'))}`}>
              Abrir no meu e-mail
            </a>
            <button type="button" className="button button--dark button--compact" onClick={() => { void handleMark(created, 'sent'); }}>
              Marcar como enviado
            </button>
          </div>
          {copyNotice ? <p className="customer-data-note" role="status">{copyNotice}</p> : null}
        </article>
      ) : null}

      <CustomerInvitesList
        page={page}
        loading={loading}
        error={listError}
        state={state}
        search={search}
        searchDraft={searchDraft}
        onSearchDraft={setSearchDraft}
        onSubmitSearch={(event) => {
          event.preventDefault();
          patchParams({ q: searchDraft.trim() || null, pagina: null });
        }}
        onState={(value) => patchParams({ estado: value, pagina: null })}
        onPage={(offset) => patchParams({ pagina: offset > 0 ? String(Math.floor(offset / PAGE_SIZE)) : null })}
        onRetry={() => setRetryKey((key) => key + 1)}
        onMark={(invite, next) => { void handleMark(invite, next); }}
        busyId={busyId}
        notice={notice}
        actionError={actionError}
      />
    </section>
  );
}