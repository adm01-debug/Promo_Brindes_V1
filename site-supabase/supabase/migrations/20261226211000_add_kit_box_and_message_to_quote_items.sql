-- Z-174 (segunda metade): a caixa escolhida, o recado que vai dentro dela e o
-- pedido de embalagem personalizada eram montados na tela de kit, validados na
-- funcao serverless (api/_lib/schemas/lead.ts e api/_lib/contracts.ts) e
-- enviados no payload da RPC, mas nenhuma coluna os guardava. Os consumidores
-- ja existiam e imprimiam os tres campos (api/_lib/notificationProviders.ts e
-- api/_lib/commercialTeamAlerts.ts): esperavam um dado que nunca chegava.
-- Esta migration fecha o caminho: colunas, gravacao, leitura e apagamento.

alter table site_private.quote_items
  add column if not exists kit_box_name_snapshot text,
  add column if not exists kit_message_snapshot text,
  add column if not exists kit_custom_packaging_snapshot boolean not null default false;

do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'site_private.quote_items'::regclass
      and conname = 'quote_items_kit_box_name_length_check'
  ) then
    alter table site_private.quote_items
      add constraint quote_items_kit_box_name_length_check
      check (kit_box_name_snapshot is null or char_length(kit_box_name_snapshot) between 1 and 60);
  end if;
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'site_private.quote_items'::regclass
      and conname = 'quote_items_kit_message_length_check'
  ) then
    alter table site_private.quote_items
      add constraint quote_items_kit_message_length_check
      check (kit_message_snapshot is null or char_length(kit_message_snapshot) between 1 and 140);
  end if;
end
$$;

comment on column site_private.quote_items.kit_box_name_snapshot is
  'Z-174: nome da caixa escolhida no montador de kit, como o catalogo de caixas a publicou. Nulo em item avulso.';
comment on column site_private.quote_items.kit_message_snapshot is
  'Z-174: recado que o cliente escreveu para ir dentro da caixa. Texto livre do titular: o apagamento LGPD o anonimiza.';
comment on column site_private.quote_items.kit_custom_packaging_snapshot is
  'Z-174: o cliente pediu embalagem personalizada a combinar com o comercial.';

-- Gravacao: a RPC publica passa a ler os tres campos do payload, valida-los com
-- o mesmo teto da funcao serverless e grava-los no item. Copia fiel da versao em
-- 20261209180000_add_privacy_notice_versions.sql com essas adicoes.
create or replace function public.create_site_quote_request(p_payload jsonb, p_request_meta jsonb)
returns jsonb
language plpgsql
set search_path to ''
as $$
declare
  v_request_id uuid;
  v_existing_hash text;
  v_request_hash text := p_request_meta ->> 'requestHash';
  v_client_request_id text := p_payload ->> 'clientRequestId';
  v_item record;
  v_decision_group text;
  v_kit_group_id uuid;
  v_kit_name text;
  v_kit_quantity integer;
  v_units_per_kit integer;
  v_kit_box_name text;
  v_kit_message text;
  v_kit_custom_packaging boolean;
