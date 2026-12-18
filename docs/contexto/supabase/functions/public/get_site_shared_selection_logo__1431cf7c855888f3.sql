CREATE OR REPLACE FUNCTION public.get_site_shared_selection_logo(p_token uuid, p_identifier_hash text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
