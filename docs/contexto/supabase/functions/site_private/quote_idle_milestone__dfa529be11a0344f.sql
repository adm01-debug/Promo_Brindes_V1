CREATE OR REPLACE FUNCTION site_private.quote_idle_milestone(p_idle interval, p_status text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case
    when p_idle >= interval '15 days' then 3
    when p_idle >= interval '10 days' then 2
    when p_idle >= interval '24 hours' and p_status = 'new' then 1
    else 0
  end;
$function$
