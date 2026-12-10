/**
 * Fila de pedidos de contato (CRIT-2-4).
 *
 * A maquina de estados de `contact_requests` existia no banco desde 20260916100000
 * e as RPCs `list_site_contact_requests`/`update_site_contact_status` desde
 * 20261201120719, mas nenhuma tela as consumia: todo pedido ficava em `new`.
 * Aqui a fila ganha produtor de transicao, com a mesma estrutura de /admin/orcamentos.
 *
 * Quais transicoes valem continua sendo decisao do banco
 * (site_private.status_transitions); a tela so oferece a mudanca e trata a recusa.
 */
import { ArrowRight, Clock, Globe, Mail, MessageSquare, Phone, RefreshCw, Search, UserRound } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CustomerRoute } from '../components/CustomerRoute';
import { Seo } from '../components/Seo';
import { isSiteOperatorError } from '../lib/commercialBackofficeContract';
import { listContactRequests, updateContactStatus } from '../lib/commercialBackoffice';
import {
  SITE_CONTACT_CHANNELS,
  SITE_CONTACT_STATUSES,
  SITE_CONTACT_STATUS_LABELS,
  isSiteContactConflict,
  siteContactErrorMessage,
  type SiteContactListPage,
  type SiteContactStatus,
} from '../lib/contactBackofficeContract';

const PAGE_SIZE = 25;

const CHANNEL_LABELS: Record<(typeof SITE_CONTACT_CHANNELS)[number], string> = {
  email: 'E-mail',
  telefone: 'Telefone',
  whatsapp: 'WhatsApp',
};

function dateLabel(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(parsed);
}

/** Mesmos tons dos orcamentos: `triaged` e `in_progress` sao "em andamento". */
function statusTone(status: SiteContactStatus): 'new' | 'progress' | 'closed' {
  if (status === 'new') return 'new';
  if (status === 'triaged' || status === 'in_progress') return 'progress';
  return 'closed';
}

function validStatus(value: string | null): SiteContactStatus | null {
  return value && (SITE_CONTACT_STATUSES as readonly string[]).includes(value) ? (value as SiteContactStatus) : null;
}

