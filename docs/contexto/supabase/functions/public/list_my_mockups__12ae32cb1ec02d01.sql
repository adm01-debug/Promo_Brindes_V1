CREATE OR REPLACE FUNCTION public.list_my_mockups()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
