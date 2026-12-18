-- Z-239: retencao da tabela de limites do estudio.
--
-- O lote ZD-07 (20261212000000) criou `site_private.site_rate_limits` com a RPC
-- `check_site_rate_limit`, e o proprio plano (docs/plano-z/05-blocos-I-J-K-L.md,
-- Z-239) pedia que a retencao cobrisse as tabelas novas. A limpeza nunca foi
-- escrita: `site_private.finalize_expired_site_data`, que roda toda noite pelo
-- cron `/api/retention` (vercel.json) e ja apaga a janela vencida de
-- `rate_limit_buckets` e `shared_selection_rate_limits`, nao tocava nesta. Fora
-- a propria RPC que escreve, so `erase_customer_data` encostava nela.
--
-- Duas consequencias reais, nenhuma visivel na tela:
--   1. a tabela crescia uma linha por chave distinta, sem nunca diminuir;
--   2. para `/api/ideas` e `/api/cnpj` a chave e `acao:<sha256(sal:ip)>` — um
--      identificador derivado do visitante, guardado por prazo indeterminado,
--      enquanto todo o resto de dado derivado de visitante tem prazo e limpeza.
--
-- Achado que fica registrado e NAO e corrigido aqui, porque mexer em indice e
-- decisao do dono: o lote criou tambem `site_rate_limits_window_idx`
-- (`window_start` where `used > 0`), que nenhuma consulta usa. Ele e a digital da
-- limpeza que nunca foi escrita — e nao serve para esta: o predicado parcial
-- `used > 0` deixa de fora a linha com `used = 0`, que o proprio default da coluna
-- permite (`used integer not null default 0`, com check `used >= 0`). Usar o
-- indice exigiria repetir `used > 0` no delete, e ai a linha zerada nunca sairia.
-- Por isso o delete abaixo varre por `updated_at`, igual ao irmao
-- `rate_limit_buckets` (que tem indice casado: `rate_limit_buckets_updated_at_idx`).
-- Decisao pendente do dono: apagar o indice ou refaze-lo sem o predicado parcial.
--
-- Esta migration e aditiva: acrescenta um delete e um contador a funcao da
-- limpeza noturna (copiada do corpo aplicado, sem remover nada) e corrige o
-- comentario da tabela, que afirmava "sem dados pessoais" e "chave =
-- feature:user_id ou feature:global" — as duas coisas deixaram de ser verdade
-- quando as rotas publicas passaram a usar o hash do IP como chave.

CREATE OR REPLACE FUNCTION site_private.finalize_expired_site_data(p_quote_ids uuid[] DEFAULT '{}'::uuid[], p_storage_paths text[] DEFAULT '{}'::text[], p_batch_size integer DEFAULT 100)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_deleted_quote_ids uuid[] := '{}'::uuid[];
  v_contact_ids uuid[] := '{}'::uuid[];
  v_quotes_deleted integer := 0;
  v_documents_deleted integer := 0;
  v_contacts_deleted integer := 0;
  v_notifications_deleted integer := 0;
  v_rate_limits_deleted integer := 0;
  v_shared_selections_deleted integer := 0;
  v_shared_rate_limits_deleted integer := 0;
  v_site_rate_limits_deleted integer := 0;
  v_deleted integer := 0;
