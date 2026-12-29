CREATE OR REPLACE FUNCTION site_private.commercial_team_alert_payload(p_delivery_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO ''
AS $function$
  select jsonb_strip_nulls(jsonb_build_object(
    'id', delivery.id,
    'leaseToken', delivery.lease_token,
    'existingProvider', delivery.provider,
    'existingProviderMessageId', delivery.provider_message_id,
    'requestId', request.id,
    'attempt', delivery.attempts,
    'protocol', request.protocol,
    'recipientEmail', request.email,
    'recipientPhone', request.phone,
    'contactName', request.contact_name,
    'company', request.company,
    'submittedAt', request.client_submitted_at,
    'desiredDeadline', request.desired_deadline,
    'city', request.city,
    'campaign', case when jsonb_typeof(request.request_metadata -> 'campaign') = 'object' then
      jsonb_strip_nulls(jsonb_build_object(
        'moment', request.request_metadata #> '{campaign,moment}',
        'audience', request.request_metadata #> '{campaign,audience}',
        'scale', request.request_metadata #> '{campaign,scale}',
        'mood', request.request_metadata #> '{campaign,mood}',
        'occasion', case when request.request_metadata #>> '{campaign,occasion,id}' is not null then jsonb_build_object(
          'name', replace(request.request_metadata #>> '{campaign,occasion,id}', '-', ' '),
          'date', request.request_metadata #> '{campaign,occasion,date}') end
      )) end,
    'briefing', case when jsonb_typeof(request.request_metadata -> 'briefing') = 'object'
      then (request.request_metadata -> 'briefing') - 'actionName' end,
    'hasFreeText', nullif(coalesce(btrim(request.notes), '') <> ''
      or coalesce(btrim(request.request_metadata #>> '{briefing,actionName}'), '') <> '', false),
    'items', coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'name', item.product_name_snapshot,
        'sku', item.sku_snapshot,
        'quantity', item.quantity,
        'colorName', item.color_name_snapshot,
        'kitBoxName', item.kit_box_name_snapshot,
        'kitHasMessage', nullif(item.kit_message_snapshot is not null, false),
        'kitCustomPackaging', nullif(item.kit_custom_packaging_snapshot, false)
      )) order by item.position)
      from site_private.quote_items item
      where item.quote_request_id = request.id
    ), '[]'::jsonb)
  ))
  from site_private.notification_deliveries delivery
  join site_private.quote_requests request on request.id = delivery.request_id
  where delivery.id = p_delivery_id
    and delivery.request_kind = 'quote'
    and delivery.audience = 'commercial_team';
$function$
