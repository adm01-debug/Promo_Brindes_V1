CREATE OR REPLACE FUNCTION public.revoke_my_brand_kit_consent()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_brand_kits integer;
  v_mockups integer;
  v_storage_queued integer;
begin
  perform site_private.current_titular_verified_email();

  insert into site_private.subject_right_requests (subject_user_id, right_type)
  values (v_user_id, 'revoke_consent');

  with studio_assets as (
    select asset.storage_bucket as bucket, asset.storage_path as path
    from site_private.customer_briefing_assets asset
    where asset.customer_user_id = v_user_id
      and (
        exists (
          select 1 from site_private.customer_brand_kits kit
          where kit.owner_id = v_user_id and kit.logo_asset_id = asset.id
        )
        or exists (
          select 1 from site_private.customer_mockups mockup
          where mockup.owner_id = v_user_id
            and (mockup.logo_asset_id = asset.id or mockup.image_asset_id = asset.id)
        )
      )
  ), queued as (
    insert into site_private.storage_deletion_queue (bucket, object_path)
    select bucket, path from studio_assets
    on conflict (bucket, object_path) do update
      set queued_at = least(site_private.storage_deletion_queue.queued_at, excluded.queued_at)
    returning 1
  )
  select count(*) into v_storage_queued from queued;

  with removed as (
    delete from site_private.customer_mockups where owner_id = v_user_id returning 1
  ) select count(*) into v_mockups from removed;

  with removed as (
    delete from site_private.customer_brand_kits where owner_id = v_user_id returning 1
  ) select count(*) into v_brand_kits from removed;

  return jsonb_build_object(
    'brandKitsDeleted', v_brand_kits,
    'mockupsDeleted', v_mockups,
    'storagePathsQueued', v_storage_queued
  );
end;
$function$
