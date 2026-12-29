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
$function$
