-- Z-225: calendario de momentos da relacao (CA030).
--
-- site_private.customer_moments existe desde a Z-239 (20261212) com RLS
-- forcada e grant so para service_role, mas nenhuma RPC a lia. As datas
-- publicas do calendario continuam em customer_occasion_favorites (slug com
-- check constraint); o que so a pessoa sabe -- aniversario de contrato, meta
-- batida, aniversario de casa -- precisava de data propria e nao tinha onde
-- ficar. Esta migration fecha a passagem, no mesmo contrato da Z-248/Z-247.
--
-- Lembrete (remind_at) e opcional e fica nulo por padrao: nenhum envio sai
-- sem consentimento (D7). O limite de 50 por conta e o do comentario da
-- tabela. A chave do rate limit termina em ':<uid>' para o
-- erase_customer_data limpar junto.

-- 1. Validador do titulo: sem controle, sem espaco nas pontas.
create or replace function site_private.moment_title_is_valid(p_titulo text)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_titulo text := btrim(coalesce(p_titulo, ''));
begin
  if length(v_titulo) < 1 or length(v_titulo) > 100 then
    return false;
  end if;
  -- Caracteres de controle (newline, tab, DEL) quebrariam a lista e o .ics.
  if v_titulo ~ '[\u0000-\u001F\u007F]' then
    return false;
  end if;
  return true;
end;
$$;

comment on function site_private.moment_title_is_valid(text) is
  'Z-225: titulo do momento entre 1 e 100 caracteres, sem caractere de controle.';

-- 2. Ler os momentos ------------------------------------------------------------
create or replace function public.list_my_moments()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  perform site_private.current_titular_verified_email();

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', moment.id,
        'titulo', moment.titulo,
        'data', to_char(moment.data, 'YYYY-MM-DD'),
        'remindAt', moment.remind_at,
        'origem', moment.origem,
        'createdAt', moment.created_at
      )
      order by moment.data asc, moment.id asc
    )
    from site_private.customer_moments moment
    where moment.owner_id = v_user_id
  ), '[]'::jsonb);
end;
$$;

comment on function public.list_my_moments() is
  'Z-225: momentos da empresa do auth.uid(), do mais proximo no ano para o mais distante. Exige e-mail confirmado.';

revoke all on function public.list_my_moments() from public, anon, service_role, site_api;
grant execute on function public.list_my_moments() to authenticated;

-- 3. Gravar o momento ------------------------------------------------------------
create or replace function public.save_my_moment(
  p_titulo text,
  p_data date,
  p_remind_at timestamptz default null,
  p_origem text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

comment on function public.save_my_moment(text, date, timestamptz, text) is
  'Z-225: grava momento da empresa (titulo 1..100, data de um ano atras a dez a frente, lembrete opcional). Limite 50 por conta, 30 gravacoes por hora.';

revoke all on function public.save_my_moment(text, date, timestamptz, text) from public, anon, service_role, site_api;
grant execute on function public.save_my_moment(text, date, timestamptz, text) to authenticated;

-- 4. Apagar o momento ------------------------------------------------------------
create or replace function public.delete_my_moment(p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  perform site_private.current_titular_verified_email();

  if p_id is null then
    raise exception using errcode = '22023', message = 'moment_id_invalid';
  end if;

  delete from site_private.customer_moments moment
  where moment.id = p_id and moment.owner_id = v_user_id;

  return found;
end;
$$;

comment on function public.delete_my_moment(uuid) is
  'Z-225: apaga momento do auth.uid(); devolve false quando o momento nao e da conta.';

revoke all on function public.delete_my_moment(uuid) from public, anon, service_role, site_api;
grant execute on function public.delete_my_moment(uuid) to authenticated;