function ContactList({
  page,
  loading,
  error,
  status,
  search,
  searchDraft,
  onSearchDraft,
  onSubmitSearch,
  onStatus,
  onPage,
  onRetry,
}: {
  page: SiteContactListPage | null;
  loading: boolean;
  error: string;
  status: SiteContactStatus | null;
  search: string;
  searchDraft: string;
  onSearchDraft: (value: string) => void;
  onSubmitSearch: (event: FormEvent<HTMLFormElement>) => void;
  onStatus: (value: SiteContactStatus | null) => void;
  onPage: (offset: number) => void;
  onRetry: () => void;
}) {
  const rows = page?.rows ?? [];
  const total = page?.total ?? 0;
  const offset = page?.offset ?? 0;
  const hasPrevious = offset > 0;
  const hasNext = offset + PAGE_SIZE < total;

  return (
    <>
      <form className="customer-pagination" onSubmit={onSubmitSearch} role="search">
        <label htmlFor="contact-backoffice-search">Buscar por nome, e-mail ou telefone</label>
        <input
          id="contact-backoffice-search"
          type="search"
          value={searchDraft}
          onChange={(event) => onSearchDraft(event.target.value)}
          maxLength={80}
          placeholder="Ex.: Ana ou ana@empresa.com"
        />
        <button type="submit" className="button button--outline button--compact"><Search aria-hidden="true" size={16} /> Buscar</button>
      </form>

      <div className="customer-data-actions" role="group" aria-label="Filtrar contatos por estágio">
        <button
          type="button"
          className={`button button--compact ${status === null ? 'button--dark' : 'button--outline'}`}
          aria-pressed={status === null}
          onClick={() => onStatus(null)}
        >
          Todos
        </button>
        {SITE_CONTACT_STATUSES.map((value) => (
          <button
            key={value}
            type="button"
            className={`button button--compact ${status === value ? 'button--dark' : 'button--outline'}`}
            aria-pressed={status === value}
            onClick={() => onStatus(value)}
          >
            {SITE_CONTACT_STATUS_LABELS[value]}
          </button>
        ))}
      </div>

      {error ? (
        <div className="customer-data-error" role="alert">
          <p>{error}</p>
          <button type="button" className="button button--outline button--compact" onClick={onRetry}>
            <RefreshCw aria-hidden="true" size={16} /> Tentar de novo
          </button>
        </div>
      ) : null}

      {loading ? (
        <p className="customer-data-note" role="status">Carregando os contatos…</p>
      ) : rows.length === 0 && !error ? (
        <div className="customer-empty">
          <Mail aria-hidden="true" size={22} />
          <h2>Nenhum contato {search ? 'para esta busca' : 'neste estágio'}.</h2>
          <p>A fila é alimentada pelo formulário de contato do site.</p>
        </div>
      ) : (
        <div className="customer-quote-grid">
          {rows.map((row) => (
            <article key={row.id} className="customer-quote-card">
              <div className="customer-quote-card__top">
                <span className={`customer-status customer-status--${statusTone(row.status)}`}>
                  {SITE_CONTACT_STATUS_LABELS[row.status]}
                </span>
                <span>{dateLabel(row.createdAt)}</span>
              </div>
              <h2>{row.contactName || 'Sem nome'}</h2>
              <dl>
                <div><dt><Mail aria-hidden="true" size={15} /> E-mail</dt><dd><a href={`mailto:${row.email}`}>{row.email}</a></dd></div>
                {row.phone ? <div><dt><Phone aria-hidden="true" size={15} /> Telefone</dt><dd>{row.phone}</dd></div> : null}
                {row.preferredChannel ? <div><dt><MessageSquare aria-hidden="true" size={15} /> Prefere</dt><dd>{CHANNEL_LABELS[row.preferredChannel]}</dd></div> : null}
                {row.pageUrl ? <div><dt><Globe aria-hidden="true" size={15} /> Pagina</dt><dd>{row.pageUrl}</dd></div> : null}
                <div><dt><Clock aria-hidden="true" size={15} /> Recebido</dt><dd>{dateLabel(row.createdAt)}</dd></div>
              </dl>
              {row.message ? <p className="customer-adjustment">{row.message}</p> : null}
            </article>
          ))}
        </div>
      )}

      {total > 0 ? (
        <nav className="customer-pagination" aria-label="Paginação dos contatos">
          <button type="button" className="button button--outline button--compact" disabled={!hasPrevious || loading} onClick={() => onPage(Math.max(offset - PAGE_SIZE, 0))}>
            Anterior
          </button>
          <span role="status">{offset + 1}–{Math.min(offset + PAGE_SIZE, total)} de {total}</span>
          <button type="button" className="button button--outline button--compact" disabled={!hasNext || loading} onClick={() => onPage(offset + PAGE_SIZE)}>
            Proxima
          </button>
        </nav>
      ) : null}
    </>
  );
}

