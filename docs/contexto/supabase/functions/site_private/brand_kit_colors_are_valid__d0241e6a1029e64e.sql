CREATE OR REPLACE FUNCTION site_private.brand_kit_colors_are_valid(p_cores jsonb)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select
    jsonb_typeof(p_cores) = 'object'
    and pg_column_size(p_cores) <= 2048
    and not exists (
      select 1 from jsonb_object_keys(p_cores) as chave
      where chave not in ('paleta', 'principal', 'secundaria')
    )
    and coalesce(jsonb_typeof(p_cores -> 'paleta'), 'array') = 'array'
    and coalesce(jsonb_array_length(p_cores -> 'paleta'), 0) between 0 and 5
    and coalesce((
      select bool_and(jsonb_typeof(cor) = 'string' and (cor #>> '{}') ~ '^#[0-9A-Fa-f]{6}$')
      from jsonb_array_elements(coalesce(p_cores -> 'paleta', '[]'::jsonb)) as cor
    ), true)
    and coalesce(
      jsonb_typeof(p_cores -> 'principal') is null
      or jsonb_typeof(p_cores -> 'principal') = 'null'
      or (jsonb_typeof(p_cores -> 'principal') = 'string'
          and (p_cores ->> 'principal') ~ '^#[0-9A-Fa-f]{6}$'),
      true)
    and coalesce(
      jsonb_typeof(p_cores -> 'secundaria') is null
      or jsonb_typeof(p_cores -> 'secundaria') = 'null'
      or (jsonb_typeof(p_cores -> 'secundaria') = 'string'
          and (p_cores ->> 'secundaria') ~ '^#[0-9A-Fa-f]{6}$'),
      true);
$function$
