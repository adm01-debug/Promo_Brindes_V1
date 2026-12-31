-- Desfazer da migration 20261230230000_approval_note.sql (Z-210).
-- Nao fica em migrations/: o `supabase db push` e o `db reset` nao a aplicam.
--
-- O QUE A MIGRATION FAZ: junta a coluna `recado` a `site_private.approval_events` para guardar
-- o que a pessoa escreveu ao pedir ajuste, e recria `record_approval_event` e
-- `approval_events_for_token` para ler e gravar essa coluna.
--
-- O QUE ESTE DESFAZER FAZ: volta as duas funcoes ao comportamento anterior (sem `recado`) e
-- remove a coluna. ATENCAO: a coluna guarda texto que a pessoa escreveu; remover apaga esses
-- textos. Se houver recado gravado, copie antes:
--   copy (select token, acao, nome_opcional, item_ref, recado, created_at
--         from site_private.approval_events where recado is not null)
--   to '/caminho/aprovacao-recados.csv' csv header;
\set ON_ERROR_STOP on
BEGIN;

create or replace function public.record_approval_event(
  p_token uuid,
  p_acao text,
  p_nome_opcional text default null,
  p_item_ref text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_existe boolean;
  v_id uuid;
begin
  select true into v_existe
  from site_private.shared_selections selection
  where selection.token = p_token
    and selection.revoked_at is null
    and selection.expires_at > now();
  if v_existe is not true then
    raise exception using errcode = 'P0002', message = 'unknown_selection';
  end if;

  insert into site_private.approval_events (token, acao, nome_opcional, item_ref)
  values (p_token, p_acao, nullif(btrim(p_nome_opcional), ''), nullif(btrim(p_item_ref), ''))
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;

drop function if exists public.record_approval_event(uuid, text, text, text, text);

revoke all on function public.record_approval_event(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.record_approval_event(uuid, text, text, text) to service_role, site_api;
comment on function public.record_approval_event(uuid, text, text, text) is
  'Z-216: grava a reacao de quem abriu o link de aprovacao. Token invalido responde unknown_selection.';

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
  'Z-216: lista as respostas que o link recebeu, para quem enviou. Token invalido responde unknown_selection.';

alter table site_private.approval_events drop column if exists recado;

COMMIT;