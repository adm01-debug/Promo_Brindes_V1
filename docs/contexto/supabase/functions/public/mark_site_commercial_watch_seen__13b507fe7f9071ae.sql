CREATE OR REPLACE FUNCTION public.mark_site_commercial_watch_seen(p_ids uuid[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_marked integer;
begin
  perform site_private.assert_site_operator();
  insert into site_private.quote_request_events (quote_request_id, event_type, title, audience)
  select request.id, 'commercial_watch_alert', 'Comercial avisado: o pedido espera uma decisao', 'internal'
  from site_private.quote_requests request
  where request.id = any(coalesce(p_ids, '{}'::uuid[]));
  get diagnostics v_marked = row_count;
  return v_marked;
end;
$function$