begin
  if p_payload ->> 'source' <> 'site-promo-brindes'
    or coalesce((p_payload #>> '{consent,accepted}')::boolean, false) is not true
    or not exists (
      select 1 from site_private.privacy_notice_versions v
      where v.version = p_payload #>> '{consent,noticeVersion}'
        and (v.accepted_until is null or v.accepted_until > now())
    )
    or jsonb_typeof(p_payload -> 'items') <> 'array'
    or jsonb_array_length(p_payload -> 'items') not between 1 and 50
    or coalesce(v_client_request_id, '') !~ '^[a-zA-Z0-9][a-zA-Z0-9:._-]{7,99}$'
    or coalesce(v_request_hash, '') !~ '^[0-9a-f]{64}$'
    or coalesce(p_request_meta ->> 'identifierHash', '') !~ '^[0-9a-f]{64}$' then
    raise exception using errcode = '22023', message = 'invalid_quote_payload';
  end if;

  select id, request_hash into v_request_id, v_existing_hash
  from site_private.quote_requests where client_request_id = v_client_request_id;
  if v_request_id is not null then
    if v_existing_hash <> v_request_hash then raise exception using errcode = 'P0001', message = 'client_request_id_conflict'; end if;
    return jsonb_build_object('requestId', v_request_id, 'duplicate', true);
  end if;

  perform site_private.consume_rate_limit('quote', p_request_meta ->> 'identifierHash', 5, interval '15 minutes');

  insert into site_private.quote_requests (
    client_request_id, request_hash, source, contact_name, company, email, phone,
    city, desired_deadline, notes, page_url, client_submitted_at, request_metadata
  ) values (
    v_client_request_id, v_request_hash, p_payload ->> 'source',
    p_payload #>> '{contact,name}', p_payload #>> '{contact,company}', lower(p_payload #>> '{contact,email}'), p_payload #>> '{contact,phone}',
    nullif(p_payload #>> '{contact,city}', ''), nullif(p_payload #>> '{contact,deadline}', '')::date, nullif(p_payload #>> '{contact,notes}', ''),
    nullif(p_payload ->> 'pageUrl', ''), (p_payload ->> 'submittedAt')::timestamptz,
    p_request_meta - 'identifierHash' - 'requestHash'
  ) on conflict (client_request_id) do nothing returning id into v_request_id;

  if v_request_id is null then
    select id, request_hash into v_request_id, v_existing_hash from site_private.quote_requests where client_request_id = v_client_request_id;
    if v_existing_hash <> v_request_hash then raise exception using errcode = 'P0001', message = 'client_request_id_conflict'; end if;
    return jsonb_build_object('requestId', v_request_id, 'duplicate', true);
  end if;

  for v_item in select item.value, item.ordinality from jsonb_array_elements(p_payload -> 'items') with ordinality as item(value, ordinality)
  loop
    v_decision_group := coalesce(nullif(v_item.value ->> 'decisionGroup', ''), 'primary');
    if v_decision_group not in ('primary', 'alternative') then
      raise exception using errcode = '22023', message = 'invalid_item_decision_group';
    end if;

    if v_item.value ? 'kitGroupId' then
      if not (v_item.value ?& array['kitGroupId', 'kitName', 'kitQuantity', 'unitsPerKit']) then
        raise exception using errcode = '22023', message = 'invalid_kit_composition';
      end if;
      begin
        v_kit_group_id := (v_item.value ->> 'kitGroupId')::uuid;
        v_kit_name := btrim(v_item.value ->> 'kitName');
        v_kit_quantity := (v_item.value ->> 'kitQuantity')::integer;
        v_units_per_kit := (v_item.value ->> 'unitsPerKit')::integer;
        -- Z-174: opcionais. Ausentes no payload antigo, nunca obrigatorios.
        v_kit_box_name := nullif(btrim(coalesce(v_item.value ->> 'kitBoxName', '')), '');
        v_kit_message := nullif(btrim(coalesce(v_item.value ->> 'kitMessage', '')), '');
        v_kit_custom_packaging := coalesce((v_item.value ->> 'kitCustomPackaging')::boolean, false);
      exception when others then
        raise exception using errcode = '22023', message = 'invalid_kit_composition';
      end;
      if length(v_kit_name) not between 1 and 100
        or v_kit_quantity not between 1 and 999999
        or v_units_per_kit not between 1 and 100
        or (v_item.value ->> 'quantity')::integer <> v_kit_quantity * v_units_per_kit
        or (v_kit_box_name is not null and char_length(v_kit_box_name) > 60)
        or (v_kit_message is not null and char_length(v_kit_message) > 140) then
        raise exception using errcode = '22023', message = 'invalid_kit_composition';
      end if;
    else
      if v_item.value ?| array['kitName', 'kitQuantity', 'unitsPerKit', 'kitBoxName', 'kitMessage', 'kitCustomPackaging'] then
        raise exception using errcode = '22023', message = 'invalid_kit_composition';
      end if;
      v_kit_group_id := null;
      v_kit_name := null;
      v_kit_quantity := null;
      v_units_per_kit := null;
      v_kit_box_name := null;
      v_kit_message := null;
      v_kit_custom_packaging := false;
    end if;

    insert into site_private.quote_items (
      quote_request_id, position, source_product_id, item_key, product_slug,
      product_name_snapshot, sku_snapshot, image_url_snapshot, quantity,
      minimum_quantity_snapshot, variant_id_snapshot, color_name_snapshot, color_hex_snapshot,
      decision_group_snapshot, kit_group_id, kit_name_snapshot, kit_quantity_snapshot, units_per_kit_snapshot,
      kit_box_name_snapshot, kit_message_snapshot, kit_custom_packaging_snapshot
    ) values (
      v_request_id, v_item.ordinality, v_item.value ->> 'productId', v_item.value ->> 'key', v_item.value ->> 'slug',
      v_item.value ->> 'name', v_item.value ->> 'sku', nullif(v_item.value ->> 'imageUrl', ''),
      (v_item.value ->> 'quantity')::integer, (v_item.value ->> 'minQuantity')::integer,
      nullif(v_item.value ->> 'variantId', ''), nullif(v_item.value ->> 'colorName', ''), nullif(v_item.value ->> 'colorHex', ''),
      v_decision_group, v_kit_group_id, v_kit_name, v_kit_quantity, v_units_per_kit,
      v_kit_box_name, v_kit_message, v_kit_custom_packaging
    );
  end loop;

  if exists (
    select 1
    from site_private.quote_items item
    where item.quote_request_id = v_request_id and item.kit_group_id is not null
    group by item.kit_group_id
    having count(*) < 2
      or count(distinct item.kit_name_snapshot) <> 1
      or count(distinct item.kit_quantity_snapshot) <> 1
      -- Z-174: caixa, recado e embalagem sao do kit inteiro, nao de cada
      -- componente. Divergiu entre componentes do mesmo grupo, o payload foi
      -- adulterado no caminho.
      or count(distinct coalesce(item.kit_box_name_snapshot, '')) <> 1
      or count(distinct coalesce(item.kit_message_snapshot, '')) <> 1
      or count(distinct item.kit_custom_packaging_snapshot) <> 1
  ) then
    raise exception using errcode = '22023', message = 'invalid_kit_composition';
  end if;

  insert into site_private.consent_receipts (request_kind, quote_request_id, accepted, notice_version, client_accepted_at)
  values ('quote', v_request_id, true, p_payload #>> '{consent,noticeVersion}', (p_payload #>> '{consent,acceptedAt}')::timestamptz);
  return jsonb_build_object('requestId', v_request_id, 'duplicate', false);
end;
$$;

-- Leitura 1: a confirmacao do cliente. api/notifications.ts ja le kitBoxName,
-- kitMessage e kitCustomPackaging, e api/_lib/notificationProviders.ts ja
-- imprime "Mensagem na caixa", "caixa X" e "embalagem personalizada a
-- combinar". Faltava o payload trazer os campos.
create or replace function site_private.quote_notification_payload(p_delivery_id uuid)
returns jsonb
language sql
set search_path to ''
as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'id', delivery.id,
    'leaseToken', delivery.lease_token,
    'existingProvider', delivery.provider,
    'existingProviderMessageId', delivery.provider_message_id,
    'requestId', request.id,
    'channel', delivery.channel,
    'attempt', delivery.attempts,
    'protocol', request.protocol,
    'recipientEmail', request.email,
    'recipientPhone', request.phone,
    'contactName', request.contact_name,
    'company', request.company,
    'submittedAt', request.client_submitted_at,
    'desiredDeadline', request.desired_deadline,
    'campaign', case when jsonb_typeof(request.request_metadata -> 'campaign') = 'object'
      then request.request_metadata -> 'campaign' else null end,
    'briefing', case when jsonb_typeof(request.request_metadata -> 'briefing') = 'object'
      then request.request_metadata -> 'briefing' else null end,
    'items', coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'name', item.product_name_snapshot,
        'sku', item.sku_snapshot,
        'quantity', item.quantity,
        'colorName', item.color_name_snapshot,
        'decisionGroup', item.decision_group_snapshot,
        'kitGroupId', item.kit_group_id,
        'kitName', item.kit_name_snapshot,
        'kitQuantity', item.kit_quantity_snapshot,
        'unitsPerKit', item.units_per_kit_snapshot,
        'kitBoxName', item.kit_box_name_snapshot,
        'kitMessage', item.kit_message_snapshot,
        'kitCustomPackaging', nullif(item.kit_custom_packaging_snapshot, false)
      )) order by item.position)
      from site_private.quote_items item
      where item.quote_request_id = request.id
    ), '[]'::jsonb)
  ))
  from site_private.notification_deliveries delivery
  join site_private.quote_requests request on request.id = delivery.request_id
  where delivery.id = p_delivery_id
    and delivery.request_kind = 'quote'
    and delivery.audience = 'customer';
