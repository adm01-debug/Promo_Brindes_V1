CREATE OR REPLACE FUNCTION public.correct_my_quote_phone(p_request_id uuid, p_phone text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid := auth.uid();
  -- Mesmo trim de String.prototype.trim() para os espaços ASCII que a regex aceita.
  v_phone text := btrim(coalesce(p_phone, ''), E' \t\n\r\f\v');
  v_digits integer;
  v_status text;
begin
  perform site_private.current_titular_verified_email();

  v_digits := length(regexp_replace(v_phone, '[^0-9]', '', 'g'));
  if char_length(v_phone) not between 10 and 24
    or v_phone !~ '^\+?[0-9[:space:]().-]+$'
    or v_digits not between 10 and 15 then
    raise exception using errcode = '22023', message = 'invalid_phone';
  end if;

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

  update site_private.quote_requests request
  set phone = v_phone, updated_at = now()
  where request.id = p_request_id;

  -- Sem o número: a trilha diz que houve correção, não guarda o dado.
  insert into site_private.quote_request_events (quote_request_id, event_type, title, audience)
  values (p_request_id, 'titular_action', 'Telefone corrigido pelo titular', 'internal');

  insert into site_private.subject_right_requests (subject_user_id, right_type)
  values (v_user_id, 'correct');

  return jsonb_build_object('updated', true, 'phone', v_phone);
end;
$function$
