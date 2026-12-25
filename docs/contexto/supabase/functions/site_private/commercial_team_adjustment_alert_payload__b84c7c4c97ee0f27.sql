CREATE OR REPLACE FUNCTION site_private.commercial_team_adjustment_alert_payload(p_delivery_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO ''
AS $function$
  select jsonb_strip_nulls(jsonb_build_object(
    'id', delivery.id,
    'leaseToken', delivery.lease_token,
    'existingProvider', delivery.provider,
    'existingProviderMessageId', delivery.provider_message_id,
    'requestKind', 'adjustment',
    'requestId', adjustment.id,
    'adjustmentId', adjustment.id,
    'quoteRequestId', request.id,
    'protocol', request.protocol,
    'company', request.company,
    'attempt', delivery.attempts,
    'recipientEmail', request.email,
    'recipientPhone', request.phone,
    'contactName', request.contact_name,
    'submittedAt', adjustment.created_at,
    'pendingAdjustments', (
      select count(*)
      from site_private.quote_adjustment_requests sibling
      where sibling.quote_request_id = request.id
        and sibling.status = 'new'
    )
  ))
  from site_private.notification_deliveries delivery
  join site_private.quote_adjustment_requests adjustment on adjustment.id = delivery.request_id
  join site_private.quote_requests request on request.id = adjustment.quote_request_id
  where delivery.id = p_delivery_id
    and delivery.request_kind = 'adjustment'
    and delivery.audience = 'commercial_team';
$function$
