import { ArrowRight, CalendarDays, FileDown, LogOut, MessageCircleOff, PackageOpen, Search, ShieldCheck, Sparkles, UserPen, UserX } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CustomerRoute } from '../components/CustomerRoute';
import { SavedSelections } from '../components/SavedSelections';
import { BrandKitCard } from '../components/brand/BrandKitCard';
import { MyMagazines } from '../components/account/MyMagazines';
import { MyKits } from '../components/account/MyKits';
import { MockupGallery } from '../components/account/MockupGallery';
import { CompanyCalendar } from '../components/account/CompanyCalendar';
import { Seo } from '../components/Seo';
import { useCustomerAuth } from '../context/customerAuth';
import { correctMyData, customerAreaErrorMessage, customerStatusLabel, customerStatusOptions, customerStatusTone, deleteMyData, downloadMyData, fetchMyDataAccess, fetchMyInvite, fetchMyQuoteRequests, normalizeCustomerHistoryPage, withdrawMyWhatsappConsent, type CustomerAccessReport, type CustomerInvite, type CustomerQuotePage, type CustomerQuoteStatus } from '../lib/customerAccount';
import { trackFunnelEvent } from '../lib/analytics';
import { accountBlockedMessage, type AccountBlock } from '../lib/controllerIdentity';
import { replaceBrokenProductImage } from '../lib/images';
import { SiteRpcError } from '../lib/visitorErrors';
import { featureFlagEnabled } from '../lib/featureFlags';

const PAGE_SIZE = 12;

function dateLabel(value: string): string {
  // E-080: data inválida vinda do banco mostra "—" em vez de derrubar a página (RangeError).
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(date);
}

