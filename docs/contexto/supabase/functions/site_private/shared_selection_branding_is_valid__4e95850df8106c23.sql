CREATE OR REPLACE FUNCTION site_private.shared_selection_branding_is_valid(p_branding jsonb)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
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
$function$
