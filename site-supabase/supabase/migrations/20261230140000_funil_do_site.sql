-- E140: o funil do site medido sem dado pessoal.
--
-- Pronto quando (fila): "Erro de teste e rotina parada geram aviso; funil registrado".
-- Erro e rotina parada ja subiram na #865 (site_private.client_errors +
-- /api/cron-watchdog). Faltava o funil: nao havia como responder quantos pedidos
-- entram e em que passo eles param, sem exportar nome, e-mail ou telefone.
--
-- Esta migration so le. Nenhuma tabela nova, nenhum dado copiado: o funil e um
-- retrato das tabelas que ja existem, contando por etapa, e devolve so numero,
-- nome de status e duracao em segundos. Nao devolve id, protocolo nem pessoa.
--
-- Etapas, na ordem do que o cliente vive:
--   1 recebidos   - pedido entrou (created_at)
--   2 com perfil  - conta do cliente vinculada (customer_user_id)
--   3 atendidos   - alguem do comercial assumiu (status saiu de 'new')
--   4 com proposta- proposta publicada ao cliente (proposal_documents.published_at)
--   5 fechados    - status 'closed'
-- Marca quantos chegaram em cada etapa e quantos ainda estao parados nela.

create or replace function public.site_funnel(p_days integer default 30)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with janela as (
    select greatest(coalesce(p_days, 30), 1) as dias
  ),
  base as (
    select r.id,
           r.status,
           r.created_at,
           r.customer_user_id is not null as tem_perfil,
           exists (
             select 1 from site_private.proposal_documents d
              where d.quote_request_id = r.id and d.published_at is not null
           ) as tem_proposta
      from site_private.quote_requests r, janela j
     where r.status <> 'spam'
       and r.created_at >= now() - make_interval(days => j.dias)
  ),
  passos(ordem, etapa, chave) as (
    values (1, 'recebidos', 'recebidos'),
           (2, 'com_perfil', 'com_perfil'),
           (3, 'atendidos', 'atendidos'),
           (4, 'com_proposta', 'com_proposta'),
           (5, 'fechados', 'fechados')
  ),
  marcado as (
    select b.*,
           true as recebidos,
           b.tem_perfil as com_perfil,
           b.status not in ('new') as atendidos,
           b.tem_proposta as com_proposta,
           b.status = 'closed' as fechados
      from base b
  )
  select jsonb_build_object(
    'janelaDias', (select dias from janela),
    'geradoEm', now(),
    'etapas', coalesce((
      select jsonb_agg(
               jsonb_build_object(
                 'ordem', p.ordem,
                 'etapa', p.etapa,
                 'total', caso.total,
                 'parados', caso.parados,
                 'mediaSegundos', caso.media_segundos
               )
               order by p.ordem
             )
        from passos p
        cross join lateral (
          select count(*)::bigint as total,
                 -- parados: chegou ao passo e nao andou para o proximo
                 count(*) filter (
                   where p.ordem < 5
                     and not case p.ordem
                           when 1 then m.com_perfil
                           when 2 then m.atendidos
                           when 3 then m.com_proposta
                           when 4 then m.fechados
                         end
                 )::bigint as parados,
                 -- quanto tempo, em media, o pedido ja espera desde a entrada
                 coalesce(round(avg(extract(epoch from (now() - m.created_at)))), 0)::bigint as media_segundos
            from marcado m
           where case p.ordem
                   when 1 then m.recebidos
                   when 2 then m.com_perfil
                   when 3 then m.atendidos
                   when 4 then m.com_proposta
                   when 5 then m.fechados
                 end
        ) caso
    ), '[]'::jsonb),
    'porStatus', coalesce((
      select jsonb_object_agg(s.status, s.total order by s.status)
        from (
          select m.status, count(*)::bigint as total
            from marcado m
           group by m.status
        ) s
    ), '{}'::jsonb)
  );
$$;

comment on function public.site_funnel(integer) is
  'E140: etapas do funil do site (recebidos, com perfil, atendidos, com proposta, fechados) em N dias. So numeros: nao devolve id nem dado de pessoa.';

revoke all on function public.site_funnel(integer) from public, anon, authenticated;
grant execute on function public.site_funnel(integer) to site_api, service_role;