function AccountContent() {
  const auth = useCustomerAuth();
  const [params, setParams] = useSearchParams();
  const query = (params.get('q') || '').slice(0, 80);
  const statusValue = params.get('status') || '';
  const status = customerStatusOptions.some((option) => option.value === statusValue) ? statusValue as CustomerQuoteStatus | '' : '';
  const page = normalizeCustomerHistoryPage(params.get('page'));
  const [search, setSearch] = useState(query);
  const [result, setResult] = useState<CustomerQuotePage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => setSearch(query), [query]);
  // A URL é uma interface compartilhável: valores fracionários, negativos e
  // "page=1" não ficam visíveis como se fossem páginas válidas.
  useEffect(() => {
    const raw = params.get('page');
    const canonical = page > 1 ? String(page) : null;
    if (raw === canonical) return;
    const updated = new URLSearchParams(params);
    if (canonical) updated.set('page', canonical); else updated.delete('page');
    setParams(updated, { replace: true });
  }, [page, params, setParams]);
  // E-076: a reivindicação do histórico (RPC de escrita) e o evento de analytics
  // acontecem uma vez por identidade; filtro e página só refazem a listagem.
  const claimRef = useRef<{ key: string; promise: Promise<unknown> } | null>(null);
  const viewedKeyRef = useRef('');
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const identityKey = `${auth.user?.id || ''}:${auth.identityEpoch}`;
    if (claimRef.current?.key !== identityKey) {
      const claim = { key: identityKey, promise: Promise.resolve() as Promise<unknown> };
      claim.promise = auth.claimHistory().catch((reason: unknown) => {
        if (claimRef.current === claim) claimRef.current = null;
        throw reason;
      });
      claimRef.current = claim;
    }
    void claimRef.current.promise
      .then(() => fetchMyQuoteRequests({ limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE, status, search: query }))
      .then((data) => {
        if (!active) return;
        setResult(data);
        if (viewedKeyRef.current !== identityKey) {
          viewedKeyRef.current = identityKey;
          trackFunnelEvent('customer_history_viewed', { result_count: data.items.length, has_filter: Boolean(query || status) });
        }
      })
      .catch(() => { if (active) setError('Não conseguimos carregar seus orçamentos agora.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [auth, page, query, retryKey, status]);

  function apply(next: { q?: string; status?: string; page?: number }) {
    const updated = new URLSearchParams(params);
    if (next.q !== undefined) next.q ? updated.set('q', next.q) : updated.delete('q');
    if (next.status !== undefined) next.status ? updated.set('status', next.status) : updated.delete('status');
    if (next.page !== undefined && next.page > 1) updated.set('page', String(next.page)); else updated.delete('page');
    setParams(updated, { replace: true });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    apply({ q: search.trim().slice(0, 80), page: 1 });
  }

  const totalPages = Math.max(1, Math.ceil((result?.total || 0) / PAGE_SIZE));

  useEffect(() => {
    if (loading || !result || page <= totalPages) return;
    const updated = new URLSearchParams(params);
    if (totalPages > 1) updated.set('page', String(totalPages));
    else updated.delete('page');
    setParams(updated, { replace: true });
  }, [loading, page, params, result, setParams, totalPages]);

  return (
    <>
      <Seo title="Meus orçamentos" description="Consulte e reaproveite suas solicitações de orçamento na Área do Cliente Promo Brindes." path="/minha-conta" noIndex />
      <div className="customer-dashboard-hero" role="group" aria-label="Resumo da sua conta">
        <div className="container customer-dashboard-hero__inner"><div><span className="section-kicker">Área do Cliente</span><h1>Suas campanhas<br /><em>continuam daqui.</em></h1><p>Consulte briefings enviados, acompanhe o que já está disponível e reutilize boas escolhas.</p></div><div className="customer-dashboard-hero__account"><span>ACESSO VERIFICADO</span><strong>{auth.user?.email}</strong><button type="button" onClick={() => void auth.signOut()}><LogOut size={16} /> Sair</button></div></div>
      </div>
      {/* Chaves distintas entre irmãos: repetidas, a troca de titular deixava a seção de A montada ao lado da de B (NOVO-UX-03). */}
      <SavedSelections key={`selections:${auth.user?.id || ''}:${auth.identityEpoch}`} />
      {/* Z-240: estúdio da marca na entrada da conta — a marca é do navegador, não da conta ainda.
          Z-007: só aparece com `VITE_BRAND_STUDIO=on`, senão o cartão levaria a uma rota desligada. */}
      {featureFlagEnabled('brandStudio') ? <BrandKitCard /> : null}
      <div className="container customer-library">
        {/* Z-249: revistas guardadas na conta, com link publico e contagem de aberturas. */}
        <MyMagazines key={`magazines:${auth.user?.id || ''}:${auth.identityEpoch}`} />
        {/* Z-248: as composições que a pessoa guardou no montador, para reabrir e compartilhar. */}
        <MyKits key={`kits:${auth.user?.id || ''}:${auth.identityEpoch}`} />
        <MockupGallery key={`mockups:${auth.user?.id || ''}:${auth.identityEpoch}`} />
      </div>
      {/* Z-252: as datas guardadas no calendario de campanhas saem como arquivo de agenda. */}
      <CompanyCalendar key={`calendar:${auth.user?.id || ''}:${auth.identityEpoch}`} />
      <CustomerPrivacySection key={`privacy:${auth.user?.id || ''}:${auth.identityEpoch}`} />
      <CustomerDataSection key={`data:${auth.user?.id || ''}:${auth.identityEpoch}`} />
      {params.get('senha') === 'alterada' && (
        <div className="container">
          <p className="customer-data-note customer-password-receipt" role="status">Senha alterada. Da próxima vez, entre com a senha nova.</p>
        </div>
      )}
      <section className="customer-dashboard section" aria-labelledby="my-quotes-title">
        <div className="container">
          <div className="customer-dashboard__heading"><div><span className="section-kicker">Histórico</span><h2 id="my-quotes-title">Meus orçamentos</h2></div><Link className="button button--green" to="/catalogo">Criar novo briefing <ArrowRight size={17} /></Link></div>
          <div className="customer-dashboard__filters">
            <form role="search" onSubmit={submit}><label htmlFor="customer-quote-search">Buscar por protocolo, empresa ou produto</label><div><Search size={18} /><input id="customer-quote-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Ex.: onboarding ou PB-100" maxLength={80} /><button type="submit">Buscar</button></div></form>
            <div className="form-field"><label htmlFor="customer-status">Status</label><select id="customer-status" value={status} onChange={(event) => apply({ status: event.target.value, page: 1 })}>{customerStatusOptions.map((option) => <option key={option.value || 'all'} value={option.value}>{option.label}</option>)}</select></div>
          </div>
          {loading && <div className="customer-results-state" role="status">Carregando seus orçamentos…</div>}
          {error && <div className="customer-results-state customer-results-state--error" role="alert">{error}<button type="button" onClick={() => setRetryKey((current) => current + 1)}>Tentar novamente</button></div>}
          {!loading && !error && result?.items.length === 0 && <div className="customer-empty"><PackageOpen size={42} /><span>{query || status ? 'NENHUM RESULTADO' : 'PRIMEIRO BRIEFING'}</span><h2>{query || status ? 'Nenhum orçamento combina com estes filtros.' : 'Seu histórico começa com uma boa ideia.'}</h2><p>{query || status ? 'Limpe a busca ou escolha outro status.' : 'Explore o catálogo, salve seus favoritos e envie uma solicitação sem precisar comprar online.'}</p>{query || status ? <button className="button button--dark" type="button" onClick={() => { setSearch(''); setParams({}, { replace: true }); }}>Limpar filtros</button> : <Link className="button button--green" to="/catalogo">Explorar o radar</Link>}</div>}
          {!loading && !error && Boolean(result?.items.length) && <div className="customer-quote-grid">{result?.items.map((quote) => <article className="customer-quote-card" key={quote.id}><div className="customer-quote-card__top"><span className={`customer-status customer-status--${customerStatusTone(quote.status)}`}>{customerStatusLabel(quote.status)}</span><span>#{quote.protocol}</span></div>{Boolean(quote.productImages?.length) && <div className="customer-quote-card__images" role="group" aria-label="Produtos da seleção">{quote.productImages?.slice(0, 3).map((image, index) => <img src={image} alt="" key={`${image}-${index}`} width="54" height="54" loading="lazy" referrerPolicy="no-referrer" onError={replaceBrokenProductImage} />)}</div>}<h2>{quote.actionName || quote.company}</h2><p>{quote.actionName ? `${quote.company} · ${quote.productNames.slice(0, 2).join(' · ')}` : quote.productNames.slice(0, 3).join(' · ')}</p><dl><div><dt><CalendarDays size={15} /> Enviado</dt><dd>{dateLabel(quote.createdAt)}</dd></div><div><dt><Sparkles size={15} /> Última atualização</dt><dd>{dateLabel(quote.lastMovementAt || quote.createdAt)}</dd></div><div><dt><Sparkles size={15} /> Seleção</dt><dd>{quote.itemCount} {quote.itemCount === 1 ? 'produto' : 'produtos'} · {quote.totalUnits.toLocaleString('pt-BR')} un.</dd></div></dl>/* N-008: a lista leva a própria busca ao detalhe, para o retorno cair na mesma página e filtro. */<Link to={`/minha-conta/orcamentos/${quote.id}`} state={{ listSearch: params.toString() }}>Ver solicitação <ArrowRight size={17} /></Link></article>)}</div>}
          {!loading && !error && totalPages > 1 && <nav className="customer-pagination" aria-label="Páginas do histórico"><button type="button" disabled={page <= 1} onClick={() => apply({ page: page - 1 })}>Anterior</button><span>Página {page} de {totalPages}</span><button type="button" disabled={page >= totalPages} onClick={() => apply({ page: page + 1 })}>Próxima</button></nav>}
        </div>
      </section>
    </>
  );
}

function countLabel(count: number, singular: string, plural: string): string {
  return `${count.toLocaleString('pt-BR')} ${count === 1 ? singular : plural}`;
}

function CustomerPrivacySection() {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ preferencesUpdated: number; notificationsCancelled: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef(false);

  // Ao abrir a confirmação, o foco vai para "Cancelar" (ação segura); ao fechá-la sem confirmar, volta ao gatilho.
  useEffect(() => {
    if (confirming) cancelRef.current?.focus();
    else if (restoreFocusRef.current) { restoreFocusRef.current = false; triggerRef.current?.focus(); }
  }, [confirming]);

  function cancelConfirmation() {
    restoreFocusRef.current = true;
    setConfirming(false);
  }

  useEffect(() => {
    if (!confirming || busy) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      restoreFocusRef.current = true;
      setConfirming(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [confirming, busy]);

  function stopWhatsappCopies() {
    setBusy(true);
    setError('');
    setResult(null);
    void withdrawMyWhatsappConsent(null)
      .then((outcome) => { setResult(outcome); restoreFocusRef.current = true; setConfirming(false); })
      .catch((failure: unknown) => setError(customerAreaErrorMessage(failure)))
      .finally(() => setBusy(false));
  }

  const resultText = !result ? '' : [
    result.preferencesUpdated === 0
      ? 'Nenhum pedido seu tinha cópia por WhatsApp ativa.'
      : `✓ ${countLabel(result.preferencesUpdated, 'pedido atualizado', 'pedidos atualizados')}`,
    result.notificationsCancelled > 0 ? countLabel(result.notificationsCancelled, 'mensagem pendente cancelada', 'mensagens pendentes canceladas') : '',
  ].filter(Boolean).join(' · ');

  return (
    <section className="customer-dashboard section" aria-labelledby="customer-privacy-title">
      <div className="container">
        <div className="customer-dashboard__heading"><div><span className="section-kicker">Privacidade</span><h2 id="customer-privacy-title">Privacidade e comunicações</h2><p>Controle como falamos com você em todos os seus pedidos.</p></div></div>
        <div className="customer-privacy-grid">
          <article className="customer-privacy-card">
            <h3 className="customer-privacy-card__title"><MessageCircleOff size={20} aria-hidden="true" /> Cópia por WhatsApp</h3>
            <p className="customer-privacy-card__text">Se você autorizou a cópia da confirmação por WhatsApp, pode parar de recebê-la em todos os seus pedidos. As mensagens ainda não enviadas são canceladas e a confirmação por e-mail continua valendo.</p>
            {confirming
              ? <div className="customer-privacy-card__actions" role="group" aria-label="Confirmar interrupção das cópias por WhatsApp">
                  <button className="button button--dark" type="button" disabled={busy} onClick={stopWhatsappCopies}>{busy ? 'Parando cópias…' : 'Sim, parar as cópias'}</button>
                  <button ref={cancelRef} className="button" type="button" disabled={busy} onClick={cancelConfirmation}>Cancelar</button>
                </div>
              : <div className="customer-privacy-card__actions"><button ref={triggerRef} className="button button--dark" type="button" disabled={busy} onClick={() => { setResult(null); setError(''); setConfirming(true); }}>Parar cópias por WhatsApp em todos os pedidos</button></div>}
            {error && <div className="customer-privacy-card__message is-error" role="alert">{error}</div>}
            <p className="customer-privacy-card__message is-success" role="status">{resultText}</p>
          </article>
          <article className="customer-privacy-card">
            <h3 className="customer-privacy-card__title"><ShieldCheck size={20} aria-hidden="true" /> Seus dados (LGPD)</h3>
            <p className="customer-privacy-card__text">Para baixar, corrigir ou excluir seus dados, use os botões da seção <a href="#customer-data-title">Meus dados e direitos</a>, logo abaixo.</p>
          </article>
        </div>
      </div>
    </section>
  );
}

function CustomerDataSection() {
  const auth = useCustomerAuth();
  const navigate = useNavigate();
  const [access, setAccess] = useState<CustomerAccessReport | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [company, setCompany] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteEmail, setDeleteEmail] = useState('');
  const [deleted, setDeleted] = useState<AccountBlock | null>(null);
  const [loadKey, setLoadKey] = useState(0);
  // E-075: carregamento e falha do resumo têm estado próprio, com nova tentativa.
  const [accessLoading, setAccessLoading] = useState(true);
  const [accessError, setAccessError] = useState(false);
  // Acesso por convite (31/12): so aparece quando o administrador criou o acesso.
  const [invite, setInvite] = useState<CustomerInvite | null>(null);

  useEffect(() => {
    let active = true;
    setError('');
    setAccessLoading(true);
    setAccessError(false);
    void fetchMyInvite().then((found) => { if (active) setInvite(found); }).catch(() => { if (active) setInvite(null); });
    void fetchMyDataAccess()
      .then((report) => {
        if (!active) return;
        setAccess(report);
        setDisplayName(report.profile.displayName || '');
        setCompany(report.profile.company || '');
      })
      .catch(() => { if (active) setAccessError(true); })
      .finally(() => { if (active) setAccessLoading(false); });
    return () => { active = false; };
  }, [loadKey, auth.user?.id]);

  function run(action: () => Promise<void>, success: string) {
    setBusy(true);
    setError('');
    setNotice('');
    void action()
      .then(() => { setNotice(success); setLoadKey((key) => key + 1); })
      .catch((failure: unknown) => {
        if (failure instanceof SiteRpcError && failure.code === 'invalid_profile_fields') setError('Confira os campos: nome de 2 a 100 caracteres e empresa de 2 a 150.');
        else setError('Não conseguimos concluir esta ação agora.');
      })
      .finally(() => setBusy(false));
  }

  function confirmDelete() {
    setBusy(true);
    setError('');
    setNotice('');
    void deleteMyData(deleteEmail, auth.user?.email ?? '')
      .then((bloqueio) => {
        setDeleted(bloqueio);
        // A conta ja foi excluida no banco; encerrar a sessao local e navegar para
        // uma rota publica. O signOut pode falhar por rede e, ainda assim, a
        // confirmacao precisa aparecer (BUG 0004).
        void auth.signOut().catch(() => { /* sessao local encerrada abaixo */ });
        void navigate('/privacidade', { replace: true, state: { lgpdAccountClosed: bloqueio } });
      })
      .catch((failure: unknown) => {
        if (failure instanceof SiteRpcError && failure.code === 'invalid_email_confirmation') setError('Digite o e-mail da conta exatamente como exibido para confirmar o encerramento.');
        else setError('Não conseguimos concluir esta ação agora.');
      })
      .finally(() => setBusy(false));
  }

  if (deleted) {
    return (
      <section className="customer-dashboard section" aria-labelledby="customer-data-title">
        <div className="container">
          <div className="customer-data-card">
            <ShieldCheck size={34} aria-hidden="true" />
            <h2 id="customer-data-title">Conta encerrada</h2>
            <p>{accountBlockedMessage(deleted)}</p>
            <Link to="/privacidade">Saiba mais sobre seus direitos na Área do Cliente</Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="customer-dashboard section" aria-labelledby="customer-data-title">
      <div className="container">
        <div className="customer-dashboard__heading"><div><span className="section-kicker">LGPD · Art. 18</span><h2 id="customer-data-title">Meus dados e direitos</h2><p>Veja o que guardamos, exporte, corrija ou encerre sua conta a qualquer momento.</p></div></div>

        {error && <div className="customer-data-error" role="alert">{error}</div>}
        {notice && <p className="customer-data-note" role="status">{notice}</p>}

        <div className="customer-data-grid">
          <article className="customer-data-card">
            <h3><ShieldCheck size={20} aria-hidden="true" /> Acesso aos dados</h3>
            <p>Resumo do que sua conta registra para atendimento do seu pedido.</p>
            {access && !accessError ? <dl className="customer-data-counts"><div><dt>Orçamentos</dt><dd>{access.counts.quotes}</dd></div><div><dt>Seleções salvas</dt><dd>{access.counts.selections}</dd></div><div><dt>Favoritos</dt><dd>{access.counts.favorites}</dd></div><div><dt>Contatos</dt><dd>{access.counts.contacts}</dd></div></dl> : accessLoading ? <p role="status">Carregando…</p> : accessError ? <div role="alert"><p>Não conseguimos carregar seus dados agora.</p><button type="button" className="text-button" onClick={() => setLoadKey((key) => key + 1)}>Carregar meus dados de novo</button></div> : null}
          </article>

          {invite && <article className="customer-data-card">
            <h3><ShieldCheck size={20} aria-hidden="true" /> Seu acesso</h3>
            <p>{invite.state === 'accepted' ? 'Seu acesso foi criado pelo administrador e já está em uso.' : invite.state === 'sent' || invite.state === 'pending' ? 'Seu acesso foi criado pelo administrador. Se o link de definir senha venceu, peça um novo pelo contato abaixo.' : 'O convite do seu acesso precisa de atenção: fale com o administrador.'}</p>
            {invite.sentAt && <p>Criado em {dateLabel(invite.sentAt)}.</p>}
          </article>}

          <article className="customer-data-card">
            <h3><FileDown size={20} aria-hidden="true" /> Exportar meus dados</h3>
            <p>Baixe um arquivo em formato aberto (JSON) com os registros vinculados a esta conta.</p>
            <button className="button button--green" type="button" disabled={busy} onClick={() => run(downloadMyData, 'Exportação iniciada. Confira o arquivo baixado.')}><FileDown size={17} /> Baixar meus dados</button>
          </article>

          <article className="customer-data-card">
            <h3><UserPen size={20} aria-hidden="true" /> Corrigir perfil</h3>
            <form onSubmit={(event) => { event.preventDefault(); void run(async () => { await correctMyData(displayName, company); }, 'Perfil atualizado.'); }}>
              <div className="form-field"><label htmlFor="customer-data-name">Nome (2–100 caracteres)</label><input id="customer-data-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={100} disabled={busy} /></div>
              <div className="form-field"><label htmlFor="customer-data-company">Empresa (2–150 caracteres)</label><input id="customer-data-company" value={company} onChange={(event) => setCompany(event.target.value)} maxLength={150} disabled={busy} /></div>
              <button className="button button--dark" type="submit" disabled={busy}>Salvar correção</button>
            </form>
          </article>

          <article className="customer-data-card customer-data-card--danger">
            <h3><UserX size={20} aria-hidden="true" /> Encerrar conta e bloquear dados</h3>
            <p>Ao confirmar, seus pedidos, arquivos e seleções saem de uso e ficam guardados, com acesso restrito à administração do sistema. Os links que você compartilhou com esta conta deixam de abrir e a conta é encerrada. Você recebe um protocolo; por aqui não há como desfazer.</p>
            {confirmingDelete
              ? <form onSubmit={(event) => { event.preventDefault(); confirmDelete(); }}>
                  <div className="form-field"><label htmlFor="customer-data-delete-email">Digite <strong>{auth.user?.email}</strong> para confirmar</label><input id="customer-data-delete-email" value={deleteEmail} onChange={(event) => setDeleteEmail(event.target.value)} autoComplete="off" disabled={busy} /></div>
                  <div className="customer-data-actions"><button className="button button--dark" type="submit" disabled={busy || deleteEmail.trim().toLowerCase() !== (auth.user?.email || '').toLowerCase()}>Confirmar encerramento</button><button className="button" type="button" disabled={busy} onClick={() => { setConfirmingDelete(false); setDeleteEmail(''); }}>Cancelar</button></div>
                </form>
              : <button className="button button--dark" type="button" disabled={busy} onClick={() => setConfirmingDelete(true)}>Encerrar minha conta</button>}
          </article>
        </div>
      </div>
    </section>
  );
}

export default function CustomerAccountPage() { return <CustomerRoute><AccountContent /></CustomerRoute>; }