$$;

-- Leitura 2: o alerta do comercial. Quem vai orcar precisa saber a caixa e se o
-- cliente pediu embalagem personalizada. O TEXTO do recado fica fora de
-- proposito: o destino do alerta e um webhook fora do banco isolado, onde
-- erase_customer_data nao alcanca, e a minimizacao de 20261117010000 manda
-- deixar todo texto livre do titular fora deste envelope. Vai so o ponteiro
-- (kitHasMessage); o comercial le o recado no back-office, como ja faz com a
-- mensagem do contato e com o texto do ajuste.
create or replace function site_private.commercial_team_alert_payload(p_delivery_id uuid)
returns jsonb
language sql
set search_path to ''
as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'id', delivery.id,
    'leaseToken', delivery.lease_token,
    'existingProvider', delivery.provider,
    'existingProviderMessageId', delivery.provider_message_id,
    'requestId', request.id,
    'attempt', delivery.attempts,
    'protocol', request.protocol,
    'recipientEmail', request.email,
    'recipientPhone', request.phone,
    'contactName', request.contact_name,
    'company', request.company,
    'submittedAt', request.client_submitted_at,
    'desiredDeadline', request.desired_deadline,
    'items', coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'name', item.product_name_snapshot,
        'sku', item.sku_snapshot,
        'quantity', item.quantity,
        'colorName', item.color_name_snapshot,
        'kitBoxName', item.kit_box_name_snapshot,
        'kitHasMessage', nullif(item.kit_message_snapshot is not null, false),
        'kitCustomPackaging', nullif(item.kit_custom_packaging_snapshot, false)
      )) order by item.position)
      from site_private.quote_items item
      where item.quote_request_id = request.id
    ), '[]'::jsonb)
  ))
  from site_private.notification_deliveries delivery
  join site_private.quote_requests request on request.id = delivery.request_id
  where delivery.id = p_delivery_id
    and delivery.request_kind = 'quote'
    and delivery.audience = 'commercial_team';
