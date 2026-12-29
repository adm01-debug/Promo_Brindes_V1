-- E140: coletor de erros do cliente.
--
-- Hoje reportClientError (src/lib/clientObservability.ts) manda o erro para o
-- Analytics da Vercel, que esta PAUSADO: erro de visitante nao vira aviso para
-- ninguem. A auditoria da propria main ja registrava isso (NOVO-UX-04:
-- "reportClientError engole falha").
--
-- Esta tabela guarda o erro JA SEM DADO PESSOAL (o front manda so classe,
-- rota, motivo tecnico e codigo do incidente). A rotina do vigia (E140) le
-- `errors_since` e alerta quem opera; nada aqui e lido pelo site.

create table if not exists site_private.client_errors (
  id              bigint generated always as identity primary key,
  occurrence      uuid not null,                    -- chave de idempotencia do reenvio
  occurred_at     timestamptz not null default now(),
  incident_id     text,                             -- o codigo curto que a pessoa informa (CA 089)
  error_class     text,                             -- RangeError, TypeError...
  route           text,                             -- rota ja redigida (/orcamentos/:id)
  error_reason    text,                             -- codigo tecnico curto; nunca mensagem livre
  user_agent_kind text,                             -- 'mobile' | 'desktop' | 'unknown'
  app_commit      text,                             -- qual versao estava no ar
  created_at      timestamptz not null default now(),
  constraint client_errors_occurrence_key unique (occurrence),
  constraint client_errors_incident_len check (incident_id is null or char_length(incident_id) <= 16),
  constraint client_errors_class_len    check (error_class is null or char_length(error_class) <= 80),
  constraint client_errors_route_len    check (route is null or char_length(route) <= 200),
  constraint client_errors_reason_len   check (error_reason is null or char_length(error_reason) <= 120)
);

create index if not exists client_errors_occurred_at_idx
  on site_private.client_errors (occurred_at desc);

comment on table site_private.client_errors is
  'Erros do cliente sem dado pessoal (só classe, rota redigida, motivo técnico e código do incidente). Alimenta o aviso de falha do E140.';

-- Retenção: mesmo caminho dos limites do estúdio (Z-239). Erro velho não ajuda
-- a operar e guarda rota de quem navegou; 90 dias é o bastante para investigar.
create or replace function site_private.purge_client_errors(dias integer default 90)
returns bigint
language plpgsql
security definer
set search_path = pg_catalog, site_private
as $$
declare
  apagados bigint;
begin
  if dias is null or dias < 1 or dias > 3650 then
    raise exception 'janela de retencao invalida: %', dias using errcode = '22023';
  end if;
  delete from site_private.client_errors c
   where c.occurred_at < now() - make_interval(days => dias);
  get diagnostics apagados = row_count;
  return apagados;
end;
$$;

comment on function site_private.purge_client_errors(integer) is
  'Apaga erros do cliente mais antigos que a janela (padrão 90 dias) e devolve quantos saíram.';

revoke all on site_private.client_errors from public, anon, authenticated;
revoke all on sequence site_private.client_errors_id_seq from public, anon, authenticated;
revoke all on function site_private.purge_client_errors(integer) from public, anon, authenticated;
grant select, insert on site_private.client_errors to site_api;
grant usage on sequence site_private.client_errors_id_seq to site_api;
grant execute on function site_private.purge_client_errors(integer) to site_api, service_role;

-- Quantos erros por classe/rota numa janela: e o que o aviso le.
create or replace function public.client_errors_since(p_minutes integer default 60)
returns table (error_class text, route text, total bigint, last_at timestamptz)
language sql
stable
security definer
set search_path = pg_catalog, site_private
as $$
  select c.error_class, c.route, count(*)::bigint, max(c.occurred_at)
    from site_private.client_errors c
   where c.occurred_at >= now() - make_interval(mins => greatest(coalesce(p_minutes, 60), 1))
   group by c.error_class, c.route
   order by count(*) desc;
$$;

comment on function public.client_errors_since(integer) is
  'Erros do cliente agrupados por classe e rota desde N minutos atras (E140).';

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

  -- Mantem a tabela pequena sem depender de cron: a cada lote grava a limpeza.
  perform site_private.purge_client_errors(90);
  return entrada;
end;
$$;

comment on function public.record_site_client_errors(jsonb) is
  'Grava o lote de erros do cliente (idempotente por occurrence) e aplica a retenção de 90 dias (E140).';

revoke all on function public.record_site_client_errors(jsonb) from public, anon, authenticated;
grant execute on function public.record_site_client_errors(jsonb) to site_api, service_role;
