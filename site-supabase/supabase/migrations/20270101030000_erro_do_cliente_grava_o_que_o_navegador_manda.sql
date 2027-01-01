-- E140: o erro do cliente que chega em /api/client-errors estava entrando na
-- tabela sem classe, motivo, incidente e versao. O coletor (api/client-errors.ts)
-- manda as chaves em snake_case, que e o nome das colunas, e esta funcao lia
-- camelCase (errorClass, reason, incidentId, userAgentKind, commit, occurredAt):
-- so gravavam occurrence e route, e o aviso saia com "classe desconhecida".
-- Agora a funcao le a chave da coluna e aceita camelCase como segunda tentativa,
-- para fila antiga que ainda esteja no navegador de alguem nao se perder.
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
           coalesce(nullif(e->>'occurred_at', '')::timestamptz,
                    nullif(e->>'occurredAt', '')::timestamptz,
                    now()),
           left(nullif(coalesce(nullif(e->>'incident_id', ''), e->>'incidentId'), ''), 16),
           left(nullif(coalesce(nullif(e->>'error_class', ''), e->>'errorClass'), ''), 80),
           left(nullif(e->>'route', ''), 200),
           left(nullif(coalesce(nullif(e->>'error_reason', ''), e->>'reason'), ''), 120),
           left(nullif(coalesce(nullif(e->>'user_agent_kind', ''), e->>'userAgentKind'), ''), 16),
           left(nullif(coalesce(nullif(e->>'app_commit', ''), e->>'commit'), ''), 40)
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
  'Grava o lote de erros do cliente lendo a chave da coluna (snake_case do coletor) e, por compatibilidade, camelCase; idempotente por occurrence (E140).';

revoke all on function public.record_site_client_errors(jsonb) from public, anon, authenticated;
grant execute on function public.record_site_client_errors(jsonb) to site_api, service_role;
