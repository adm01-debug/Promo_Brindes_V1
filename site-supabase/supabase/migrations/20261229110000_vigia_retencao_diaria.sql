-- A retencao volta a janela de 24 h do vigia dos crons.
--
-- A 20261229090000 ja esta no banco de producao, igual ao arquivo deste repositorio (sha256
-- b381f7d25375), aplicada antes de o arquivo entrar na main. Ela acertou `notifications` (20 min)
-- e `commercial-alerts` (10 min), mas encurtou a retencao para 12h30. A retencao roda UMA vez por
-- dia (`/api/retention` em `vercel.json`, `0 3 * * *`): com 12h30 mais 3 h de tolerancia, o vigia
-- acusaria atraso todo dia, das 15h30 depois de cada rodada ate a seguinte.
--
-- Editar a anterior nao mudaria nada no banco; por isso esta e nova. So os numeros mudam: retorno,
-- regras e permissoes seguem iguais.
--
-- GUARD: ao mudar o `cron:` de um workflow do site ou o `vercel.json`, mude a linha correspondente
--        em migration nova. O teste pgTAP `cron_heartbeat.test.sql` fixa os tres intervalos.

create or replace function public.check_cron_heartbeats()
returns table (
  name text,
  status text,
  last_ok_at timestamptz,
  last_failed_at timestamptz,
  last_failure_detail text,
  consecutive_failures integer,
  expected_interval_seconds integer,
  seconds_since_activity bigint,
  is_late boolean
)
language sql
security definer
set search_path = ''
as $$
  with esperado(name, intervalo, tolerancia_minutos) as (
    values
      ('retention', 24 * 60 * 60, 180),
      ('notifications', 20 * 60, 30),
      ('commercial-alerts', 10 * 60, 20)
  ),
  base as (
    select h.name,
           h.installed_at,
           h.last_ok_at,
           h.last_failed_at,
           h.last_failure_detail,
           h.consecutive_failures,
           e.intervalo,
           e.tolerancia_minutos,
           greatest(
             coalesce(h.last_ok_at, h.installed_at),
             coalesce(h.last_failed_at, h.installed_at)
           ) as ultima_atividade
      from site_private.cron_heartbeats h
      join esperado e on e.name = h.name
  )
  select b.name,
         case
           when b.last_ok_at is null and b.last_failed_at is null
                and now() - b.installed_at <= make_interval(secs => b.intervalo + b.tolerancia_minutos * 60) then 'never_ran'
           when b.last_ok_at is null and b.last_failed_at is null then 'late'
           when b.last_failed_at is not null
                and (b.last_ok_at is null or b.last_failed_at > b.last_ok_at) then 'failing'
           else 'ok'
         end as status,
         b.last_ok_at,
         b.last_failed_at,
         b.last_failure_detail,
         b.consecutive_failures,
         b.intervalo,
         floor(extract(epoch from (now() - b.ultima_atividade)))::bigint,
         (now() - b.ultima_atividade) > make_interval(secs => b.intervalo + b.tolerancia_minutos * 60)
  from base b;
$$;

comment on function public.check_cron_heartbeats() is
  'Devolve o estado de cada cron do site e se ele esta atrasado segundo o intervalo esperado mais a tolerancia (F-87). Janelas alinhadas ao cron: real dos workflows desde 27/12.';

revoke all on function public.check_cron_heartbeats() from public, anon, authenticated;
grant execute on function public.check_cron_heartbeats() to service_role, site_api;
