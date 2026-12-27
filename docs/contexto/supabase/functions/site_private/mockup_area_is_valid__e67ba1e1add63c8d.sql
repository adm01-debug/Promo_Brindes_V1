CREATE OR REPLACE FUNCTION site_private.mockup_area_is_valid(p_area jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare
  v_key text;
  v_num numeric;
begin
  if p_area is null or jsonb_typeof(p_area) <> 'object' then
    return false;
  end if;
  if octet_length(p_area::text) > 1024 then
    return false;
  end if;
  for v_key in select jsonb_object_keys(p_area) loop
    if v_key not in ('x', 'y', 'w', 'h', 'rotacao', 'superficie') then
      return false;
    end if;
  end loop;
  foreach v_key in array array['x', 'y', 'w', 'h'] loop
    if not (p_area ? v_key) or jsonb_typeof(p_area -> v_key) <> 'number' then
      return false;
    end if;
    v_num := (p_area ->> v_key)::numeric;
    if v_num < 0 or v_num > 100 then
      return false;
    end if;
  end loop;
  if (p_area ->> 'w')::numeric <= 0 or (p_area ->> 'h')::numeric <= 0 then
    return false;
  end if;
  if p_area ? 'rotacao' then
    if jsonb_typeof(p_area -> 'rotacao') <> 'number' then
      return false;
    end if;
    v_num := (p_area ->> 'rotacao')::numeric;
    if v_num < -360 or v_num > 360 then
      return false;
    end if;
  end if;
  if p_area ? 'superficie'
    and p_area ->> 'superficie' not in ('plana', 'curva', 'tecido', 'irregular') then
    return false;
  end if;
  return true;
end;
$function$
