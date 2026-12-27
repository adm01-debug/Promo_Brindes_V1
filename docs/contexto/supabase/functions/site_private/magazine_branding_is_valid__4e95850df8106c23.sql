CREATE OR REPLACE FUNCTION site_private.magazine_branding_is_valid(p_branding jsonb)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select
    jsonb_typeof(p_branding) = 'object'
    and pg_column_size(p_branding) <= 2048
    and not exists (
      select 1 from jsonb_object_keys(p_branding) as chave
      where chave not in ('marca', 'paleta', 'principal', 'secundaria')
    )
    and coalesce(
      jsonb_typeof(p_branding -> 'marca') is null
      or jsonb_typeof(p_branding -> 'marca') = 'null'
      or (jsonb_typeof(p_branding -> 'marca') = 'string' and length(p_branding ->> 'marca') <= 80),
      true)
    and site_private.brand_kit_colors_are_valid(p_branding - 'marca');
$function$
