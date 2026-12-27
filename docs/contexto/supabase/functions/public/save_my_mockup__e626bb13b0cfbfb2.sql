CREATE OR REPLACE FUNCTION public.save_my_mockup(p_sku text, p_area jsonb, p_image_asset_id uuid, p_logo_asset_id uuid DEFAULT NULL::uuid, p_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
