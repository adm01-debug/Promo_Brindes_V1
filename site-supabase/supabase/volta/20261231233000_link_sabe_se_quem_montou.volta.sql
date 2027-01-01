-- Volta de 20261231233000_link_sabe_se_quem_montou (Z-196).
-- A coluna created_with_account e aditiva e nada a le alem das duas RPCs abaixo;
-- deixar a coluna no lugar nao custa nada e evita que o historico dos links
-- existentes seja reescrito. A volta desfaz apenas as duas funcoes.

begin;

-- 1. Criacao volta a assinatura de 5 argumentos, sem o marcador.
drop function if exists public.create_site_shared_selection(jsonb, text, text, jsonb, boolean, boolean);

create or replace function public.create_site_shared_selection(
  p_items jsonb,
  p_management_token_hash text,
  p_identifier_hash text,
  p_branding jsonb default null,
  p_logo_consent boolean default false
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_clean_items jsonb;
  v_branding jsonb;
  v_token uuid;
  v_count integer;
begin
  if coalesce(p_management_token_hash, '') !~ '^[0-9a-f]{64}$'
    or coalesce(p_identifier_hash, '') !~ '^[0-9a-f]{64}$' then
    raise exception using errcode = '22023', message = 'invalid_shared_selection_payload';
  end if;
  begin
    v_clean_items := site_private.normalize_selection_references(p_items);
  exception when sqlstate '22023' then
    if sqlerrm = 'duplicate_selection_reference' then
      raise exception using errcode = '22023', message = 'duplicate_shared_selection_item';
    elsif sqlerrm = 'invalid_kit_reference_set' then
      raise exception using errcode = '22023', message = 'invalid_kit_reference_set';
    end if;
    raise exception using errcode = '22023', message = 'invalid_shared_selection_item';
  end;

  v_branding := site_private.normalize_shared_selection_branding(p_branding, p_logo_consent);

  insert into site_private.shared_selection_rate_limits as bucket (identifier_hash, window_started_at, request_count, updated_at)
  values (p_identifier_hash, now(), 1, now())
  on conflict (identifier_hash) do update
  set request_count = case when bucket.window_started_at <= now() - interval '1 hour' then 1 else bucket.request_count + 1 end,
      window_started_at = case when bucket.window_started_at <= now() - interval '1 hour' then now() else bucket.window_started_at end,
      updated_at = now()
  returning request_count into v_count;
  if v_count > 12 then raise exception using errcode = 'P0001', message = 'shared_selection_rate_limit_exceeded'; end if;

  insert into site_private.shared_selections (management_token_hash, items, branding, logo_consent_at)
  values (
    p_management_token_hash,
    v_clean_items,
    v_branding,
    case when v_branding ? 'logo' then now() else null end
  ) returning token into v_token;
  return pg_catalog.jsonb_build_object('token', v_token, 'expiresAt', now() + interval '30 days');
end;
$$;

revoke all on function public.create_site_shared_selection(jsonb, text, text, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.create_site_shared_selection(jsonb, text, text, jsonb, boolean) to site_api, service_role;

-- 2. Leitura volta sem criadoPelaConta.
create or replace function public.get_site_shared_selection(p_token uuid, p_identifier_hash text)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare v_result jsonb;
begin
  perform site_private.consume_shared_selection_action_limit(p_identifier_hash, 120);
  select pg_catalog.jsonb_build_object(
      'items', selection.items,
      'expiresAt', selection.expires_at,
      'createdAt', selection.created_at,
      'branding', selection.branding
    )
  into v_result from site_private.shared_selections selection
  where selection.token = p_token and selection.revoked_at is null and selection.expires_at > now();
  return v_result;
end;
$$;

revoke all on function public.get_site_shared_selection(uuid, text) from public, anon, authenticated;
grant execute on function public.get_site_shared_selection(uuid, text) to site_api, service_role;

-- 3. A conferencia da conta some com a volta; nada mais a chama.
begin;
do $$
begin
  if to_regprocedure('public.has_site_customer_session()') is not null then
    drop function public.has_site_customer_session();
  end if;
end
$$;
commit;
