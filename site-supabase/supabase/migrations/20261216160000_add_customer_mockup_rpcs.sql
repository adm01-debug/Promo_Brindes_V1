-- Z-247: galeria de mockups "ver com minha marca" na Area do Cliente.
--
-- site_private.customer_mockups existe desde a Z-239 (20261212) com RLS
-- forcada e grant so para service_role, mas nenhuma RPC a lia: o mockup
-- composto em canvas na Z-244/Z-245 morria no download do PNG. Esta
-- migration fecha a passagem do navegador para a conta, com o mesmo
-- contrato da Z-248/Z-249 (security definer, search_path vazio, e-mail
-- verificado, revoke all + grant execute so para authenticated).
--
-- Retencao da imagem: o bucket customer-briefing-assets tem o cron
-- (public.finalize_site_storage_retention) que apaga metadado com
-- expires_at <= now(). Para o mockup guardado nao perder a imagem em 30
-- dias, save_my_mockup estende expires_at do anexo para o mesmo horizonte
-- da revista digital (30 dias) contado da ultima vez que o mockup foi
-- visto na galeria, e delete_my_mockup enfileira o blob na
-- storage_deletion_queue antes de apagar a linha.

-- 1. Validador da area de gravacao (percentual da foto, modelo de
--    src/lib/mockup/compose.ts LogoArea). A imagem em si ja foi validada
--    por verify_briefing_asset_content ao subir; aqui so o recorte.
create or replace function site_private.mockup_area_is_valid(p_area jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_key text;
  v_num numeric;
begin
  if p_area is null or jsonb_typeof(p_area) <> 'object' then
    return false;
  end if;
  if octet_length(p_area::text) > 1024 then
    return false;
  end if;
  for v_key in select jsonb_object_keys(p_area) loop
    if v_key not in ('x', 'y', 'w', 'h', 'rotacao', 'superficie') then
      return false;
    end if;
  end loop;
  foreach v_key in array array['x', 'y', 'w', 'h'] loop
    if not (p_area ? v_key) or jsonb_typeof(p_area -> v_key) <> 'number' then
      return false;
    end if;
    v_num := (p_area ->> v_key)::numeric;
    if v_num < 0 or v_num > 100 then
      return false;
    end if;
  end loop;
  if (p_area ->> 'w')::numeric <= 0 or (p_area ->> 'h')::numeric <= 0 then
    return false;
  end if;
  if p_area ? 'rotacao' then
    if jsonb_typeof(p_area -> 'rotacao') <> 'number' then
      return false;
    end if;
    v_num := (p_area ->> 'rotacao')::numeric;
    if v_num < -360 or v_num > 360 then
      return false;
    end if;
  end if;
  if p_area ? 'superficie'
    and p_area ->> 'superficie' not in ('plana', 'curva', 'tecido', 'irregular') then
    return false;
  end if;
  return true;
end;
$$;

revoke all on function site_private.mockup_area_is_valid(jsonb) from public, anon, authenticated;

-- 2. Lista a galeria. Produto fora de linha: a RPC nao consulta o catalogo
--    (o site vive em outro projeto); devolve o SKU guardado e a tela marca
--    "produto indisponivel" quando a consulta publica nao responde. A
--    imagem continua na galeria (I11).
create or replace function public.list_my_mockups()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text := site_private.current_titular_verified_email();
  v_items jsonb;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'authentication_required';
  end if;
  if v_email is null or v_email = '' then
    raise exception using errcode = '42501', message = 'verified_email_required';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', mockup.id,
    'sku', mockup.sku,
    'area', mockup.area,
    'logoAssetId', mockup.logo_asset_id,
    'imageAssetId', mockup.image_asset_id,
    'imageUrl', (
      select asset.storage_path from site_private.customer_briefing_assets asset
      where asset.id = mockup.image_asset_id and asset.customer_user_id = v_user_id
    ),
    'imageAvailable', exists (
      select 1 from site_private.customer_briefing_assets asset
      where asset.id = mockup.image_asset_id
        and asset.customer_user_id = v_user_id
        and asset.expires_at > now()
    ),
    'createdAt', mockup.created_at
  ) order by mockup.created_at desc, mockup.id), '[]'::jsonb)
  into v_items
  from site_private.customer_mockups mockup
  where mockup.owner_id = v_user_id;

  return jsonb_build_object('items', v_items, 'limit', 50);
end;
$$;