function ContactStatusPanel({
  page,
  busy,
  notice,
  actionError,
  onChange,
}: {
  page: SiteContactListPage | null;
  busy: boolean;
  notice: string;
  actionError: string;
  onChange: (requestId: string, value: SiteContactStatus) => void;
}) {
  const rows = page?.rows ?? [];
  return (
    <section className="customer-detail-section" aria-labelledby="contact-backoffice-status">
      <h2 id="contact-backoffice-status">Mudar o estágio de um contato</h2>
      <p className="customer-data-note">
        Só aparecem os contatos da página atual. O banco recusa mudanças que a máquina de estados não permite
        (por exemplo, voltar de encerrado para novo).
      </p>
      {notice ? <p className="customer-data-note" role="status">{notice}</p> : null}
      {actionError ? <p className="customer-data-error" role="alert">{actionError}</p> : null}
      {rows.length === 0 ? (
        <p className="customer-data-note">Ajuste o filtro para ter contatos nesta página.</p>
      ) : (
        <ul className="customer-proposals">
          {rows.map((row) => {
            const who = row.contactName || row.email;
            return (
              <li key={row.id}>
                <UserRound aria-hidden="true" size={15} /> <strong>{who}</strong> · {SITE_CONTACT_STATUS_LABELS[row.status]}
                <div className="customer-data-actions" role="group" aria-label={`Mudar estágio de ${who}`}>
                  {SITE_CONTACT_STATUSES.filter((value) => value !== row.status).map((value) => (
                    <button
                      key={value}
                      type="button"
                      className="button button--outline button--compact"
                      disabled={busy}
                      onClick={() => onChange(row.id, value)}
                    >
                      {SITE_CONTACT_STATUS_LABELS[value]}
                    </button>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function ContactBackofficeContent() {
  const [params, setParams] = useSearchParams();
  const status = validStatus(params.get('status'));
  const search = (params.get('q') || '').slice(0, 80);
  const offset = Math.max(Number(params.get('pagina')) || 0, 0);

  const [searchDraft, setSearchDraft] = useState(search);
  const [page, setPage] = useState<SiteContactListPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [operatorError, setOperatorError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => setSearchDraft(search), [search]);

  const patchParams = useCallback((changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === '') next.delete(key); else next.set(key, value);
    }
    setParams(next, { replace: true });
  }, [params, setParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setListError('');
    listContactRequests({ status, search, limit: PAGE_SIZE, offset })
      .then((result) => {
        if (!active) return;
        // Pagina alem do total (o filtro encolheu) volta para a ultima pagina valida.
        if (offset > 0 && offset >= result.total) {
          const lastOffset = result.total > 0 ? Math.floor((result.total - 1) / PAGE_SIZE) * PAGE_SIZE : 0;
          patchParams({ pagina: lastOffset > 0 ? String(lastOffset) : null });
          return;
        }
        setPage(result);
      })
      .catch((cause) => {
        if (!active) return;
        if (isSiteOperatorError(cause)) setOperatorError(true);
        else setListError(siteContactErrorMessage(cause));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [status, search, offset, retryKey, patchParams]);

  const handleChange = useCallback(async (requestId: string, value: SiteContactStatus) => {
    setBusy(true);
    setNotice('');
    setActionError('');
    try {
      const change = await updateContactStatus(requestId, value);
      setNotice(`Contato passou de ${SITE_CONTACT_STATUS_LABELS[change.previousStatus].toLowerCase()} para ${SITE_CONTACT_STATUS_LABELS[change.status].toLowerCase()}.`);
      setRetryKey((key) => key + 1);
    } catch (cause) {
      if (isSiteOperatorError(cause)) setOperatorError(true);
      else setActionError(siteContactErrorMessage(cause));
      // Conflito: sem recarregar, a tela mostraria um estagio que nao existe mais.
      if (isSiteContactConflict(cause)) setRetryKey((key) => key + 1);
    } finally {
      setBusy(false);
    }
  }, []);

  if (useMemo(() => operatorError, [operatorError])) {
    return (
      <div className="customer-state container">
        <span>BACK-OFFICE COMERCIAL</span>
        <h1>Acesso restrito.</h1>
        <p>
          Sua conta está autenticada, mas não está na lista de operadores do comercial. Peça a um
          administrador para incluir seu usuário em <code>commercial_operators</code>.
        </p>
        <Link to="/" className="button button--outline button--compact">Voltar ao site</Link>
      </div>
    );
  }

  return (
    <section className="container customer-dashboard">
      <Seo title="Contatos do site" path="/admin/contatos" noIndex />
      <div className="customer-dashboard-hero">
        <span>BACK-OFFICE COMERCIAL</span>
        <h1>Fila de contatos</h1>
        <p>
          Pedidos enviados pelo formulário de contato do site. Mude o estágio de cada um para que o time saiba
          o que já foi atendido.
          {page?.operator ? ` Operador: ${page.operator}.` : ''}
        </p>
        <Link to="/admin/orcamentos" className="button button--outline button--compact">
          Ir para os orçamentos <ArrowRight aria-hidden="true" size={16} />
        </Link>
      </div>

      <ContactList
        page={page}
        loading={loading}
        error={listError}
        status={status}
        search={search}
        searchDraft={searchDraft}
        onSearchDraft={setSearchDraft}
        onSubmitSearch={(event) => {
          event.preventDefault();
          patchParams({ q: searchDraft.trim() || null, pagina: null });
        }}
        onStatus={(value) => patchParams({ status: value, pagina: null })}
        onPage={(value) => patchParams({ pagina: value > 0 ? String(value) : null })}
        onRetry={() => setRetryKey((key) => key + 1)}
      />

      <ContactStatusPanel
        page={page}
        busy={busy}
        notice={notice}
        actionError={actionError}
        onChange={(requestId, value) => { void handleChange(requestId, value); }}
      />
    </section>
  );
}

export default function ContactBackofficePage() {
  return (
    <CustomerRoute>
      <ContactBackofficeContent />
    </CustomerRoute>
  );
}