$$;

-- Apagamento LGPD: o recado da caixa entra na anonimizacao junto do nome do kit.
-- Copia fiel da versao em 20261212000000_add_brand_studio_tables.sql com essa
-- unica adicao.
CREATE OR REPLACE FUNCTION public.erase_customer_data(p_email text, p_user_id uuid DEFAULT NULL::uuid)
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
$function$;

-- Leitura 3: a area do cliente. Quem acompanha o proprio orcamento ve a caixa,
-- o recado e o pedido de embalagem que escolheu.
CREATE OR REPLACE FUNCTION public.get_my_quote_request(p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_request site_private.quote_requests%rowtype;
  v_items jsonb;
  v_events jsonb;
  v_proposals jsonb;
  v_assets jsonb;
begin
  if v_user_id is null then raise exception using errcode = '42501', message = 'authentication_required'; end if;
  select * into v_request from site_private.quote_requests request
  where request.id = p_request_id and request.customer_user_id = v_user_id and request.status <> 'spam';
  if not found then return null; end if;

  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
    'key', item.item_key, 'productId', item.source_product_id, 'slug', item.product_slug,
    'name', item.product_name_snapshot, 'sku', item.sku_snapshot, 'imageUrl', item.image_url_snapshot,
    'quantity', item.quantity, 'minQuantity', item.minimum_quantity_snapshot, 'variantId', item.variant_id_snapshot,
    'colorName', item.color_name_snapshot, 'colorHex', item.color_hex_snapshot,
    'decisionGroup', item.decision_group_snapshot, 'kitGroupId', item.kit_group_id,
    'kitName', item.kit_name_snapshot, 'kitQuantity', item.kit_quantity_snapshot,
    'unitsPerKit', item.units_per_kit_snapshot,
    'kitBoxName', item.kit_box_name_snapshot, 'kitMessage', item.kit_message_snapshot,
    'kitCustomPackaging', nullif(item.kit_custom_packaging_snapshot, false)
  )) order by item.position), '[]'::jsonb) into v_items
  from site_private.quote_items item where item.quote_request_id = v_request.id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', event.id, 'type', event.event_type, 'status', event.status, 'title', event.title,
    'description', event.description, 'createdAt', event.created_at
  ) order by event.sequence desc), '[]'::jsonb) into v_events
  from site_private.quote_request_events event where event.quote_request_id = v_request.id and event.audience = 'customer';

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', proposal.id, 'version', proposal.version, 'title', proposal.title, 'validUntil', proposal.valid_until,
    'publishedAt', proposal.published_at, 'isCurrent', proposal.superseded_at is null
  ) order by proposal.version desc), '[]'::jsonb) into v_proposals
  from site_private.proposal_documents proposal where proposal.quote_request_id = v_request.id and proposal.published_at is not null;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', asset.id, 'kind', asset.kind, 'name', asset.original_name,
    'mimeType', asset.mime_type, 'sizeBytes', asset.size_bytes,
    'createdAt', asset.created_at, 'expiresAt', asset.expires_at, 'path', asset.storage_path
  ) order by asset.created_at, asset.id), '[]'::jsonb) into v_assets
  from site_private.customer_briefing_assets asset
  where asset.quote_request_id = v_request.id
    and asset.customer_user_id = v_user_id
    and asset.expires_at > now()
    and asset.verified_at is not null;

  perform site_private.log_pii_read('quote_requests', v_user_id);

  return jsonb_build_object(
    'id', v_request.id, 'protocol', v_request.protocol, 'status', v_request.status,
    'createdAt', v_request.created_at, 'submittedAt', v_request.client_submitted_at, 'company', v_request.company,
    'contactName', v_request.contact_name, 'email', v_request.email, 'phone', v_request.phone, 'city', v_request.city,
    'desiredDeadline', v_request.desired_deadline, 'notes', v_request.notes,
    'campaign', v_request.request_metadata -> 'campaign', 'briefing', v_request.request_metadata -> 'briefing',
    'items', v_items, 'events', v_events, 'proposals', v_proposals, 'assets', v_assets
  );
