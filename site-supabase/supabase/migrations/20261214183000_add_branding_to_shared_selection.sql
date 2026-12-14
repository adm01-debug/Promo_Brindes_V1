-- Z-243: a marca da conta viaja com o link compartilhado, para a revista que
-- quem recebeu o link abre nascer com o nome e as cores de quem enviou.
-- Aplicar exclusivamente no Supabase isolado xlzmclcjdncjfdrjxclt.

alter table site_private.shared_selections
  add column if not exists branding jsonb;

alter table site_private.shared_selections
  drop constraint if exists shared_selections_branding_shape;
alter table site_private.shared_selections
  add constraint shared_selections_branding_shape
  check (branding is null
    or (pg_catalog.jsonb_typeof(branding) = 'object' and pg_catalog.pg_column_size(branding) <= 2048));

-- O validador de marca da revista e fechado para site_api; esta funcao roda como
-- dona e devolve a marca normalizada (ou nula quando nao ha nada a mostrar).
create or replace function site_private.normalize_shared_selection_branding(p_branding jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare v_branding jsonb;
begin
  if p_branding is null or pg_catalog.jsonb_typeof(p_branding) = 'null' then
    return null;
  end if;
  if pg_catalog.jsonb_typeof(p_branding) <> 'object'
    or not site_private.magazine_branding_is_valid(p_branding) then
    raise exception using errcode = '22023', message = 'invalid_shared_selection_branding';
  end if;
  v_branding := p_branding - 'marca';
  if pg_catalog.length(pg_catalog.btrim(coalesce(p_branding ->> 'marca', ''))) between 1 and 80 then
    v_branding := v_branding || pg_catalog.jsonb_build_object('marca', pg_catalog.btrim(p_branding ->> 'marca'));
  end if;
  if v_branding = '{}'::jsonb then
    return null;
  end if;
  return v_branding;
end;
$$;

comment on function site_private.normalize_shared_selection_branding(jsonb) is
  'Z-243: normaliza a marca que acompanha um link compartilhado (nome ate 80 caracteres e a mesma paleta do kit, ate 2 kB); marca vazia vira ausencia.';

revoke all on function site_private.normalize_shared_selection_branding(jsonb) from public, anon, authenticated;
grant execute on function site_private.normalize_shared_selection_branding(jsonb) to site_api, service_role;

create or replace function public.create_site_shared_selection(
  p_items jsonb, p_management_token_hash text, p_identifier_hash text, p_branding jsonb default null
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

  v_branding := site_private.normalize_shared_selection_branding(p_branding);

  insert into site_private.shared_selection_rate_limits as bucket (identifier_hash, window_started_at, request_count, updated_at)
  values (p_identifier_hash, now(), 1, now())
  on conflict (identifier_hash) do update
  set request_count = case when bucket.window_started_at <= now() - interval '1 hour' then 1 else bucket.request_count + 1 end,
      window_started_at = case when bucket.window_started_at <= now() - interval '1 hour' then now() else bucket.window_started_at end,
      updated_at = now()
  returning request_count into v_count;
  if v_count > 12 then raise exception using errcode = 'P0001', message = 'shared_selection_rate_limit_exceeded'; end if;

  insert into site_private.shared_selections (management_token_hash, items, branding)
  values (p_management_token_hash, v_clean_items, v_branding) returning token into v_token;
  return pg_catalog.jsonb_build_object('token', v_token, 'expiresAt', now() + interval '30 days');
end;
$$;

-- A assinatura de tres argumentos some para nao existir caminho que descarte a marca.
drop function if exists public.create_site_shared_selection(jsonb, text, text);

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
      'branding', selection.branding
    )
  into v_result from site_private.shared_selections selection
  where selection.token = p_token and selection.revoked_at is null and selection.expires_at > now();
  return v_result;
end;
$$;

comment on function public.create_site_shared_selection(jsonb, text, text, jsonb) is
  'Z-243: cria o link revogavel de uma selecao (1 a 50 referencias) e guarda a marca da revista que o acompanha, com limite de 12 links por hora por solicitante.';

revoke all on function public.create_site_shared_selection(jsonb, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.create_site_shared_selection(jsonb, text, text, jsonb) to site_api, service_role;
revoke all on function public.get_site_shared_selection(uuid, text) from public, anon, authenticated;
grant execute on function public.get_site_shared_selection(uuid, text) to site_api, service_role;