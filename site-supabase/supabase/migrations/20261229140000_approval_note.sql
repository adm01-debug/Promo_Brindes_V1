-- Z-210: o recado que a pessoa escreve ao pedir ajuste ("o que precisa mudar")
-- chegava so no WhatsApp e sumia do sistema. A coluna guarda esse texto e as
-- duas RPCs passam a leva-lo; a leitura devolve `recado` junto de `nome`.
--
-- Aditiva e reaplicavel. Voltar: as RPCs antigas (4 e 1 parametros) ficam
-- revogadas e a coluna some; o texto volta a existir so na conversa do WhatsApp.

alter table site_private.approval_events
  add column if not exists recado text
  check (recado is null or char_length(recado) between 1 and 280);

comment on column site_private.approval_events.recado is
  'Z-210: o que a pessoa escreveu ao pedir ajuste. Opcional, sem nome e sem conta; aparece no link e na lista do back-office.';

-- A assinatura antiga sai de cena para nao ficar um caminho que grava sem recado.
drop function if exists public.record_approval_event(uuid, text, text, text);

create or replace function public.record_approval_event(
  p_token uuid,
  p_acao text,
  p_nome_opcional text default null,
  p_item_ref text default null,
  p_recado text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

revoke all on function public.record_approval_event(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.record_approval_event(uuid, text, text, text, text) to service_role, site_api;

comment on function public.record_approval_event(uuid, text, text, text, text) is
  'Z-216/Z-210: grava a reacao de quem abriu o link de aprovacao, com o recado opcional do ajuste. Token invalido responde unknown_selection.';

drop function if exists public.approval_events_for_token(uuid);

create or replace function public.approval_events_for_token(p_token uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

revoke all on function public.approval_events_for_token(uuid) from public, anon, authenticated;
grant execute on function public.approval_events_for_token(uuid) to service_role, site_api;

comment on function public.approval_events_for_token(uuid) is
  'Z-216/Z-210: lista as respostas que o link recebeu, com o recado de cada uma. Token invalido responde unknown_selection.';