CREATE OR REPLACE FUNCTION public.list_my_brand_kits()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid := auth.uid();
begin
  perform site_private.current_titular_verified_email();

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', kit.id,
        'nome', kit.nome,
        'cores', kit.cores,
        'logoAssetId', kit.logo_asset_id,
        'consentAt', kit.consent_at,
        'createdAt', kit.created_at,
        'updatedAt', kit.updated_at
      )
      order by kit.created_at desc, kit.id
    )
    from site_private.customer_brand_kits kit
    where kit.owner_id = v_user_id
  ), '[]'::jsonb);
end;
$function$
