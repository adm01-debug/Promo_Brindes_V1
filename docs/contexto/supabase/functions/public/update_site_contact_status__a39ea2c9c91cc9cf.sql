CREATE OR REPLACE FUNCTION public.update_site_contact_status(p_request_id uuid, p_status text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_operator site_private.commercial_operators := site_private.assert_site_operator();
  v_target text := nullif(btrim(coalesce(p_status, '')), '');
  v_previous text;
begin
  if p_request_id is null then
    raise exception using errcode = '22023', message = 'request_id_required';
  end if;
  if v_target is null then
    raise exception using errcode = '22023', message = 'status_required';
  end if;

  select request.status into v_previous
  from site_private.contact_requests request where request.id = p_request_id;

  if not found then
    raise exception using errcode = 'P0002', message = 'contact_request_not_found';
  end if;

  -- O trigger BEFORE UPDATE já recusaria com 22023; antecipar devolve a transição
  -- exata para o cliente em vez de um erro genérico do trigger.
  if v_target <> v_previous and not exists (
    select 1 from site_private.status_transitions transition
    where transition.entity = 'contact_requests'
      and transition.from_status = v_previous
      and transition.to_status = v_target
  ) then
    raise exception using errcode = '22023',
      message = format('invalid_status_transition: %s -> %s', v_previous, v_target);
  end if;

  update site_private.contact_requests request
  set status = v_target
  where request.id = p_request_id and request.status = v_previous;

  if not found then
    raise exception using errcode = '40001', message = 'contact_request_changed_concurrently';
  end if;

  if v_target <> v_previous then
    insert into site_private.commercial_audit_log (actor_user_id, actor_label, action, contact_request_id, detail)
    values (auth.uid(), v_operator.display_name, 'contact_status_changed', p_request_id,
      jsonb_build_object('from', v_previous, 'to', v_target));
  end if;

  -- F-11: spam não recebe alerta comercial. O claim já cancelaria a entrega antes de
  -- enviar; cancelar aqui encerra o job no mesmo instante e deixa a trilha de quem marcou.
  if v_target = 'spam' and v_target <> v_previous then
    perform site_private.cancel_ineligible_notification_backlog(
      'contact', p_request_id, v_operator.display_name,
      'contato marcado como spam', interval '100 years');
  end if;

  return jsonb_build_object('id', p_request_id, 'previousStatus', v_previous, 'status', v_target);
end;
$function$
