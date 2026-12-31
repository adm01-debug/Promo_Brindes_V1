CREATE OR REPLACE FUNCTION public.record_approval_event(p_token uuid, p_acao text, p_nome_opcional text DEFAULT NULL::text, p_item_ref text DEFAULT NULL::text, p_recado text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_nome text;
  v_recado text;
  v_saved_at timestamptz;
begin
  if p_acao is null or p_acao not in ('aprovo', 'quero-mudar', 'aprovo-com-ressalva') then
    raise exception using errcode = '22023', message = 'invalid_approval_action';
  end if;

  v_nome := nullif(
    btrim(regexp_replace(coalesce(p_nome_opcional, ''), '[[:cntrl:]]+', ' ', 'g')),
    ''
  );
  if v_nome is not null and char_length(v_nome) > 60 then
    raise exception using errcode = '22023', message = 'invalid_approval_name';
  end if;

  v_recado := nullif(
    btrim(regexp_replace(coalesce(p_recado, ''), '[[:cntrl:]]+', ' ', 'g')),
    ''
  );
  if v_recado is not null and char_length(v_recado) > 280 then
    raise exception using errcode = '22023', message = 'invalid_approval_note';
  end if;

  perform 1
  from site_private.shared_selections selection
  where selection.token = p_token
    and selection.revoked_at is null
    and selection.expires_at > now();

  if not found then
    raise exception using errcode = 'P0002', message = 'unknown_selection';
  end if;

  perform site_private.consume_rate_limit(
    'approval_event', encode(sha256(p_token::text::bytea), 'hex'), 20, interval '1 hour'
  );

  insert into site_private.approval_events (token, acao, nome_opcional, item_ref, recado)
  values (
    p_token, p_acao, v_nome,
    case when p_item_ref ~ '^[a-z0-9][a-z0-9:-]{0,63}$' then p_item_ref else null end,
    v_recado
  )
  returning created_at into v_saved_at;

  return jsonb_build_object('savedAt', v_saved_at);
end;
$function$
