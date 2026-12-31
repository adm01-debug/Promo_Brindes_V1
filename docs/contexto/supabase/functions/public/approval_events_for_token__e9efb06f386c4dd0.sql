CREATE OR REPLACE FUNCTION public.approval_events_for_token(p_token uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_events jsonb;
  v_existe boolean;
begin
  select true into v_existe
  from site_private.shared_selections selection
  where selection.token = p_token
    and selection.revoked_at is null
    and selection.expires_at > now();
  if v_existe is not true then
    raise exception using errcode = 'P0002', message = 'unknown_selection';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'acao', event.acao,
    'nome', event.nome_opcional,
    'item', event.item_ref,
    'recado', event.recado,
    'em', event.created_at
  ) order by event.created_at desc), '[]'::jsonb)
  into v_events
  from site_private.approval_events event
  where event.token = p_token;

  return jsonb_build_object('eventos', v_events);
end;
$function$
