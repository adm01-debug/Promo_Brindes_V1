-- Desfazer das tres migrations da Z-174 (kit no banco) e da Z-210 (recado do ajuste):
--   20261218082000_add_kit_box_and_message_to_quote_items.sql
--   20261218090000_preserve_kit_message_in_selection_references.sql
--   20261229140000_approval_note.sql
-- Nao fica em migrations/: o db push e o db reset nao a aplicam.
-- O corpo das funcoes veio da estrutura real do banco (rascunho do conferente).
\set ON_ERROR_STOP on
BEGIN;
\set ON_ERROR_STOP on
BEGIN;
CREATE OR REPLACE FUNCTION public.approval_events_for_token(p_token uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_events jsonb;
  v_existe boolean;
begin
  select true into v_existe
  from site_private.shared_selections selection
  where selection.token = p_token
    and selection.revoked_at is null
    and selection.expires_at > now();
  if v_existe is not true then
    raise exception using errcode = 'P0002', message = 'unknown_selection';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'acao', event.acao,
    'nome', event.nome_opcional,
    'item', event.item_ref,
    'em', event.created_at
  ) order by event.created_at desc), '[]'::jsonb)
  into v_events
  from site_private.approval_events event
  where event.token = p_token;

  return jsonb_build_object('eventos', v_events);
