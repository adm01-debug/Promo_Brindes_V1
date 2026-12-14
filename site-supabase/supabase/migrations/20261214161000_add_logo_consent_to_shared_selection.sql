-- Z-194: o logo da conta so aparece na revista publica quando quem compartilhou
-- marcou o consentimento explicito de uso da marca. O consentimento fica
-- registrado na propria selecao e o logo desaparece da revista assim que o
-- consentimento do kit de marca for revogado. Aplicar exclusivamente no
-- Supabase isolado xlzmclcjdncjfdrjxclt.

alter table site_private.shared_selections
  add column if not exists logo_consent_at timestamptz;

comment on column site_private.shared_selections.logo_consent_at is
  'Z-194: instante em que quem compartilhou declarou ter direito de usar o logo na revista publica. Sem este registro o logo nao e exibido.';

-- O validador da revista nao conhece a chave do logo; esta variante parte dele
-- (nome e cores) e acrescenta apenas o identificador do arquivo.
create or replace function site_private.shared_selection_branding_is_valid(p_branding jsonb)
returns boolean
language sql
immutable
security invoker
set search_path = ''
as $$
  select
    jsonb_typeof(p_branding) = 'object'
    and not exists (
      select 1 from jsonb_object_keys(p_branding) as chave
      where chave not in ('marca', 'paleta', 'principal', 'secundaria', 'logo')
    )
    and coalesce(
      jsonb_typeof(p_branding -> 'logo') is null
      or jsonb_typeof(p_branding -> 'logo') = 'null'
      or (jsonb_typeof(p_branding -> 'logo') = 'string'
          and (p_branding ->> 'logo') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'),
      true)
    and site_private.magazine_branding_is_valid(p_branding - 'logo');
$$;

comment on function site_private.shared_selection_branding_is_valid(jsonb) is
  'Z-194: valida a marca que viaja no link, incluindo o identificador (uuid) do logotipo, mantendo o limite de 2 kB.';

revoke all on function site_private.shared_selection_branding_is_valid(jsonb) from public, anon, authenticated, service_role, site_api;

create or replace function site_private.normalize_shared_selection_branding(
  p_branding jsonb,
  p_logo_consent boolean default false
)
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
    or not site_private.shared_selection_branding_is_valid(p_branding) then
    raise exception using errcode = '22023', message = 'invalid_shared_selection_branding';
  end if;
  v_branding := p_branding - 'marca' - 'logo';
  if pg_catalog.length(pg_catalog.btrim(coalesce(p_branding ->> 'marca', ''))) between 1 and 80 then
    v_branding := v_branding || pg_catalog.jsonb_build_object('marca', pg_catalog.btrim(p_branding ->> 'marca'));
  end if;
  -- Sem consentimento explicito o logo nao viaja: a capa sai sem logotipo.
  if coalesce(p_logo_consent, false)
    and (p_branding ->> 'logo') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    v_branding := v_branding || pg_catalog.jsonb_build_object('logo', pg_catalog.lower(p_branding ->> 'logo'));
  end if;
  if v_branding = '{}'::jsonb then
    return null;
  end if;
  return v_branding;
end;
$$;

comment on function site_private.normalize_shared_selection_branding(jsonb, boolean) is
  'Z-194: normaliza a marca do link e mantem o logo apenas quando o consentimento de uso foi marcado.';

revoke all on function site_private.normalize_shared_selection_branding(jsonb, boolean) from public, anon, authenticated;
grant execute on function site_private.normalize_shared_selection_branding(jsonb, boolean) to site_api, service_role;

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

comment on function public.create_site_shared_selection(jsonb, text, text, jsonb, boolean) is
  'Z-194: cria o link revogavel de uma selecao (1 a 50 referencias), guarda a marca da revista e registra o consentimento de uso do logo. Limite de 12 links por hora por solicitante.';

-- As assinaturas anteriores somem para nao existir caminho que descarte o consentimento
-- (nem caminho ambiguo: 3 argumentos casaria com o default do 5o parametro).
drop function if exists public.create_site_shared_selection(jsonb, text, text);
drop function if exists public.create_site_shared_selection(jsonb, text, text, jsonb);
drop function if exists site_private.normalize_shared_selection_branding(jsonb);

revoke all on function public.create_site_shared_selection(jsonb, text, text, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.create_site_shared_selection(jsonb, text, text, jsonb, boolean) to site_api, service_role;

-- O caminho do arquivo so sai daqui quando o consumo do logo segue de pe:
-- selecao viva com consentimento registrado, arquivo do proprio titular, ainda
-- dentro da retencao e kit de marca com consentimento ativo.
create or replace function public.get_site_shared_selection_logo(p_token uuid, p_identifier_hash text)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_logo uuid;
  v_bucket text;
  v_path text;
begin
  perform site_private.consume_shared_selection_action_limit(p_identifier_hash, 180);

  select nullif(selection.branding ->> 'logo', '')::uuid
  into v_logo
  from site_private.shared_selections selection
  where selection.token = p_token
    and selection.revoked_at is null
    and selection.expires_at > now()
    and selection.logo_consent_at is not null;

  if v_logo is null then
    return null;
  end if;

  select asset.storage_bucket, asset.storage_path
  into v_bucket, v_path
  from site_private.customer_briefing_assets asset
  join site_private.customer_brand_kits kit
    on kit.logo_asset_id = asset.id
   and kit.owner_id = asset.customer_user_id
   and kit.consent_at is not null
  where asset.id = v_logo
    and asset.kind = 'logo'
    and asset.expires_at > now()
  limit 1;

  if v_path is null then
    return null;
  end if;

  return pg_catalog.jsonb_build_object('bucket', v_bucket, 'path', v_path);
end;
$$;

comment on function public.get_site_shared_selection_logo(uuid, text) is
  'Z-194: devolve bucket e caminho do logo autorizado de um link, ou nulo quando nao ha consentimento ou o arquivo saiu da retencao.';

revoke all on function public.get_site_shared_selection_logo(uuid, text) from public, anon, authenticated;
grant execute on function public.get_site_shared_selection_logo(uuid, text) to site_api, service_role;