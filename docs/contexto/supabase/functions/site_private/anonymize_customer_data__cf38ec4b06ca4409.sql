CREATE OR REPLACE FUNCTION site_private.anonymize_customer_data(p_email text, p_user_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  v_studio_rows integer := 0;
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

  -- Z-174: o recado que vai dentro da caixa e texto livre escrito pelo titular
  -- e pode citar nome, empresa ou qualquer dado dele. Sem esta linha ele
  -- sobreviveria ao apagamento e seguiria saindo em get_my_quote_request e na
  -- fila de notificacao. O nome da caixa vem do catalogo de caixas, nao do
  -- titular, e por isso continua legivel.
  update site_private.quote_items item set
    kit_name_snapshot = case when item.kit_name_snapshot is not null
      then '[apagado a pedido do titular]' else item.kit_name_snapshot end,
    kit_message_snapshot = case when item.kit_message_snapshot is not null
      then '[apagado a pedido do titular]' else item.kit_message_snapshot end
  where item.quote_request_id = any(v_quote_ids)
    and (
      (item.kit_name_snapshot is not null and item.kit_name_snapshot <> '[apagado a pedido do titular]')
      or (item.kit_message_snapshot is not null and item.kit_message_snapshot <> '[apagado a pedido do titular]')
    );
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

  -- Z-253: os logos e as fotos do estudio moram no bucket customer-briefing-assets.
  -- Apagar a conta derruba as linhas por cascade, mas o objeto no Storage fica; sem
  -- esta coleta o arquivo do cliente sobrevive ao apagamento.
  with studio_assets as (
    select asset.storage_bucket as bucket, asset.storage_path as path
    from site_private.customer_briefing_assets asset
    where asset.customer_user_id = any(v_user_ids)
      and (
        exists (
          select 1 from site_private.customer_brand_kits kit
          where kit.owner_id = any(v_user_ids) and kit.logo_asset_id = asset.id
        )
        or exists (
          select 1 from site_private.customer_mockups mockup
          where mockup.owner_id = any(v_user_ids)
            and (mockup.logo_asset_id = asset.id or mockup.image_asset_id = asset.id)
        )
      )
  ), queued as (
    insert into site_private.storage_deletion_queue (bucket, object_path)
    select bucket, path from studio_assets
    on conflict (bucket, object_path) do update
      set queued_at = least(site_private.storage_deletion_queue.queued_at, excluded.queued_at)
    returning bucket, object_path
  )
  select coalesce(v_storage_paths, '[]'::jsonb) || coalesce(
    jsonb_agg(jsonb_build_object('bucket', bucket, 'path', object_path)), '[]'::jsonb)
  into v_storage_paths
  from queued;

  -- Z-239: apaga os dados do estudio de marca antes de remover a conta (o
  -- delete de auth.users derrubaria os registros por cascade e a contagem
  -- ficaria zerada). O rate limit por titular tambem sai para nao deixar chave
  -- orfa bloqueando um novo cadastro com o mesmo e-mail.
  delete from site_private.site_rate_limits
  where exists (
    select 1 from unnest(v_user_ids) as owner(uid)
    where site_private.site_rate_limits.key like '%:' || owner.uid::text
  );

  with studio as (
    delete from site_private.customer_moments where owner_id = any(v_user_ids) returning 1
  ) select count(*) into v_studio_rows from studio;
  with studio as (
    delete from site_private.customer_magazines where owner_id = any(v_user_ids) returning 1
  ) select v_studio_rows + count(*) into v_studio_rows from studio;
  with studio as (
    delete from site_private.customer_kits where owner_id = any(v_user_ids) returning 1
  ) select v_studio_rows + count(*) into v_studio_rows from studio;
  with studio as (
    delete from site_private.customer_mockups where owner_id = any(v_user_ids) returning 1
  ) select v_studio_rows + count(*) into v_studio_rows from studio;
  with studio as (
    delete from site_private.customer_brand_kits where owner_id = any(v_user_ids) returning 1
  ) select v_studio_rows + count(*) into v_studio_rows from studio;

  -- MG5: limpeza imediata da fila de orçamento, de contato e de ajuste, depois
  -- da anonimização (é ela que torna as entregas inelegíveis), sempre pelo
  -- núcleo existente — nunca por UPDATE próprio.
  foreach v_target_id in array v_quote_ids loop
    v_notifications := v_notifications + coalesce((site_private.cancel_ineligible_notification_backlog(
      'quote', v_target_id, 'erase_customer_data', 'apagamento a pedido do titular', interval '100 years'
    ) ->> 'cancelled')::integer, 0);
  end loop;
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
    'storagePathsToRemove', v_storage_paths,
    'studioRowsDeleted', v_studio_rows
  );
end;
$function$
