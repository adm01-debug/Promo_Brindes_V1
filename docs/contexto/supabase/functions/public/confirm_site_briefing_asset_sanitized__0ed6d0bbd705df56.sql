CREATE OR REPLACE FUNCTION public.confirm_site_briefing_asset_sanitized(p_id uuid, p_storage_path text, p_mime_type text, p_sanitized_size_bytes integer)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_verified_at timestamptz;
begin
  if p_sanitized_size_bytes is null or p_sanitized_size_bytes < 1 then
    raise exception using errcode = '22023', message = 'invalid_briefing_asset_verification';
  end if;

  update site_private.customer_briefing_assets asset
  set size_bytes = p_sanitized_size_bytes,
      verified_at = coalesce(asset.verified_at, now())
  where asset.id = p_id
    and asset.storage_bucket = 'customer-briefing-assets'
    and asset.storage_path = p_storage_path
    and asset.mime_type = p_mime_type
    -- A limpeza so remove bytes. Tamanho maior que o reservado e sinal de
    -- chamador errado, nao de anexo valido.
    and p_sanitized_size_bytes <= asset.size_bytes
    and asset.quote_request_id is null
    and asset.expires_at > now()
    and exists (
      select 1
      from storage.objects object
      where object.bucket_id = asset.storage_bucket
        and object.name = asset.storage_path
        and coalesce(object.metadata ->> 'mimetype', '') = asset.mime_type
        and coalesce(object.metadata ->> 'size', '') ~ '^[1-9][0-9]{0,7}$'
        -- Confere o objeto como ele esta AGORA, depois da regravacao: o
        -- tamanho no Storage tem de ser o do arquivo limpo.
        and (object.metadata ->> 'size')::integer = p_sanitized_size_bytes
    )
  returning asset.verified_at into v_verified_at;

  if v_verified_at is null then
    raise exception using errcode = 'P0001', message = 'briefing_asset_verification_conflict';
  end if;
  return v_verified_at;
exception when invalid_text_representation or numeric_value_out_of_range then
  raise exception using errcode = '22023', message = 'invalid_briefing_asset_verification';
end;
$function$
