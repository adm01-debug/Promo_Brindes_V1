CREATE OR REPLACE FUNCTION site_private.kit_identity_is_valid(p_identity jsonb)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select
    jsonb_typeof(p_identity) = 'object'
    and pg_column_size(p_identity) <= 1024
    and not exists (
      select 1 from jsonb_object_keys(p_identity) as chave
      where chave not in ('tag', 'cor', 'icone')
    )
    and coalesce(
      jsonb_typeof(p_identity -> 'tag') is null
      or jsonb_typeof(p_identity -> 'tag') = 'null'
      or (jsonb_typeof(p_identity -> 'tag') = 'string' and length(btrim(p_identity ->> 'tag')) <= 40),
      true)
    and coalesce(
      jsonb_typeof(p_identity -> 'cor') is null
      or jsonb_typeof(p_identity -> 'cor') = 'null'
      or (jsonb_typeof(p_identity -> 'cor') = 'string'
          and (p_identity ->> 'cor') ~ '^#[0-9A-Fa-f]{6}$'),
      true)
    and coalesce(
      jsonb_typeof(p_identity -> 'icone') is null
      or jsonb_typeof(p_identity -> 'icone') = 'null'
      or (jsonb_typeof(p_identity -> 'icone') = 'string'
          and (p_identity ->> 'icone') ~ '^[a-z0-9-]{1,40}$'),
      true);
$function$
