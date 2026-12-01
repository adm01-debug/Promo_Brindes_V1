-- Apagamento a pedido do titular: fecha três lacunas de erase_customer_data
-- (decisões MG5 e D10, docs/decisoes/2026-12-01-decisoes-delegadas.md).
--
-- 1. D10 — o apagamento passa a ficar registrado na linha do tempo do pedido.
--    Um evento 'data_erased', audience 'internal', título fixo, sem descrição e
--    sem autor, só para os pedidos anonimizados NESTA chamada (repetir não
--    duplica). O operador passa a saber quando e por que o pedido mostra
--    '[apagado a pedido do titular]'. O titular não vê: get_my_quote_request só
--    devolve audience = 'customer' (20261122110000:147-150), e evento interno não
--    dispara notificação.
-- 2. MG5 — a resposta do operador ao ajuste já era apagada da linha do tempo
--    (20261122070000:183-193), mas a cópia integral sobrevivia em
--    commercial_audit_log.detail.response (20261122070000:87-89). Mesma função,
--    mesmo dado: o valor vira o marcador, as demais chaves do detail ficam.
--    O UPDATE roda como o dono da função (postgres); o revoke de update na trilha
--    vale só para service_role (20261122030000:82).
-- 3. MG5 (reduzido pela objeção registrada) — limpeza imediata da fila de
--    contato e de ajuste. Essas entregas já não seriam enviadas: o claim e a
--    elegibilidade excluem pedido apagado (20261128160000:43-70). O que muda é
--    que elas saem da fila no ato, pelo núcleo existente
--    site_private.cancel_ineligible_notification_backlog, que herda os guardas
--    (processing com lease vivo e whatsapp_dispatch_started ficam para a
--    reconciliação) e grava a trilha em admin_audit_log. Nenhum UPDATE próprio
--    em notification_deliveries para esses tipos.
--
-- O resto da função é a definição viva de 20261122070000:105-224, sem mudança.

-- === 1. Tipo de evento 'data_erased' ============================================
-- O check é AMPLIADO a partir dos valores que ele já aceita, nunca recriado com
-- lista fixa. O release aplica com `db push --include-all` (release.yml:106-107):
-- se uma migration de versão maior que também recria este check (ex.: a de MG6/MG7,
-- que acrescenta 'titular_action') for liberada antes desta, uma lista fixa aqui
-- apagaria o valor dela em produção — e o CI, que aplica em ordem de versão, não
-- veria. Valores atuais + conjunto base + 'data_erased', sem repetição, na ordem.
do $$
declare
  v_current text[];
  v_values text[];
begin
  select coalesce(array_agg(value.match[1] order by value.ordinality), '{}'::text[]) into v_current
  from pg_catalog.pg_constraint constraint_row
  cross join lateral regexp_matches(pg_catalog.pg_get_constraintdef(constraint_row.oid), '''([^'']+)''', 'g')
    with ordinality as value(match, ordinality)
  where constraint_row.conrelid = 'site_private.quote_request_events'::regclass
    and constraint_row.conname = 'quote_request_events_event_type_check';

  select array_agg(candidate.event_type order by candidate.first_position) into v_values
  from (
    select item.event_type, min(item.position) as first_position
    from unnest(
      array['received', 'status_changed', 'message', 'proposal_published', 'adjustment_requested', 'data_erased']
        || v_current
    ) with ordinality as item(event_type, position)
    group by item.event_type
  ) candidate;

  alter table site_private.quote_request_events
    drop constraint if exists quote_request_events_event_type_check;
  execute format(
    'alter table site_private.quote_request_events add constraint quote_request_events_event_type_check check (event_type in (%s))',
    (select string_agg(quote_literal(value), ', ' order by position) from unnest(v_values) with ordinality as v(value, position))
  );
end;
$$;

