CREATE OR REPLACE FUNCTION public.mark_site_quotes_reminded(p_ids uuid[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_marked integer;
begin
  insert into site_private.quote_request_events (quote_request_id, event_type, title, audience)
  select request.id, 'followup_reminder', 'Lembrete enviado ao comercial: pedido sem andamento', 'internal'
  from site_private.quote_requests request
  where request.id = any(coalesce(p_ids, '{}'::uuid[]))
    and request.status in ('new', 'triaged', 'in_progress');
  get diagnostics v_marked = row_count;
  return v_marked;
end;
$function$
