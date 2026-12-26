-- Pausa do apagamento automatico do site (rotina diaria /api/retention, 03:00 UTC).
-- Regra do dono: nada e apagado por rotina. O codigo da limpeza fica inteiro e desligado.
--
-- Com a pausa a rotina continua rodando e batendo ponto, e nao apaga: pedido, proposta,
-- contato, aviso, link compartilhado, selecao arquivada, arquivo sem vinculo, contador de uso
-- nem trilha de auditoria. Continua valendo so o que uma PESSOA pediu para apagar: arquivo que
-- ela excluiu e apagamento de titular (fila storage_deletion_queue e erase_customer_data).
--
-- Aditiva e reaplicavel. Corpos iguais aos de producao em 26/12/2026, com a trava no comeco.
-- Voltar: create or replace de site_private.apagamento_automatico_ligado() devolvendo true.
-- Exclusiva do projeto isolado xlzmclcjdncjfdrjxclt.

create or replace function site_private.apagamento_automatico_ligado()
returns boolean
language sql
stable
set search_path = ''
as $$ select coalesce(current_setting('site.apagamento_automatico', true), 'off') = 'on' $$;
revoke all on function site_private.apagamento_automatico_ligado() from public, anon, authenticated;
grant execute on function site_private.apagamento_automatico_ligado() to service_role, site_api;
comment on function site_private.apagamento_automatico_ligado() is
  'Trava geral da limpeza por prazo. Desligada por regra do dono: nada e apagado por rotina.';

CREATE OR REPLACE FUNCTION site_private.get_expired_site_data_candidates(p_batch_size integer DEFAULT 100)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_quote_ids uuid[] := '{}'::uuid[];
  v_storage_paths text[] := '{}'::text[];
begin
  if p_batch_size not between 1 and 100 then
    raise exception using errcode = '22023', message = 'invalid_retention_batch_size';
  end if;
  if not site_private.apagamento_automatico_ligado() then
    return jsonb_build_object('quoteIds', '[]'::jsonb, 'storagePaths', '[]'::jsonb);
  end if;

  select coalesce(array_agg(expired.id order by expired.retention_until, expired.id), '{}'::uuid[])
    into v_quote_ids
  from (
    select request.id, request.retention_until
    from site_private.quote_requests request
    where request.retention_until <= now()
    order by request.retention_until, request.id
    limit p_batch_size
  ) expired;

  select coalesce(array_agg(pending.storage_path order by pending.storage_path), '{}'::text[])
    into v_storage_paths
  from (
    select document.storage_path
    from site_private.proposal_documents document
    where document.quote_request_id = any(v_quote_ids)
      and document.storage_bucket = 'customer-proposals'
    order by document.storage_path
    limit p_batch_size * 20
  ) pending;

  return jsonb_build_object(
    'quoteIds', to_jsonb(v_quote_ids),
    'storagePaths', to_jsonb(v_storage_paths)
  );
end;
$function$;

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
  v_deleted integer := 0;
begin
  if p_batch_size not between 1 and 100
    or coalesce(cardinality(p_quote_ids), 0) > p_batch_size
    or coalesce(cardinality(p_storage_paths), 0) > p_batch_size * 20
    or exists (select 1 from unnest(coalesce(p_storage_paths, '{}'::text[])) path where length(path) not between 2 and 500 or path ~ '(^|/)\.\.(/|$)') then
    raise exception using errcode = '22023', message = 'invalid_retention_finalize_input';
  end if;
  if not site_private.apagamento_automatico_ligado() then
    return jsonb_build_object('quotesDeleted', 0, 'proposalDocumentsDeleted', 0, 'contactsDeleted', 0, 'notificationsDeleted', 0, 'rateLimitBucketsDeleted', 0, 'sharedSelectionsDeleted', 0, 'sharedSelectionRateLimitsDeleted', 0);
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

  return jsonb_build_object('quotesDeleted', v_quotes_deleted, 'proposalDocumentsDeleted', v_documents_deleted, 'contactsDeleted', v_contacts_deleted, 'notificationsDeleted', v_notifications_deleted, 'rateLimitBucketsDeleted', v_rate_limits_deleted, 'sharedSelectionsDeleted', v_shared_selections_deleted, 'sharedSelectionRateLimitsDeleted', v_shared_rate_limits_deleted);
end;
$function$;

CREATE OR REPLACE FUNCTION public.purge_archived_customer_selections(p_batch_size integer DEFAULT 100)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_count integer;
begin
  if p_batch_size not between 1 and 500 then raise exception using errcode = '22023', message = 'invalid_batch_size'; end if;
  if not site_private.apagamento_automatico_ligado() then
    return 0;
  end if;
  with old as (
    select id from site_private.customer_selections
    where archived_at < now() - interval '90 days'
    order by archived_at, id limit p_batch_size for update skip locked
  )
  delete from site_private.customer_selections selection
  using old where selection.id = old.id;
  get diagnostics v_count = row_count;
  return v_count;
