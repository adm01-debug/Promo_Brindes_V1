CREATE OR REPLACE FUNCTION site_private.moment_title_is_valid(p_titulo text)
 RETURNS boolean
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare
  v_titulo text := btrim(coalesce(p_titulo, ''));
begin
  if length(v_titulo) < 1 or length(v_titulo) > 100 then
    return false;
  end if;
  -- Caracteres de controle (newline, tab, DEL) quebrariam a lista e o .ics.
  if v_titulo ~ '[\u0000-\u001F\u007F]' then
    return false;
  end if;
  return true;
end;
$function$
