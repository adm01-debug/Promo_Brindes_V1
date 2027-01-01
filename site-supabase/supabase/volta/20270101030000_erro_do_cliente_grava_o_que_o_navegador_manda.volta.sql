-- Desfazer de 20270101030000: volta a leitura antiga (camelCase).
-- Aplicar isto devolve o defeito de classe/motivo nulos no erro do cliente.
revoke all on function public.client_errors_since(integer) from public, anon, authenticated;
grant execute on function public.client_errors_since(integer) to site_api, service_role;
-- Gravacao do lote. Idempotente por `occurrence`: o navegador reenvia a fila
-- quando a rede volta e reenvio nao duplica. Devolve quantas linhas entraram.
create or replace function public.record_site_client_errors(p_events jsonb)
returns integer
language plpgsql
security definer
set search_path = pg_catalog, public, site_private
as $$
declare
  entrada integer := 0;
begin
  if p_events is null or jsonb_typeof(p_events) <> 'array' then
    raise exception 'p_events precisa ser um array' using errcode = '22023';
  end if;

  with novos as (
    insert into site_private.client_errors
      (occurrence, occurred_at, incident_id, error_class, route, error_reason, user_agent_kind, app_commit)
    select (e->>'occurrence')::uuid,
           coalesce(nullif(e->>'occurredAt', '')::timestamptz, now()),
           left(nullif(e->>'incidentId', ''), 16),
           left(nullif(e->>'errorClass', ''), 80),
           left(nullif(e->>'route', ''), 200),
           left(nullif(e->>'reason', ''), 120),
           left(nullif(e->>'userAgentKind', ''), 16),
           left(nullif(e->>'commit', ''), 40)
      from jsonb_array_elements(p_events) e
     where (e->>'occurrence') is not null
    on conflict (occurrence) do nothing
    returning 1
  )
  select count(*)::integer into entrada from novos;

  return entrada;
end;
$$;

comment on function public.record_site_client_errors(jsonb) is
  'Grava o lote de erros do cliente (idempotente por occurrence) e aplica a retenção de 90 dias (E140).';

revoke all on function public.record_site_client_errors(jsonb) from public, anon, authenticated;
grant execute on function public.record_site_client_errors(jsonb) to site_api, service_role;
