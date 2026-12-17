CREATE OR REPLACE FUNCTION public.withdraw_my_whatsapp_consent(p_request_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_quote_ids uuid[];
  v_updated integer;
  v_cancelled integer;
begin
  -- Identidade confirmada, mesma regra das RPCs F-30 (authentication_required,
  -- verified_email_required). O vinculo do pedido e customer_user_id, nao o e-mail.
  perform site_private.current_titular_verified_email();

  select coalesce(array_agg(request.id order by request.id), array[]::uuid[]) into v_quote_ids
  from site_private.quote_requests request
  where request.customer_user_id = v_user_id
    and (p_request_id is null or request.id = p_request_id);

  if p_request_id is not null and cardinality(v_quote_ids) = 0 then
    raise exception using errcode = 'P0002', message = 'quote_request_not_found';
  end if;

  update site_private.quote_requests request
  set request_metadata = jsonb_set(
        request.request_metadata,
        '{notificationPreferences}',
        case when jsonb_typeof(request.request_metadata -> 'notificationPreferences') = 'object'
          then request.request_metadata -> 'notificationPreferences'
          else '{}'::jsonb
        end || jsonb_build_object('whatsappCopy', false)
      ),
      updated_at = now()
  where request.id = any(v_quote_ids)
    and request.request_metadata #> '{notificationPreferences,whatsappCopy}' is distinct from 'false'::jsonb;
  get diagnostics v_updated = row_count;

  v_cancelled := site_private.cancel_titular_withdrawn_notifications(
    v_quote_ids, true, 'retirada da copia por WhatsApp pelo titular');

  insert into site_private.subject_right_requests (subject_user_id, right_type)
  values (v_user_id, 'revoke_consent');

  return jsonb_build_object(
    'requests', cardinality(v_quote_ids),
    'preferencesUpdated', v_updated,
    'notificationsCancelled', v_cancelled
  );
end;
$function$
