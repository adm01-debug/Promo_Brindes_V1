CREATE OR REPLACE FUNCTION public.client_errors_since(p_minutes integer DEFAULT 60)
 RETURNS TABLE(error_class text, route text, total bigint, last_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'site_private'
AS $function$
  select c.error_class, c.route, count(*)::bigint, max(c.occurred_at)
    from site_private.client_errors c
   where c.occurred_at >= now() - make_interval(mins => greatest(coalesce(p_minutes, 60), 1))
   group by c.error_class, c.route
   order by count(*) desc;
$function$
