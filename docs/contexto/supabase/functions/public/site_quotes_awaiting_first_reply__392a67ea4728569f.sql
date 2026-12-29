CREATE OR REPLACE FUNCTION public.site_quotes_awaiting_first_reply(p_limit integer DEFAULT 50)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', espera.id, 'protocol', espera.protocol, 'since', espera.created_at
    ) order by espera.created_at), '[]'::jsonb)
  from (
    select request.id, request.protocol, request.created_at
    from site_private.quote_requests request
    where request.status in ('new', 'triaged')
      and request.contact_name <> '[apagado a pedido do titular]'
      -- Ninguem respondeu, e ninguem foi lembrado: qualquer lembrete ja cumpre este marco.
      and not exists (
        select 1 from site_private.quote_request_events event
        where event.quote_request_id = request.id
          and event.event_type in ('message', 'proposal_published', 'followup_reminder')
      )
    order by request.created_at
    limit least(greatest(coalesce(p_limit, 50), 1), 100)
  ) espera;
$function$
