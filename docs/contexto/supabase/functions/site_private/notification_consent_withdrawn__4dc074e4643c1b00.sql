CREATE OR REPLACE FUNCTION site_private.notification_consent_withdrawn(p_request_kind text, p_request_id uuid, p_channel text, p_audience text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case p_request_kind
    when 'quote' then exists (
      select 1
      from site_private.quote_requests request
      where request.id = p_request_id
        and ((p_channel = 'whatsapp' and p_audience = 'customer'
              and request.request_metadata #> '{notificationPreferences,whatsappCopy}' = 'false'::jsonb)
          or exists (
            select 1 from site_private.quote_request_events event
            where event.quote_request_id = request.id
              and event.event_type = 'titular_action'
              and event.status = 'closed'))
    )
    when 'adjustment' then exists (
      select 1
      from site_private.quote_adjustment_requests adjustment
      join site_private.quote_request_events event on event.quote_request_id = adjustment.quote_request_id
      where adjustment.id = p_request_id
        and event.event_type = 'titular_action'
        and event.status = 'closed'
    )
    else false
  end;
$function$