end;
$function$;

CREATE OR REPLACE FUNCTION public.purge_site_admin_audit_logs(p_retention_days integer DEFAULT 400, p_batch_size integer DEFAULT 1000)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_writes integer;
  v_ddl integer;
begin
  if p_retention_days not between 30 and 3650 or p_batch_size not between 1 and 5000 then
    raise exception using errcode = '22023', message = 'invalid_audit_retention_input';
  end if;
  if not site_private.apagamento_automatico_ligado() then
    return jsonb_build_object('writesDeleted', 0, 'ddlDeleted', 0);
  end if;
  with candidates as (
    select id from site_private.admin_audit_log
    where occurred_at < now() - make_interval(days => p_retention_days)
    order by occurred_at, id limit p_batch_size
  )
  delete from site_private.admin_audit_log log using candidates
  where log.id = candidates.id;
  get diagnostics v_writes = row_count;

  with candidates as (
    select id from site_private.admin_ddl_log
    where occurred_at < now() - make_interval(days => p_retention_days)
    order by occurred_at, id limit p_batch_size
  )
  delete from site_private.admin_ddl_log log using candidates
  where log.id = candidates.id;
  get diagnostics v_ddl = row_count;
  return jsonb_build_object('writesDeleted', v_writes, 'ddlDeleted', v_ddl);
end;
$function$;

CREATE OR REPLACE FUNCTION public.purge_site_pii_read_audit_log(p_retention_days integer DEFAULT 400, p_batch_size integer DEFAULT 1000)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_reads integer;
begin
  if p_retention_days not between 30 and 3650 or p_batch_size not between 1 and 5000 then
    raise exception using errcode = '22023', message = 'invalid_pii_read_retention_input';
  end if;
  if not site_private.apagamento_automatico_ligado() then
    return jsonb_build_object('readsDeleted', 0);
  end if;
  with candidates as (
    select id from site_private.pii_read_audit_log
    where occurred_at < now() - make_interval(days => p_retention_days)
    order by occurred_at, id limit p_batch_size
  )
  delete from site_private.pii_read_audit_log log using candidates
  where log.id = candidates.id;
  get diagnostics v_reads = row_count;
  return jsonb_build_object('readsDeleted', v_reads);
end;
$function$;

CREATE OR REPLACE FUNCTION public.purge_site_notification_provider_events(p_retention_days integer DEFAULT 180, p_batch_size integer DEFAULT 1000)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_deleted integer;
begin
  if p_retention_days is null or p_retention_days not between 7 and 3650
    or p_batch_size is null or p_batch_size not between 1 and 5000 then
    raise exception using errcode = '22023', message = 'invalid_notification_event_purge_input';
  end if;
  if not site_private.apagamento_automatico_ligado() then
    return jsonb_build_object('orphanEventsDeleted', 0);
  end if;

  -- Só expurga órfão que a reconciliação não consegue mais religar: órfão COM
  -- provider_message_id e mais antigo que a retenção ainda não teve chance de ser
  -- religado se ele é recente, mas depois da retenção ele já foi tentado em várias
  -- execuções do cron — manter outro critério faria a tabela crescer para sempre.
  with candidates as (
    select event.id
    from site_private.notification_provider_events event
    where event.delivery_id is null
      and event.received_at < now() - make_interval(days => p_retention_days)
    order by event.received_at, event.id
    limit p_batch_size
  )
  delete from site_private.notification_provider_events event using candidates
  where event.id = candidates.id;
  get diagnostics v_deleted = row_count;

  return jsonb_build_object('orphanEventsDeleted', v_deleted);
end;
$function$;

CREATE OR REPLACE FUNCTION public.get_briefing_asset_retention_candidates(p_batch_size integer DEFAULT 100)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_items jsonb;
begin
  if p_batch_size not between 1 and 500 then raise exception using errcode = '22023', message = 'invalid_batch_size'; end if;
  with raw_candidates as (
    select queued.bucket, queued.object_path, queued.queued_at
    from site_private.storage_deletion_queue queued
    union all
    select asset.storage_bucket, asset.storage_path, asset.expires_at
    from site_private.customer_briefing_assets asset
    where asset.expires_at <= now()
      -- Em pausa: so sai o que uma pessoa mandou apagar (a fila acima).
      and site_private.apagamento_automatico_ligado()
  ), candidates as (
    select candidate.bucket, candidate.object_path, min(candidate.queued_at) as queued_at
    from raw_candidates candidate
    group by candidate.bucket, candidate.object_path
    order by min(candidate.queued_at), candidate.bucket, candidate.object_path
    limit p_batch_size
  )
  select coalesce(jsonb_agg(jsonb_build_object('bucket', candidate.bucket, 'path', candidate.object_path)
    order by candidate.queued_at, candidate.bucket, candidate.object_path), '[]'::jsonb)
  into v_items
  from candidates candidate;
  return jsonb_build_object('objects', v_items);
end;
$function$;
