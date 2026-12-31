CREATE OR REPLACE FUNCTION public.get_site_loss_reasons()
 RETURNS TABLE(slug text, label text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select r.slug, r.label
  from site_private.quote_loss_reasons r
  where r.is_active
  order by r.position;
$function$
