CREATE OR REPLACE FUNCTION public.withdraw_my_quote_contact_consent(p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_status text;
  v_cancelled integer;
begin
  perform site_private.current_titular_verified_email();

  select request.status into v_status
  from site_private.quote_requests request
  where request.id = p_request_id and request.customer_user_id = v_user_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'quote_request_not_found';
  end if;
  if v_status not in ('new', 'triaged', 'in_progress', 'quoted') then
    raise exception using errcode = 'P0001', message = 'quote_request_not_open';
  end if;

  -- O gatilho quote_requests_record_customer_event publica 'Solicitação encerrada'
  -- para o cliente; aqui entra só o registro interno.
  update site_private.quote_requests request
  set status = 'closed', updated_at = now()
  where request.id = p_request_id;

  insert into site_private.quote_request_events (quote_request_id, event_type, status, title, audience)
  values (p_request_id, 'titular_action', 'closed', 'Titular retirou o consentimento de contato', 'internal');

  v_cancelled := site_private.cancel_titular_withdrawn_notifications(
    array[p_request_id], false, 'retirada do consentimento de contato pelo titular');

  insert into site_private.subject_right_requests (subject_user_id, right_type)
  values (v_user_id, 'revoke_consent');

  return jsonb_build_object('status', 'closed', 'notificationsCancelled', v_cancelled);
end;
$function$
