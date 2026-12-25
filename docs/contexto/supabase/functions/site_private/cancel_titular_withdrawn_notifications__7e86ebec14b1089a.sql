CREATE OR REPLACE FUNCTION site_private.cancel_titular_withdrawn_notifications(p_quote_ids uuid[], p_whatsapp_only boolean, p_reason text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_cancelled_ids uuid[] := array[]::uuid[];
begin
  with targets as (
    select delivery.id
    from site_private.notification_deliveries delivery
    where (
        (delivery.request_kind = 'quote' and delivery.request_id = any(p_quote_ids))
        or (not p_whatsapp_only and delivery.request_kind = 'adjustment' and delivery.request_id in (
          select adjustment.id from site_private.quote_adjustment_requests adjustment
          where adjustment.quote_request_id = any(p_quote_ids)))
      )
      and (not p_whatsapp_only or (delivery.channel = 'whatsapp' and delivery.audience = 'customer'))
      and (delivery.status in ('pending', 'failed')
        or (delivery.status = 'processing' and delivery.lease_expires_at <= now()))
      and (delivery.last_error_code is distinct from 'whatsapp_dispatch_started' or delivery.provider_message_id is not null)
    order by delivery.created_at, delivery.id
    for update of delivery skip locked
  ), cancelled as (
    update site_private.notification_deliveries delivery
    set status = 'cancelled', lease_token = null, lease_expires_at = null, updated_at = now()
    from targets
    where delivery.id = targets.id
    returning delivery.id
  )
  select coalesce(array_agg(cancelled.id), array[]::uuid[]) into v_cancelled_ids
  from cancelled;

  if cardinality(v_cancelled_ids) > 0 then
    insert into site_private.admin_audit_log (table_name, operation, row_id, performed_by, application_name)
    select 'notification_deliveries', 'UPDATE', item.id::text, 'titular ' || auth.uid()::text,
           'cancel_titular_withdrawn_notifications: ' || p_reason
    from unnest(v_cancelled_ids) as item(id);
  end if;

  return cardinality(v_cancelled_ids);
end;
$function$