-- 3. Guarda um mockup. p_id nulo cria; p_id preenchido regrava a area e o
--    logo do mockup do proprio titular (o "refazer com o logo novo", I16 —
--    o mockup antigo so muda quando a pessoa pede).
create or replace function public.save_my_mockup(
  p_sku text,
  p_area jsonb,
  p_image_asset_id uuid,
  p_logo_asset_id uuid default null,
  p_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text := site_private.current_titular_verified_email();
  v_count integer;
  v_mockup site_private.customer_mockups;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'authentication_required';
  end if;
  if v_email is null or v_email = '' then
    raise exception using errcode = '42501', message = 'verified_email_required';
  end if;
  if p_sku is null or length(btrim(p_sku)) not between 1 and 80 then
    raise exception using errcode = '22023', message = 'mockup_sku_invalid';
  end if;
  if not site_private.mockup_area_is_valid(p_area) then
    raise exception using errcode = '22023', message = 'mockup_area_invalid';
  end if;
  if p_image_asset_id is null or not exists (
    select 1 from site_private.customer_briefing_assets asset
    where asset.id = p_image_asset_id
      and asset.customer_user_id = v_user_id
      and asset.verified_at is not null
      and asset.expires_at > now()
  ) then
    raise exception using errcode = '22023', message = 'mockup_image_not_owned';
  end if;
  if p_logo_asset_id is not null and not exists (
    select 1 from site_private.customer_briefing_assets asset
    where asset.id = p_logo_asset_id
      and asset.customer_user_id = v_user_id
      and asset.kind = 'logo'
  ) then
    raise exception using errcode = '22023', message = 'mockup_logo_not_owned';
  end if;

  if p_id is null then
    select count(*) into v_count
    from site_private.customer_mockups mockup
    where mockup.owner_id = v_user_id;
    if v_count >= 50 then
      raise exception using errcode = 'P0001', message = 'mockup_limit_reached';
    end if;
    if not public.check_site_rate_limit('mockup-save:' || v_user_id::text, interval '1 hour', 60) then
      raise exception using errcode = 'P0001', message = 'mockup_rate_limited';
    end if;
    insert into site_private.customer_mockups (owner_id, sku, area, logo_asset_id, image_asset_id)
    values (v_user_id, btrim(p_sku), p_area, p_logo_asset_id, p_image_asset_id)
    returning * into v_mockup;
  else
    if not public.check_site_rate_limit('mockup-save:' || v_user_id::text, interval '1 hour', 60) then
      raise exception using errcode = 'P0001', message = 'mockup_rate_limited';
    end if;
    update site_private.customer_mockups mockup
    set sku = btrim(p_sku),
        area = p_area,
        logo_asset_id = p_logo_asset_id,
        image_asset_id = p_image_asset_id
    where mockup.id = p_id and mockup.owner_id = v_user_id
    returning * into v_mockup;
    if v_mockup.id is null then
      raise exception using errcode = '22023', message = 'mockup_id_invalid';
    end if;
  end if;

  -- A imagem guardada nao pode expirar enquanto o mockup existir.
  update site_private.customer_briefing_assets asset
  set expires_at = greatest(asset.expires_at, now() + interval '30 days')
  where asset.id = p_image_asset_id and asset.customer_user_id = v_user_id;

  return jsonb_build_object(
    'id', v_mockup.id,
    'sku', v_mockup.sku,
    'area', v_mockup.area,
    'logoAssetId', v_mockup.logo_asset_id,
    'imageAssetId', v_mockup.image_asset_id,
    'createdAt', v_mockup.created_at
  );
end;
$$;

-- 4. Apaga o mockup e enfileira o blob da imagem. O logo pertence ao kit da
--    marca e continua na biblioteca do titular.
create or replace function public.delete_my_mockup(p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text := site_private.current_titular_verified_email();
  v_mockup site_private.customer_mockups;
  v_asset site_private.customer_briefing_assets;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'authentication_required';
  end if;
  if v_email is null or v_email = '' then
    raise exception using errcode = '42501', message = 'verified_email_required';
  end if;
  if p_id is null then
    raise exception using errcode = '22023', message = 'mockup_id_invalid';
  end if;

  delete from site_private.customer_mockups mockup
  where mockup.id = p_id and mockup.owner_id = v_user_id
  returning * into v_mockup;
  if v_mockup.id is null then
    return false;
  end if;

  select * into v_asset
  from site_private.customer_briefing_assets asset
  where asset.id = v_mockup.image_asset_id and asset.customer_user_id = v_user_id;

  if v_asset.id is not null and not exists (
    select 1 from site_private.customer_mockups other
    where other.image_asset_id = v_asset.id
  ) and not exists (
    select 1 from site_private.customer_briefing_assets asset
    where asset.id = v_asset.id and asset.quote_request_id is not null
  ) then
    insert into site_private.storage_deletion_queue (bucket, object_path)
    values (v_asset.storage_bucket, v_asset.storage_path)
    on conflict (bucket, object_path) do nothing;
    delete from site_private.customer_briefing_assets asset where asset.id = v_asset.id;
  end if;

  return true;
end;
$$;

revoke all on function public.list_my_mockups() from public, anon, service_role, site_api;
revoke all on function public.save_my_mockup(text, jsonb, uuid, uuid, uuid) from public, anon, service_role, site_api;
revoke all on function public.delete_my_mockup(uuid) from public, anon, service_role, site_api;

grant execute on function public.list_my_mockups() to authenticated;
grant execute on function public.save_my_mockup(text, jsonb, uuid, uuid, uuid) to authenticated;
grant execute on function public.delete_my_mockup(uuid) to authenticated;

comment on function public.list_my_mockups() is
  'Z-247: mockups "ver com minha marca" do auth.uid(), do mais novo para o mais antigo, com o caminho da imagem no bucket privado. imageAvailable false quando a imagem saiu na retencao. Limite 50 por conta.';
comment on function public.save_my_mockup(text, jsonb, uuid, uuid, uuid) is
  'Z-247: cria (p_id nulo) ou regrava um mockup do auth.uid(). A imagem precisa ser anexo verificado do proprio titular; o logo, um anexo kind=logo. Estende expires_at da imagem por 30 dias para o cron de retencao nao apagar. 50 mockups por conta, 60 gravacoes por hora.';
comment on function public.delete_my_mockup(uuid) is
  'Z-247: apaga um mockup do auth.uid() e enfileira o blob da imagem na storage_deletion_queue. Devolve false quando o id nao pertence a conta. O logo do kit de marca continua na biblioteca.';