end;
$function$;
CREATE OR REPLACE FUNCTION public.erase_customer_data(p_email text, p_user_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_email text := site_private.normalize_email(p_email);
  v_hash text := site_private.email_hash(p_email);
  v_protocol text := 'BL' || to_char(now() at time zone 'America/Sao_Paulo', 'YYMMDD') || '-'
    || upper(substr(md5(gen_random_uuid()::text), 1, 8));
  v_previous text;
  v_blocked_at timestamptz := now();
  v_user_ids uuid[];
  v_identities regclass := to_regclass('auth.identities');
  v_identity jsonb;
  v_result jsonb;
begin
  -- Dois pedidos da mesma pessoa ao mesmo tempo: o segundo espera e encontra tudo ja guardado.
  perform pg_advisory_xact_lock(hashtextextended('titular_block:' || coalesce(v_hash, ''), 0));
  perform set_config('site.titular_block_protocol', v_protocol, true);

  -- A conta e excluida no fim; tudo dela fica no cofre, menos senha e codigos de acesso.
  select coalesce(array_agg(conta.id), '{}'::uuid[]) into v_user_ids
  from auth.users conta
  where (lower(conta.email) = v_email
      or conta.id in (select profile.user_id from site_private.customer_profiles profile where profile.verified_email = v_email))
    and (p_user_id is null or conta.id = p_user_id);
  insert into site_private.customer_data_vault (protocol, source_table, operation, row_data, actor_user_id)
  select v_protocol, 'auth.users', 'SNAPSHOT', to_jsonb(conta) - array['encrypted_password', 'confirmation_token', 'recovery_token',
      'email_change_token_new', 'email_change_token_current', 'phone_change_token', 'reauthentication_token'], auth.uid()
  from auth.users conta where conta.id = any(v_user_ids);
  if v_identities is not null then
    execute format('insert into site_private.customer_data_vault (protocol, source_table, operation, row_data, actor_user_id)
      select $1, ''auth.identities'', ''SNAPSHOT'', to_jsonb(identidade), auth.uid() from %s identidade where identidade.user_id = any($2)', v_identities)
      using v_protocol, v_user_ids;
  end if;

  -- Quem ja tinha pedido antes: a data do pedido anterior e trocada a seguir, entao vai ao cofre.
  select to_jsonb(identidade) into v_identity
  from site_private.erased_customer_identities identidade where identidade.email_sha256 = v_hash;

  v_result := site_private.anonymize_customer_data(p_email, p_user_id);
  perform set_config('site.titular_block_protocol', '', true);

  -- Pedido repetido nao guarda linha nova: vale o protocolo que ja existe, o que leva aos dados.
  if exists (select 1 from site_private.customer_data_vault where protocol = v_protocol) then
    update site_private.erased_customer_identities set protocols = protocols || v_protocol where email_sha256 = v_hash;
  else
    select identidade.protocols[cardinality(identidade.protocols)] into v_previous
    from site_private.erased_customer_identities identidade where identidade.email_sha256 = v_hash;
    if v_previous is not null then
      v_protocol := v_previous;
      -- Repetir nao muda a data: vale a do pedido que bloqueou.
      v_blocked_at := (v_identity ->> 'erased_at')::timestamptz;
      update site_private.erased_customer_identities set erased_at = v_blocked_at where email_sha256 = v_hash;
    else
      -- Nada havia para guardar: o pedido fica registrado com protocolo proprio.
      update site_private.erased_customer_identities set protocols = array[v_protocol] where email_sha256 = v_hash;
    end if;
  end if;
  if v_identity is not null and v_previous is null then
    insert into site_private.customer_data_vault (protocol, source_table, operation, row_data, actor_user_id)
    values (v_protocol, 'erased_customer_identities', 'SNAPSHOT', v_identity, auth.uid());
  end if;

  update site_private.quote_request_events event
     set title = 'Dados bloqueados a pedido do titular (protocolo ' || v_protocol || ')'
    from site_private.customer_data_vault guardado
   where guardado.protocol = v_protocol and guardado.source_table = 'quote_requests'
     and event.quote_request_id = (guardado.row_data ->> 'id')::uuid
     and event.event_type = 'data_erased' and event.created_at = now();

  -- Nenhum arquivo e para remover: a lista antiga orientava a exclusao manual no Storage.
  return v_result || jsonb_build_object('protocol', v_protocol, 'blockedAt', v_blocked_at, 'storagePathsToRemove', '[]'::jsonb);
end;
$function$;
CREATE OR REPLACE FUNCTION public.record_approval_event(p_token uuid, p_acao text, p_nome_opcional text DEFAULT NULL::text, p_item_ref text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_nome text;
  v_saved_at timestamptz;
begin
  if p_acao is null or p_acao not in ('aprovo', 'quero-mudar', 'aprovo-com-ressalva') then
    raise exception using errcode = '22023', message = 'invalid_approval_action';
  end if;

  v_nome := nullif(
    btrim(regexp_replace(coalesce(p_nome_opcional, ''), '[[:cntrl:]]+', ' ', 'g')),
    ''
  );
  if v_nome is not null and char_length(v_nome) > 60 then
    raise exception using errcode = '22023', message = 'invalid_approval_name';
  end if;

  perform 1
  from site_private.shared_selections selection
  where selection.token = p_token
    and selection.revoked_at is null
    and selection.expires_at > now();

  if not found then
    raise exception using errcode = 'P0002', message = 'unknown_selection';
  end if;

  perform site_private.consume_rate_limit(
    'approval_event', encode(sha256(p_token::text::bytea), 'hex'), 20, interval '1 hour'
  );

  insert into site_private.approval_events (token, acao, nome_opcional, item_ref)
  values (
    p_token, p_acao, v_nome,
    case when p_item_ref ~ '^[a-z0-9][a-z0-9:-]{0,63}$' then p_item_ref else null end
  )
  returning created_at into v_saved_at;

  return jsonb_build_object('savedAt', v_saved_at);
end;
$function$;
CREATE OR REPLACE FUNCTION site_private.commercial_team_alert_payload(p_delivery_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO ''
AS $function$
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
    'city', request.city,
    'campaign', case when jsonb_typeof(request.request_metadata -> 'campaign') = 'object' then
      jsonb_strip_nulls(jsonb_build_object(
        'moment', request.request_metadata #> '{campaign,moment}',
        'audience', request.request_metadata #> '{campaign,audience}',
        'scale', request.request_metadata #> '{campaign,scale}',
        'mood', request.request_metadata #> '{campaign,mood}',
        'occasion', case when request.request_metadata #>> '{campaign,occasion,id}' is not null then jsonb_build_object(
          'name', replace(request.request_metadata #>> '{campaign,occasion,id}', '-', ' '),
          'date', request.request_metadata #> '{campaign,occasion,date}') end
      )) end,
    'briefing', case when jsonb_typeof(request.request_metadata -> 'briefing') = 'object'
      then (request.request_metadata -> 'briefing') - 'actionName' end,
    'hasFreeText', nullif(coalesce(btrim(request.notes), '') <> ''
      or coalesce(btrim(request.request_metadata #>> '{briefing,actionName}'), '') <> '', false),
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
$function$;
DROP FUNCTION IF EXISTS record_approval_event(uuid,text,text,text,text);
-- O original de record_approval_event(uuid,text,text,text) e o da 20261226214000:
revoke all on function public.record_approval_event(uuid, text, text, text) from public, anon, authenticated;
alter function public.record_approval_event(uuid, text, text, text) owner to postgres;
grant execute on function public.record_approval_event(uuid, text, text, text) to service_role, site_api;
alter table site_private.approval_events drop column if exists recado;
alter table site_private.quote_items
  drop column if exists kit_custom_packaging_snapshot,
  drop column if exists kit_message_snapshot,
  drop column if exists kit_box_name_snapshot;
COMMIT;
