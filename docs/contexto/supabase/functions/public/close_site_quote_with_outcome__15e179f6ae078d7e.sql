CREATE OR REPLACE FUNCTION public.close_site_quote_with_outcome(p_request_id uuid, p_outcome text, p_loss_reason text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_outcome text := lower(btrim(coalesce(p_outcome, '')));
  v_reason text := nullif(lower(btrim(coalesce(p_loss_reason, ''))), '');
  v_protocol text;
begin
  -- so o operador do comercial registra desfecho; nao interessa quem e, basta valer
  perform site_private.assert_site_operator();
  if v_outcome not in ('won', 'lost') then
    raise exception using errcode = '22023', message = 'invalid_quote_outcome';
  end if;
  if v_outcome = 'lost' and v_reason is null then
    raise exception using errcode = '22023', message = 'loss_reason_required';
  end if;
  if v_outcome = 'won' and v_reason is not null then
    raise exception using errcode = '22023', message = 'won_has_no_loss_reason';
  end if;

  select request.protocol into v_protocol
  from site_private.quote_requests request
  where request.id = p_request_id and request.status <> 'closed'
  for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'quote_request_not_open';
  end if;

  update site_private.quote_requests
     set status = 'closed', updated_at = now()
   where id = p_request_id;

  insert into site_private.quote_request_events (quote_request_id, event_type, status, title, description, audience)
  values (
    p_request_id, 'commercial_outcome', 'closed',
    case when v_outcome = 'won' then 'Pedido ganho' else 'Pedido perdido' end,
    case when v_reason is null then null else 'Motivo da perda: ' || v_reason end,
    'internal'
  );

  return jsonb_build_object('status', 'closed', 'outcome', v_outcome, 'lossReason', v_reason, 'protocol', v_protocol);
end;
$function$