-- === 2. erase_customer_data =====================================================
create or replace function public.erase_customer_data(p_email text, p_user_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := site_private.normalize_email(p_email);
  v_email_hash text;
  v_quote_ids uuid[];
  v_user_ids uuid[];
  v_erased_ids uuid[];
  v_contact_ids uuid[];
  v_adjustment_ids uuid[];
  v_target_id uuid;
  v_storage_paths jsonb;
  v_quotes integer := 0;
  v_contacts integer := 0;
  v_profiles integer := 0;
  v_documents integer := 0;
  v_users integer := 0;
  v_kit_names integer := 0;
  v_notifications integer := 0;
  v_events integer := 0;
begin
  if length(v_email) not between 5 and 160 or v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then
    raise exception using errcode = '22023', message = 'invalid_erasure_email';
  end if;
  v_email_hash := encode(sha256(convert_to(v_email, 'UTF8')), 'hex');

  select coalesce(array_agg(distinct candidate.user_id), '{}'::uuid[]) into v_user_ids
  from (
    select profile.user_id from site_private.customer_profiles profile where profile.verified_email = v_email
    union
    select user_record.id from auth.users user_record where lower(user_record.email) = v_email
  ) candidate
  where p_user_id is null or candidate.user_id = p_user_id;
  select coalesce(array_agg(id), '{}'::uuid[]) into v_quote_ids
  from site_private.quote_requests
  where customer_user_id = any(v_user_ids)
     or (email = v_email and (p_user_id is null or customer_user_id is null));

  -- Capturado antes do delete de auth.users: o cascade de requested_by
  -- (20260910130000:8) apaga os ajustes do titular, e as entregas deles ficariam
  -- na fila até o próximo claim.
  select coalesce(array_agg(adjustment.id), '{}'::uuid[]) into v_adjustment_ids
  from site_private.quote_adjustment_requests adjustment
  where adjustment.quote_request_id = any(v_quote_ids)
     or adjustment.requested_by = any(v_user_ids);

  select coalesce(jsonb_agg(jsonb_build_object('bucket', document.storage_bucket, 'path', document.storage_path)), '[]'::jsonb)
  into v_storage_paths from site_private.proposal_documents document
  where document.quote_request_id = any(v_quote_ids);

  insert into site_private.storage_deletion_queue (bucket, object_path)
  select document.storage_bucket, document.storage_path
  from site_private.proposal_documents document
  where document.quote_request_id = any(v_quote_ids)
  on conflict (bucket, object_path) do update
    set queued_at = least(site_private.storage_deletion_queue.queued_at, excluded.queued_at);

  delete from site_private.proposal_documents where quote_request_id = any(v_quote_ids);
  get diagnostics v_documents = row_count;
  update site_private.quote_adjustment_requests
    set message = '[apagado a pedido do titular]', updated_at = now()
    where requested_by = any(v_user_ids);

  update site_private.notification_deliveries delivery set
    status = 'cancelled', lease_token = null, lease_expires_at = null, updated_at = now()
  where delivery.request_kind = 'quote'
    and delivery.request_id = any(v_quote_ids)
    and delivery.status in ('pending', 'failed', 'processing');
  get diagnostics v_notifications = row_count;

  with erased as (
    update site_private.quote_requests request set
      contact_name = '[apagado a pedido do titular]', company = '[apagado a pedido do titular]',
      email = 'titular-' || left(md5(request.id::text), 16) || '@erased.invalid',
      phone = '00000000000', city = null, notes = null, customer_user_id = null,
      request_metadata = site_private.erase_titular_request_metadata(request.request_metadata),
      updated_at = now()
    where request.id = any(v_quote_ids) and request.contact_name <> '[apagado a pedido do titular]'
    returning request.id
  )
  select coalesce(array_agg(erased.id), '{}'::uuid[]) into v_erased_ids from erased;
  v_quotes := cardinality(v_erased_ids);

  -- D10: um evento interno por pedido anonimizado nesta chamada.
  insert into site_private.quote_request_events (quote_request_id, event_type, title, audience)
  select id, 'data_erased', 'Dados pessoais apagados a pedido do titular', 'internal'
  from unnest(v_erased_ids) id;

  update site_private.quote_items item set
    kit_name_snapshot = '[apagado a pedido do titular]'
  where item.quote_request_id = any(v_quote_ids)
    and item.kit_name_snapshot is not null
    and item.kit_name_snapshot <> '[apagado a pedido do titular]';
  get diagnostics v_kit_names = row_count;

  -- F-05: o texto que a equipe escreveu ao cliente pode citar nome, empresa ou
  -- qualquer dado que o titular informou. Sem esta linha a mensagem sobreviveria
  -- ao apagamento e continuaria sendo servida por get_my_quote_request.
  update site_private.quote_request_events event set
    description = '[apagado a pedido do titular]'
  where event.quote_request_id = any(v_quote_ids)
    and event.event_type = 'message'
    and event.audience = 'customer'
    and event.description is not null
    and event.description <> '[apagado a pedido do titular]';
  get diagnostics v_events = row_count;

  -- MG5: a mesma resposta guardada na trilha comercial (20261122070000:87-89).
  update site_private.commercial_audit_log log set
    detail = log.detail || jsonb_build_object('response', '[apagado a pedido do titular]')
  where log.quote_request_id = any(v_quote_ids)
    and log.detail ? 'response';

  with erased as (
    update site_private.contact_requests request set
      contact_name = '[apagado a pedido do titular]',
      email = 'titular-' || left(md5(request.id::text), 16) || '@erased.invalid',
      phone = null, message = '[apagado a pedido do titular]', updated_at = now()
    where request.email = v_email and request.contact_name <> '[apagado a pedido do titular]'
    returning request.id
  )
  select coalesce(array_agg(erased.id), '{}'::uuid[]) into v_contact_ids from erased;
  v_contacts := cardinality(v_contact_ids);
  update site_private.customer_profiles profile set
    display_name = null, company = null,
    verified_email = 'titular-' || left(md5(profile.user_id::text), 16) || '@erased.invalid', updated_at = now()
  where profile.user_id = any(v_user_ids)
    and profile.verified_email !~ '^titular-[0-9a-f]{16}@erased\.invalid$';
  get diagnostics v_profiles = row_count;

  -- MG5: limpeza imediata da fila de contato e de ajuste, depois da anonimização
  -- (é ela que torna as entregas inelegíveis), sempre pelo núcleo existente.
  foreach v_target_id in array v_contact_ids loop
    v_notifications := v_notifications + coalesce((site_private.cancel_ineligible_notification_backlog(
      'contact', v_target_id, 'erase_customer_data', 'apagamento a pedido do titular', interval '100 years'
    ) ->> 'cancelled')::integer, 0);
  end loop;
  foreach v_target_id in array v_adjustment_ids loop
    v_notifications := v_notifications + coalesce((site_private.cancel_ineligible_notification_backlog(
      'adjustment', v_target_id, 'erase_customer_data', 'apagamento a pedido do titular', interval '100 years'
    ) ->> 'cancelled')::integer, 0);
  end loop;

  insert into site_private.erased_customer_identities (email_sha256, auth_users_deleted)
  values (v_email_hash, cardinality(v_user_ids))
  on conflict (email_sha256) do update set erased_at = now(),
    auth_users_deleted = greatest(site_private.erased_customer_identities.auth_users_deleted, excluded.auth_users_deleted);
  delete from auth.users where id = any(v_user_ids);
  get diagnostics v_users = row_count;

  return jsonb_build_object(
    'quotesAnonymized', v_quotes, 'contactsAnonymized', v_contacts,
    'profilesAnonymized', v_profiles, 'proposalDocumentsDeleted', v_documents,
    'authUsersDeleted', v_users, 'storagePathsQueued', jsonb_array_length(v_storage_paths),
    'kitNamesAnonymized', v_kit_names, 'notificationsCancelled', v_notifications,
    'messagesAnonymized', v_events,
    'storagePathsToRemove', v_storage_paths
  );
end;
$$;

revoke all on function public.erase_customer_data(text, uuid) from public, anon, authenticated, site_api;
grant execute on function public.erase_customer_data(text, uuid) to service_role;

comment on function public.erase_customer_data(text, uuid) is
  'Apagamento idempotente (F-31, F-30, F-05, MG5, D10): anonimiza registros e texto livre do titular — inclusive as mensagens que a equipe escreveu na linha do tempo e a resposta guardada em commercial_audit_log.detail.response —, cancela entregas reivindicaveis do pedido, faz a limpeza imediata da fila de contato e de ajuste pelo nucleo cancel_ineligible_notification_backlog (com os guardas de envio incerto e trilha em admin_audit_log), registra um evento interno data_erased por pedido anonimizado na chamada, enfileira blobs, registra tombstone SHA-256 e remove Auth por cascade. Com p_user_id restringe ao auth.uid() do chamador (autoexclusao F-30); sem ele (service_role administrativo) reune todas as contas do e-mail.';
