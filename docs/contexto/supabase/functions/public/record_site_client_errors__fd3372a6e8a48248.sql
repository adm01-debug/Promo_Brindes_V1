CREATE OR REPLACE FUNCTION public.record_site_client_errors(p_events jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'site_private'
AS $function$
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
$function$
