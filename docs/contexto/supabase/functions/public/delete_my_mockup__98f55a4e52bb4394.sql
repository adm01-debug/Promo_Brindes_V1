CREATE OR REPLACE FUNCTION public.delete_my_mockup(p_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
