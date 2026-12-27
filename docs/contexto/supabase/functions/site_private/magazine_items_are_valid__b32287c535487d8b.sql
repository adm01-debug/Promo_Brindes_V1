CREATE OR REPLACE FUNCTION site_private.magazine_items_are_valid(p_items jsonb)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select
    jsonb_typeof(p_items) = 'array'
    and jsonb_array_length(p_items) between 1 and 50
    and pg_column_size(p_items) <= 16384
    and not exists (
      select 1
      from jsonb_array_elements(p_items) as item
      where jsonb_typeof(item) <> 'object'
        or coalesce(item ->> 'id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
        or coalesce(item ->> 'q', '') !~ '^\d+$'
        or (item ->> 'q')::integer not between 1 and 999999
        or exists (
          select 1 from jsonb_object_keys(item) as chave
          where chave not in ('id', 'q', 'v', 'c', 'd', 'k', 'kn', 'kq', 'ku')
        )
        or (item ? 'v' and (jsonb_typeof(item -> 'v') <> 'string' or length(item ->> 'v') > 100))
        or (item ? 'c' and (jsonb_typeof(item -> 'c') <> 'string' or length(item ->> 'c') > 100))
        or (item ? 'd' and item ->> 'd' <> 'alternative')
        or (item ? 'k' and (jsonb_typeof(item -> 'k') <> 'string' or length(item ->> 'k') > 100))
        or (item ? 'kn' and (jsonb_typeof(item -> 'kn') <> 'string' or length(item ->> 'kn') > 100))
        or (item ? 'kq' and jsonb_typeof(item -> 'kq') <> 'number')
        or (item ? 'ku' and jsonb_typeof(item -> 'ku') <> 'number')
    );
$function$