begin
  if p_batch_size not between 1 and 100
    or coalesce(cardinality(p_quote_ids), 0) > p_batch_size
    or coalesce(cardinality(p_storage_paths), 0) > p_batch_size * 20
    or exists (select 1 from unnest(coalesce(p_storage_paths, '{}'::text[])) path where length(path) not between 2 and 500 or path ~ '(^|/)\.\.(/|$)') then
    raise exception using errcode = '22023', message = 'invalid_retention_finalize_input';
  end if;

  delete from site_private.proposal_documents document
  using site_private.quote_requests request
  where document.quote_request_id = request.id
    and request.id = any(coalesce(p_quote_ids, '{}'::uuid[]))
    and request.retention_until <= now()
    and document.storage_bucket = 'customer-proposals'
    and document.storage_path = any(coalesce(p_storage_paths, '{}'::text[]));
  get diagnostics v_documents_deleted = row_count;

  with deleted_quotes as (
    delete from site_private.quote_requests request
    where request.id = any(coalesce(p_quote_ids, '{}'::uuid[]))
      and request.retention_until <= now()
      and not exists (select 1 from site_private.proposal_documents document where document.quote_request_id = request.id)
    returning request.id
  )
  select coalesce(array_agg(id), '{}'::uuid[]) into v_deleted_quote_ids from deleted_quotes;
  v_quotes_deleted := coalesce(cardinality(v_deleted_quote_ids), 0);

  delete from site_private.notification_deliveries delivery where delivery.request_kind = 'quote' and delivery.request_id = any(v_deleted_quote_ids);
  get diagnostics v_notifications_deleted = row_count;

  select coalesce(array_agg(expired.id), '{}'::uuid[]) into v_contact_ids from (
    select request.id from site_private.contact_requests request where request.retention_until <= now() order by request.retention_until, request.id limit p_batch_size
  ) expired;
  delete from site_private.notification_deliveries delivery where delivery.request_kind = 'contact' and delivery.request_id = any(v_contact_ids);
  get diagnostics v_deleted = row_count;
  v_notifications_deleted := v_notifications_deleted + v_deleted;
  delete from site_private.contact_requests request where request.id = any(v_contact_ids);
  get diagnostics v_contacts_deleted = row_count;

  delete from site_private.rate_limit_buckets bucket where bucket.updated_at <= now() - interval '30 days';
  get diagnostics v_rate_limits_deleted = row_count;
  delete from site_private.shared_selections selection where selection.expires_at <= now() or (selection.revoked_at is not null and selection.revoked_at <= now() - interval '30 days');
  get diagnostics v_shared_selections_deleted = row_count;
  delete from site_private.shared_selection_rate_limits bucket where bucket.updated_at <= now() - interval '30 days';
  get diagnostics v_shared_rate_limits_deleted = row_count;
  -- Z-239: `site_rate_limits` nasceu no lote do estudio com a mesma forma dos dois
  -- baldes acima e ficou de fora desta limpeza. Como `/api/ideas` e `/api/cnpj`
  -- usam como chave o hash salgado do IP do visitante (`api/ideas.ts:72`,
  -- `api/cnpj.ts:114`), a tabela guardava um identificador derivado de visitante
  -- sem prazo e crescia uma linha por IP distinto, para sempre. A janela mais
  -- longa que a RPC usa e de 1 dia (86 400 s), entao 30 dias e folga de sobra.
  delete from site_private.site_rate_limits bucket where bucket.updated_at <= now() - interval '30 days';
  get diagnostics v_site_rate_limits_deleted = row_count;

  return jsonb_build_object('quotesDeleted', v_quotes_deleted, 'proposalDocumentsDeleted', v_documents_deleted, 'contactsDeleted', v_contacts_deleted, 'notificationsDeleted', v_notifications_deleted, 'rateLimitBucketsDeleted', v_rate_limits_deleted, 'sharedSelectionsDeleted', v_shared_selections_deleted, 'sharedSelectionRateLimitsDeleted', v_shared_rate_limits_deleted, 'siteRateLimitsDeleted', v_site_rate_limits_deleted);
end;
$function$;


comment on table site_private.site_rate_limits is
  'Contadores de uso por chave e janela deslizante. Chave = acao:user_id, acao:global ou acao:<sha256(sal:ip)> nas rotas publicas /api/ideas e /api/cnpj. A chave por IP e pseudonimo de visitante: a linha e apagada 30 dias apos o ultimo uso por site_private.finalize_expired_site_data (cron diario /api/retention). Portada de check_edge_rate_limit do Promo Gifts V4.';


-- `site_private.finalize_expired_site_data` e SECURITY INVOKER: quem executa a
-- limpeza e o papel `site_api` (via public.finalize_site_data_retention, chamada
-- pelo cron /api/retention). Os dois baldes irmaos ja concedem arwd a site_api;
-- `site_rate_limits` so concedia a service_role, entao o delete acima falharia com
-- "permission denied for table site_rate_limits". So select e delete: a escrita
-- continua exclusiva de public.check_site_rate_limit, que e SECURITY DEFINER.
grant select, delete on table site_private.site_rate_limits to site_api;
