CREATE OR REPLACE FUNCTION public.save_my_moment(p_titulo text, p_data date, p_remind_at timestamp with time zone DEFAULT NULL::timestamp with time zone, p_origem text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id   uuid := auth.uid();
  v_titulo    text := btrim(coalesce(p_titulo, ''));
  v_origem    text := nullif(btrim(coalesce(p_origem, '')), '');
  v_total     integer;
  v_moment    site_private.customer_moments;
begin
  perform site_private.current_titular_verified_email();

  if not site_private.moment_title_is_valid(v_titulo) then
    raise exception using errcode = '22023', message = 'moment_title_invalid';
  end if;

  if p_data is null then
    raise exception using errcode = '22023', message = 'moment_date_invalid';
  end if;
  -- Um ano para tras (data ja aconteceu, ainda vale registrar) e dez para
  -- frente: fora disso e erro de digitacao, nao plano.
  if p_data < (now() at time zone 'America/Sao_Paulo')::date - interval '1 year'
     or p_data > (now() at time zone 'America/Sao_Paulo')::date + interval '10 years' then
    raise exception using errcode = '22023', message = 'moment_date_invalid';
  end if;

  if v_origem is not null and length(v_origem) > 80 then
    raise exception using errcode = '22023', message = 'moment_origin_invalid';
  end if;

  if p_remind_at is not null and p_remind_at < now() - interval '1 day' then
    raise exception using errcode = '22023', message = 'moment_reminder_invalid';
  end if;

  if not public.check_site_rate_limit('moment-save:' || v_user_id::text, interval '1 hour', 30) then
    raise exception using errcode = '22023', message = 'moment_rate_limited';
  end if;

  select count(*) into v_total
  from site_private.customer_moments moment
  where moment.owner_id = v_user_id;

  if v_total >= 50 then
    raise exception using errcode = '22023', message = 'moment_limit_reached';
  end if;

  -- Mesma data e mesmo titulo (sem diferenciar maiuscula) e o mesmo momento:
  -- gravar de novo atualiza o lembrete em vez de duplicar a linha.
  select * into v_moment
  from site_private.customer_moments moment
  where moment.owner_id = v_user_id
    and moment.data = p_data
    and lower(moment.titulo) = lower(v_titulo)
  limit 1;

  if v_moment.id is not null then
    update site_private.customer_moments moment
    set remind_at = p_remind_at,
        origem = v_origem,
        updated_at = now()
    where moment.id = v_moment.id
    returning * into v_moment;
  else
    insert into site_private.customer_moments (owner_id, titulo, data, remind_at, origem)
    values (v_user_id, v_titulo, p_data, p_remind_at, v_origem)
    returning * into v_moment;
  end if;

  return jsonb_build_object(
    'id', v_moment.id,
    'titulo', v_moment.titulo,
    'data', to_char(v_moment.data, 'YYYY-MM-DD'),
    'remindAt', v_moment.remind_at,
    'origem', v_moment.origem,
    'createdAt', v_moment.created_at
  );
end;
$function$
