CREATE OR REPLACE FUNCTION public.increment_magazine_open(p_token text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_day text := to_char(timezone('America/Sao_Paulo', now()), 'YYYY-MM-DD');
begin
  if length(coalesce(p_token, '')) not between 10 and 160 then
    raise exception using errcode = '22023', message = 'invalid_magazine_token';
  end if;

  update site_private.customer_magazines
  set open_count = open_count + 1,
      last_open_at = now(),
      open_days = jsonb_set(
        coalesce(open_days, '{}'::jsonb),
        array[v_day],
        to_jsonb(coalesce((open_days ->> v_day)::int, 0) + 1),
        true
      ),
      updated_at = now()
  where selection_token = p_token
    and not archived;
end;
$function$