end;
$function$;

-- Painel do comercial: o detalhe do pedido nao dizia que os itens formam um kit,
-- nem a caixa, nem o recado. Corpo identico ao de producao com os campos do kit a mais.
CREATE OR REPLACE FUNCTION public.get_site_quote_request(p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_operator site_private.commercial_operators := site_private.assert_site_operator();
  v_request site_private.quote_requests%rowtype;
  v_items jsonb;
  v_events jsonb;
  v_proposals jsonb;
  v_adjustments jsonb;
  v_allowed_statuses text[];
  v_audit jsonb;
begin
  if p_request_id is null then
    raise exception using errcode = '22023', message = 'request_id_required';
  end if;

  select * into v_request from site_private.quote_requests request where request.id = p_request_id;
  if not found then
    raise exception using errcode = 'P0002', message = 'quote_request_not_found';
  end if;

  perform site_private.log_pii_read('quote_requests', null, 1, v_request.id::text, 'operador');

  select coalesce(jsonb_agg(jsonb_build_object(
    'key', item.item_key, 'productId', item.source_product_id, 'slug', item.product_slug,
    'name', item.product_name_snapshot, 'sku', item.sku_snapshot, 'imageUrl', item.image_url_snapshot,
    'quantity', item.quantity, 'minQuantity', item.minimum_quantity_snapshot,
    'variantId', item.variant_id_snapshot, 'colorName', item.color_name_snapshot,
    'colorHex', item.color_hex_snapshot, 'decisionGroup', item.decision_group_snapshot,
    -- Z-174: sem isto o alerta mandava o comercial ler o recado numa tela que nao o mostrava.
    'kitGroupId', item.kit_group_id, 'kitName', item.kit_name_snapshot,
    'kitQuantity', item.kit_quantity_snapshot, 'unitsPerKit', item.units_per_kit_snapshot,
    'kitBoxName', item.kit_box_name_snapshot, 'kitMessage', item.kit_message_snapshot,
    'kitCustomPackaging', nullif(item.kit_custom_packaging_snapshot, false)
  ) order by item.position), '[]'::jsonb) into v_items
  from site_private.quote_items item where item.quote_request_id = v_request.id;

  -- Diferente de get_my_quote_request, o operador vê também a audiência interna.
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', event.id, 'type', event.event_type, 'status', event.status, 'title', event.title,
    'description', event.description, 'audience', event.audience, 'createdAt', event.created_at
  ) order by event.sequence desc), '[]'::jsonb) into v_events
  from site_private.quote_request_events event where event.quote_request_id = v_request.id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', proposal.id, 'version', proposal.version, 'title', proposal.title,
    'validUntil', proposal.valid_until, 'publishedAt', proposal.published_at,
    'supersededAt', proposal.superseded_at, 'isCurrent', proposal.superseded_at is null
  ) order by proposal.version desc), '[]'::jsonb) into v_proposals
  from site_private.proposal_documents proposal where proposal.quote_request_id = v_request.id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', adjustment.id, 'status', adjustment.status, 'message', adjustment.message,
    'createdAt', adjustment.created_at, 'updatedAt', adjustment.updated_at
  ) order by adjustment.created_at desc), '[]'::jsonb) into v_adjustments
  from site_private.quote_adjustment_requests adjustment
  where adjustment.quote_request_id = v_request.id;

  -- 'quoted' fica fora das opções avulsas: esse estágio promete uma proposta no portal
  -- e só `publish_site_quote_proposal` pode produzi-la (a RPC de status recusa).
  select coalesce(array_agg(transition.to_status order by transition.to_status), '{}'::text[])
  into v_allowed_statuses
  from site_private.status_transitions transition
  where transition.entity = 'quote_requests'
    and transition.from_status = v_request.status
    and transition.to_status <> 'quoted';

  select coalesce(jsonb_agg(jsonb_build_object(
    'action', log.action, 'actorLabel', log.actor_label, 'detail', log.detail, 'createdAt', log.created_at
  ) order by log.created_at desc), '[]'::jsonb) into v_audit
  from site_private.commercial_audit_log log where log.quote_request_id = v_request.id;

  return jsonb_build_object(
    'operator', v_operator.display_name,
    'id', v_request.id,
    'protocol', v_request.protocol,
    'status', v_request.status,
    'allowedStatuses', to_jsonb(v_allowed_statuses),
    'createdAt', v_request.created_at,
    'submittedAt', v_request.client_submitted_at,
    'contactName', v_request.contact_name,
    'company', v_request.company,
    'email', v_request.email,
    'phone', v_request.phone,
    'city', v_request.city,
    'desiredDeadline', v_request.desired_deadline,
    'notes', v_request.notes,
    'pageUrl', v_request.page_url,
    'isClaimed', v_request.customer_user_id is not null,
    'campaign', v_request.request_metadata -> 'campaign',
    'briefing', v_request.request_metadata -> 'briefing',
    'items', v_items,
    'events', v_events,
    'proposals', v_proposals,
    'adjustments', v_adjustments,
    'audit', v_audit
  );
end;
$function$;
