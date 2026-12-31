-- Volta de 20261230113000_vigia_do_comercial (E262).
-- Feita para recusar quando ainda houver o que perder: some as funcoes e os dois eventos da
-- linha do tempo, e o check nao aceita mais os registros que ja estiverem gravados.
-- Aplicar com o banco vazio dessas pendencias, ou aceitar que os registros de
-- commercial_watch_alert/commercial_outcome sejam removidos antes.
begin;

do $$
declare
  v_alertas bigint;
  v_desfechos bigint;
begin
  select count(*) into v_alertas from site_private.quote_request_events where event_type = 'commercial_watch_alert';
  select count(*) into v_desfechos from site_private.quote_request_events where event_type = 'commercial_outcome';
  if v_alertas > 0 or v_desfechos > 0 then
    raise exception using
      errcode = 'P0001',
      message = format('volta_recusada: %s avisos do comercial e %s desfechos ja gravados; apague antes de voltar', v_alertas, v_desfechos);
  end if;
end;
$$;

drop function if exists public.close_site_quote_with_outcome(uuid, text, text);
drop function if exists public.mark_site_commercial_watch_seen(uuid[]);
drop function if exists public.site_commercial_watch(integer, integer);

alter table site_private.quote_request_events
  drop constraint if exists quote_request_events_event_type_check;
alter table site_private.quote_request_events
  add constraint quote_request_events_event_type_check
  check (event_type in ('received', 'status_changed', 'message', 'proposal_published', 'adjustment_requested', 'data_erased', 'titular_action', 'followup_reminder'));

commit;
